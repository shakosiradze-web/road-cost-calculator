import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateRawMaterialDto {
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  code!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(200)
  name!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(20)
  unit!: string;
}
