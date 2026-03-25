import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import type { AuthUser } from '../auth/auth.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { CreateWarehouseDto } from './dto/create-warehouse.dto';
import { UpdateWarehouseDto } from './dto/update-warehouse.dto';
import { CreateRawMaterialDto } from './dto/create-raw-material.dto';
import { UpdateRawMaterialDto } from './dto/update-raw-material.dto';

@Injectable()
export class MasterDataService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listSuppliers() {
    return this.prisma.supplier.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async getSupplier(id: string) {
    const row = await this.prisma.supplier.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Supplier not found');
    return row;
  }

  async createSupplier(dto: CreateSupplierDto, user: AuthUser) {
    try {
      const row = await this.prisma.supplier.create({
        data: {
          code: dto.code.trim(),
          name: dto.name.trim(),
          taxId: dto.taxId?.trim() || null,
          phone: dto.phone?.trim() || null,
        },
      });
      await this.audit.log({
        action: AuditAction.CREATE,
        entityType: 'Supplier',
        entityId: row.id,
        userId: user.userId,
        afterData: row,
      });
      return row;
    } catch (e) {
      this.handleUniqueViolation(e, 'Supplier code already exists');
    }
  }

  async updateSupplier(id: string, dto: UpdateSupplierDto, user: AuthUser) {
    const before = await this.getSupplier(id);
    try {
      const row = await this.prisma.supplier.update({
        where: { id },
        data: {
          code: dto.code?.trim(),
          name: dto.name?.trim(),
          taxId: dto.taxId?.trim(),
          phone: dto.phone?.trim(),
        },
      });
      await this.audit.log({
        action: AuditAction.UPDATE,
        entityType: 'Supplier',
        entityId: row.id,
        userId: user.userId,
        beforeData: before,
        afterData: row,
      });
      return row;
    } catch (e) {
      this.handleUniqueViolation(e, 'Supplier code already exists');
    }
  }

  async listWarehouses() {
    return this.prisma.warehouse.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async getWarehouse(id: string) {
    const row = await this.prisma.warehouse.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Warehouse not found');
    return row;
  }

  async createWarehouse(dto: CreateWarehouseDto, user: AuthUser) {
    try {
      const row = await this.prisma.warehouse.create({
        data: {
          code: dto.code.trim(),
          name: dto.name.trim(),
          siteCode: dto.siteCode.trim().toUpperCase(),
        },
      });
      await this.audit.log({
        action: AuditAction.CREATE,
        entityType: 'Warehouse',
        entityId: row.id,
        userId: user.userId,
        afterData: row,
      });
      return row;
    } catch (e) {
      this.handleUniqueViolation(e, 'Warehouse code already exists');
    }
  }

  async updateWarehouse(id: string, dto: UpdateWarehouseDto, user: AuthUser) {
    const before = await this.getWarehouse(id);
    try {
      const row = await this.prisma.warehouse.update({
        where: { id },
        data: {
          code: dto.code?.trim(),
          name: dto.name?.trim(),
          siteCode: dto.siteCode?.trim().toUpperCase(),
        },
      });
      await this.audit.log({
        action: AuditAction.UPDATE,
        entityType: 'Warehouse',
        entityId: row.id,
        userId: user.userId,
        beforeData: before,
        afterData: row,
      });
      return row;
    } catch (e) {
      this.handleUniqueViolation(e, 'Warehouse code already exists');
    }
  }

  async listRawMaterials() {
    return this.prisma.rawMaterial.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async getRawMaterial(id: string) {
    const row = await this.prisma.rawMaterial.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Raw material not found');
    return row;
  }

  async createRawMaterial(dto: CreateRawMaterialDto, user: AuthUser) {
    try {
      const row = await this.prisma.rawMaterial.create({
        data: {
          code: dto.code.trim(),
          name: dto.name.trim(),
          unit: dto.unit.trim(),
        },
      });
      await this.audit.log({
        action: AuditAction.CREATE,
        entityType: 'RawMaterial',
        entityId: row.id,
        userId: user.userId,
        afterData: row,
      });
      return row;
    } catch (e) {
      this.handleUniqueViolation(e, 'Raw material code already exists');
    }
  }

  async updateRawMaterial(id: string, dto: UpdateRawMaterialDto, user: AuthUser) {
    const before = await this.getRawMaterial(id);
    try {
      const row = await this.prisma.rawMaterial.update({
        where: { id },
        data: {
          code: dto.code?.trim(),
          name: dto.name?.trim(),
          unit: dto.unit?.trim(),
        },
      });
      await this.audit.log({
        action: AuditAction.UPDATE,
        entityType: 'RawMaterial',
        entityId: row.id,
        userId: user.userId,
        beforeData: before,
        afterData: row,
      });
      return row;
    } catch (e) {
      this.handleUniqueViolation(e, 'Raw material code already exists');
    }
  }

  private handleUniqueViolation(error: unknown, message: string): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new BadRequestException(message);
    }
    throw error;
  }
}
