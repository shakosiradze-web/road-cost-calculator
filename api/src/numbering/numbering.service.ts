import { Injectable } from '@nestjs/common';
import { Prisma, type PrismaClient } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type AllocateDocNumberParams = {
  docType: string;
  siteCode: string;
  at?: Date;
};

@Injectable()
export class NumberingService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Allocates next sequence for `{docType}/{siteCode}/{YYYY}/{MM}/{SEQ}` (SEQ 4 digits).
   * Call inside the same transaction that assigns `docNo` to the document.
   */
  async allocateNext(
    tx: Omit<PrismaClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$extends'>,
    params: AllocateDocNumberParams,
  ): Promise<{ seq: number; docNo: string }> {
    const at = params.at ?? new Date();
    const year = at.getFullYear();
    const month = at.getMonth() + 1;
    const site = params.siteCode.toUpperCase();
    const type = params.docType.toUpperCase();

    const where = {
      docType_siteCode_year_month: {
        docType: type,
        siteCode: site,
        year,
        month,
      },
    } as const;

    const existing = await tx.documentSequence.findUnique({ where });

    let seq: number;
    if (!existing) {
      const row = await tx.documentSequence.create({
        data: { docType: type, siteCode: site, year, month, lastValue: 1 },
      });
      seq = row.lastValue;
    } else {
      const row = await tx.documentSequence.update({
        where: { id: existing.id },
        data: { lastValue: { increment: 1 } },
      });
      seq = row.lastValue;
    }

    const docNo = `${type}/${site}/${year}/${String(month).padStart(2, '0')}/${String(seq).padStart(4, '0')}`;

    return { seq, docNo };
  }

  /** Convenience: runs in a new transaction (use when not already in tx). */
  async allocateNextStandalone(params: AllocateDocNumberParams): Promise<{ seq: number; docNo: string }> {
    return this.prisma.$transaction((tx) => this.allocateNext(tx, params), {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });
  }
}
