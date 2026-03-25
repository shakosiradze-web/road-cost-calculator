import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CancelGrnDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
