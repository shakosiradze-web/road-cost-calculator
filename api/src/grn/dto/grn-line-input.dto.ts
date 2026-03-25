import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString, IsUUID, Max, Min, MinLength } from 'class-validator';

export class GrnLineInputDto {
  @IsUUID()
  rawMaterialId!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.001)
  quantity!: number;

  @IsString()
  @MinLength(1)
  unit!: string;

  /** Unit price excluding VAT (GEL). */
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  unitPriceExVat!: number;

  /** VAT percentage, e.g. 18. Default 18 if omitted. */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  vatRatePercent?: number;
}
