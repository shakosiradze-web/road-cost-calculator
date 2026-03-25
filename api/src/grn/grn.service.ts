import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditAction, DocumentState, Prisma } from '@prisma/client';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { DocumentStateService } from '../documents/document-state.service';
import { NumberingService } from '../numbering/numbering.service';
import { AuditService } from '../audit/audit.service';
import type { AuthUser } from '../auth/auth.service';
import { CreateGrnDto } from './dto/create-grn.dto';
import { UpdateGrnDto } from './dto/update-grn.dto';
import { computeGrnLines } from './grn.utils';

const grnInclude = {
  supplier: true,
  warehouse: true,
  items: { include: { rawMaterial: true } },
  createdBy: { select: { id: true, email: true, displayName: true } },
  updatedBy: { select: { id: true, email: true, displayName: true } },
} as const;

@Injectable()
export class GrnService {
  private readonly defaultVatPercent: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly documentState: DocumentStateService,
    private readonly numbering: NumberingService,
    private readonly audit: AuditService,
    config: ConfigService,
  ) {
    this.defaultVatPercent = Number(config.get<string>('DEFAULT_VAT_PERCENT') ?? 18);
  }

  async list(filters: {
    status?: DocumentState;
    supplierId?: string;
    warehouseId?: string;
    from?: Date;
    to?: Date;
    skip?: number;
    take?: number;
  }) {
    const where: Prisma.GrnWhereInput = {};
    if (filters.status) where.status = filters.status;
    if (filters.supplierId) where.supplierId = filters.supplierId;
    if (filters.warehouseId) where.warehouseId = filters.warehouseId;
    if (filters.from || filters.to) {
      where.receiptDate = {};
      if (filters.from) where.receiptDate.gte = filters.from;
      if (filters.to) where.receiptDate.lte = filters.to;
    }

    const [items, total] = await Promise.all([
      this.prisma.grn.findMany({
        where,
        include: grnInclude,
        orderBy: { createdAt: 'desc' },
        skip: filters.skip ?? 0,
        take: Math.min(filters.take ?? 50, 100),
      }),
      this.prisma.grn.count({ where }),
    ]);

    return { items, total };
  }

  async findOne(id: string) {
    const grn = await this.prisma.grn.findUnique({
      where: { id },
      include: grnInclude,
    });
    if (!grn) throw new NotFoundException('GRN not found');
    return grn;
  }

  async create(dto: CreateGrnDto, user: AuthUser) {
    await this.assertSupplierWarehouseMaterialsExist(
      dto.supplierId,
      dto.warehouseId,
      dto.items.map((i) => i.rawMaterialId),
    );

    let computed;
    try {
      computed = computeGrnLines(dto.items, this.defaultVatPercent);
    } catch {
      throw new BadRequestException('GRN must have at least one valid line');
    }

    const currency = (dto.currency ?? 'GEL').toUpperCase();
    const receiptDate = new Date(dto.receiptDate);

    const grn = await this.prisma.grn.create({
      data: {
        status: DocumentState.DRAFT,
        supplierId: dto.supplierId,
        warehouseId: dto.warehouseId,
        receiptDate,
        currency,
        subtotal: computed.subtotal,
        vatAmount: computed.vatAmount,
        totalAmount: computed.totalAmount,
        notes: dto.notes ?? null,
        createdById: user.userId,
        updatedById: user.userId,
        items: {
          create: computed.lines.map((l) => ({
            rawMaterialId: l.rawMaterialId,
            quantity: l.quantity,
            unit: l.unit,
            unitPrice: l.unitPrice,
            lineSubtotal: l.lineSubtotal,
            lineVatAmount: l.lineVatAmount,
            lineTotal: l.lineTotal,
          })),
        },
      },
      include: grnInclude,
    });

    await this.audit.log({
      action: AuditAction.CREATE,
      entityType: 'Grn',
      entityId: grn.id,
      userId: user.userId,
      afterData: this.serializeGrn(grn),
    });

    return grn;
  }

  async update(id: string, dto: UpdateGrnDto, user: AuthUser) {
    const existing = await this.findOne(id);
    if (existing.status !== DocumentState.DRAFT) {
      throw new BadRequestException('Only DRAFT GRN can be edited');
    }

    const supplierId = dto.supplierId ?? existing.supplierId;
    const warehouseId = dto.warehouseId ?? existing.warehouseId;
    const receiptDate = dto.receiptDate ? new Date(dto.receiptDate) : existing.receiptDate;
    const currency = (dto.currency ?? existing.currency).toUpperCase();
    const notes = dto.notes !== undefined ? dto.notes : existing.notes;

    const beforeSnapshot = this.serializeGrn(existing);

    if (dto.items !== undefined) {
      if (!dto.items.length) {
        throw new BadRequestException('GRN must have at least one line when items are supplied');
      }
      await this.assertSupplierWarehouseMaterialsExist(
        supplierId,
        warehouseId,
        dto.items.map((i) => i.rawMaterialId),
      );

      let computed;
      try {
        computed = computeGrnLines(dto.items, this.defaultVatPercent);
      } catch {
        throw new BadRequestException('Invalid GRN lines');
      }

      await this.prisma.grnItem.deleteMany({ where: { grnId: id } });

      const grn = await this.prisma.grn.update({
        where: { id },
        data: {
          supplierId,
          warehouseId,
          receiptDate,
          currency,
          subtotal: computed.subtotal,
          vatAmount: computed.vatAmount,
          totalAmount: computed.totalAmount,
          notes,
          updatedById: user.userId,
          items: {
            create: computed.lines.map((l) => ({
              rawMaterialId: l.rawMaterialId,
              quantity: l.quantity,
              unit: l.unit,
              unitPrice: l.unitPrice,
              lineSubtotal: l.lineSubtotal,
              lineVatAmount: l.lineVatAmount,
              lineTotal: l.lineTotal,
            })),
          },
        },
        include: grnInclude,
      });

      await this.audit.log({
        action: AuditAction.UPDATE,
        entityType: 'Grn',
        entityId: grn.id,
        userId: user.userId,
        beforeData: beforeSnapshot,
        afterData: this.serializeGrn(grn),
      });

      return grn;
    }

    await this.assertSupplierWarehouseMaterialsExist(supplierId, warehouseId, existing.items.map((i) => i.rawMaterialId));

    const grn = await this.prisma.grn.update({
      where: { id },
      data: {
        supplierId,
        warehouseId,
        receiptDate,
        currency,
        notes,
        updatedById: user.userId,
      },
      include: grnInclude,
    });

    await this.audit.log({
      action: AuditAction.UPDATE,
      entityType: 'Grn',
      entityId: grn.id,
      userId: user.userId,
      beforeData: beforeSnapshot,
      afterData: this.serializeGrn(grn),
    });

    return grn;
  }

  async confirm(id: string, user: AuthUser) {
    const existing = await this.findOne(id);
    this.documentState.assertTransition(existing.status, DocumentState.CONFIRMED);

    const warehouse = await this.prisma.warehouse.findUnique({
      where: { id: existing.warehouseId },
    });
    if (!warehouse) throw new NotFoundException('Warehouse not found');

    const beforeSnapshot = { status: existing.status, docNo: existing.docNo };

    const grn = await this.prisma.$transaction(async (tx) => {
      const { docNo } = await this.numbering.allocateNext(tx, {
        docType: 'GRN',
        siteCode: warehouse.siteCode,
        at: existing.receiptDate,
      });

      return tx.grn.update({
        where: { id },
        data: {
          status: DocumentState.CONFIRMED,
          docNo,
          updatedById: user.userId,
        },
        include: grnInclude,
      });
    });

    await this.audit.log({
      action: AuditAction.STATE_CHANGE,
      entityType: 'Grn',
      entityId: grn.id,
      userId: user.userId,
      beforeData: beforeSnapshot,
      afterData: { status: grn.status, docNo: grn.docNo },
    });

    return grn;
  }

  async post(id: string, user: AuthUser) {
    return this.transitionStatus(id, DocumentState.POSTED, user, null);
  }

  async cancel(id: string, user: AuthUser, notes?: string | null) {
    const existing = await this.findOne(id);
    if (existing.status === DocumentState.DRAFT) {
      this.assertPermission(user, ['grn.write']);
    } else if (existing.status === DocumentState.CONFIRMED) {
      this.assertPermission(user, ['grn.confirm']);
    } else {
      throw new BadRequestException('Only DRAFT or CONFIRMED GRN can be cancelled');
    }

    this.documentState.assertTransition(existing.status, DocumentState.CANCELLED);

    const beforeSnapshot = { status: existing.status, docNo: existing.docNo };

    const grn = await this.prisma.grn.update({
      where: { id },
      data: {
        status: DocumentState.CANCELLED,
        notes: notes != null && notes !== '' ? notes : existing.notes,
        updatedById: user.userId,
      },
      include: grnInclude,
    });

    await this.audit.log({
      action: AuditAction.STATE_CHANGE,
      entityType: 'Grn',
      entityId: grn.id,
      userId: user.userId,
      reason: 'Cancel',
      beforeData: beforeSnapshot,
      afterData: { status: grn.status, notes: grn.notes },
    });

    return grn;
  }

  async reverse(id: string, user: AuthUser, reason: string) {
    return this.transitionStatus(id, DocumentState.REVERSED, user, reason.trim());
  }

  private async transitionStatus(
    id: string,
    to: DocumentState,
    user: AuthUser,
    reason: string | null,
  ) {
    const existing = await this.findOne(id);
    this.documentState.assertTransition(existing.status, to, reason);

    const beforeSnapshot = { status: existing.status, docNo: existing.docNo };

    const grn = await this.prisma.grn.update({
      where: { id },
      data: {
        status: to,
        updatedById: user.userId,
      },
      include: grnInclude,
    });

    await this.audit.log({
      action: AuditAction.STATE_CHANGE,
      entityType: 'Grn',
      entityId: grn.id,
      userId: user.userId,
      reason: reason ?? undefined,
      beforeData: beforeSnapshot,
      afterData: { status: grn.status },
    });

    return grn;
  }

  private assertPermission(user: AuthUser, codes: string[]) {
    if (user.permissions.includes('admin.all')) return;
    if (codes.some((c) => user.permissions.includes(c))) return;
    throw new ForbiddenException('Insufficient permission');
  }

  private async assertSupplierWarehouseMaterialsExist(
    supplierId: string,
    warehouseId: string,
    materialIds: string[],
  ) {
    const [supplier, warehouse] = await Promise.all([
      this.prisma.supplier.findUnique({ where: { id: supplierId } }),
      this.prisma.warehouse.findUnique({ where: { id: warehouseId } }),
    ]);
    if (!supplier) throw new NotFoundException('Supplier not found');
    if (!warehouse) throw new NotFoundException('Warehouse not found');

    const uniqueMaterials = [...new Set(materialIds)];
    const count = await this.prisma.rawMaterial.count({
      where: { id: { in: uniqueMaterials } },
    });
    if (count !== uniqueMaterials.length) {
      throw new BadRequestException('One or more raw materials were not found');
    }
  }

  private serializeGrn(grn: {
    id: string;
    docNo: string | null;
    status: DocumentState;
    supplierId: string;
    warehouseId: string;
    receiptDate: Date;
    currency: string;
    subtotal: Prisma.Decimal;
    vatAmount: Prisma.Decimal;
    totalAmount: Prisma.Decimal;
    notes: string | null;
    items?: Array<{
      id: string;
      rawMaterialId: string;
      quantity: Prisma.Decimal;
      unit: string;
      unitPrice: Prisma.Decimal;
      lineSubtotal: Prisma.Decimal;
      lineVatAmount: Prisma.Decimal;
      lineTotal: Prisma.Decimal;
    }>;
  }) {
    return {
      id: grn.id,
      docNo: grn.docNo,
      status: grn.status,
      supplierId: grn.supplierId,
      warehouseId: grn.warehouseId,
      receiptDate: grn.receiptDate.toISOString(),
      currency: grn.currency,
      subtotal: grn.subtotal.toString(),
      vatAmount: grn.vatAmount.toString(),
      totalAmount: grn.totalAmount.toString(),
      notes: grn.notes,
      items: grn.items?.map((i) => ({
        id: i.id,
        rawMaterialId: i.rawMaterialId,
        quantity: i.quantity.toString(),
        unit: i.unit,
        unitPrice: i.unitPrice.toString(),
        lineSubtotal: i.lineSubtotal.toString(),
        lineVatAmount: i.lineVatAmount.toString(),
        lineTotal: i.lineTotal.toString(),
      })),
    };
  }
}
