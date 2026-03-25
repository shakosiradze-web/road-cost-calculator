import { Prisma } from '@prisma/client';
import type { GrnLineInputDto } from './dto/grn-line-input.dto';

const DEFAULT_VAT_PERCENT = 18;

export type ComputedLine = {
  rawMaterialId: string;
  quantity: Prisma.Decimal;
  unit: string;
  unitPrice: Prisma.Decimal;
  lineSubtotal: Prisma.Decimal;
  lineVatAmount: Prisma.Decimal;
  lineTotal: Prisma.Decimal;
};

function roundMoney2(value: Prisma.Decimal): Prisma.Decimal {
  return value.toDecimalPlaces(2);
}

function roundQty3(value: Prisma.Decimal): Prisma.Decimal {
  return value.toDecimalPlaces(3);
}

function roundPrice4(value: Prisma.Decimal): Prisma.Decimal {
  return value.toDecimalPlaces(4);
}

export function computeGrnLines(
  items: GrnLineInputDto[],
  defaultVatPercent: number = DEFAULT_VAT_PERCENT,
): { lines: ComputedLine[]; subtotal: Prisma.Decimal; vatAmount: Prisma.Decimal; totalAmount: Prisma.Decimal } {
  if (!items?.length) {
    throw new Error('GRN must have at least one line');
  }

  const lines: ComputedLine[] = [];
  let subtotal = new Prisma.Decimal(0);
  let vatAmount = new Prisma.Decimal(0);

  for (const item of items) {
    const rate = item.vatRatePercent ?? defaultVatPercent;
    const qty = roundQty3(new Prisma.Decimal(item.quantity));
    const unitPrice = roundPrice4(new Prisma.Decimal(item.unitPriceExVat));
    const lineSubtotal = roundMoney2(qty.mul(unitPrice));
    const lineVat = roundMoney2(lineSubtotal.mul(rate).div(100));
    const lineTotal = roundMoney2(lineSubtotal.add(lineVat));

    lines.push({
      rawMaterialId: item.rawMaterialId,
      quantity: qty,
      unit: item.unit.trim(),
      unitPrice,
      lineSubtotal,
      lineVatAmount: lineVat,
      lineTotal,
    });

    subtotal = subtotal.add(lineSubtotal);
    vatAmount = vatAmount.add(lineVat);
  }

  const totalAmount = roundMoney2(subtotal.add(vatAmount));

  return {
    lines,
    subtotal: roundMoney2(subtotal),
    vatAmount: roundMoney2(vatAmount),
    totalAmount,
  };
}
