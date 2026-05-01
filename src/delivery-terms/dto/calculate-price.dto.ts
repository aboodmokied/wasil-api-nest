import { IsNotEmpty, IsString } from 'class-validator';

export class CalculatePriceDto {
  @IsString()
  @IsNotEmpty()
  from: string;

  @IsString()
  @IsNotEmpty()
  to: string;
}
