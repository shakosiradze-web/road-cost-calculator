import { IsString, MinLength } from 'class-validator';

export class ReverseGrnDto {
  @IsString()
  @MinLength(3)
  reason!: string;
}
