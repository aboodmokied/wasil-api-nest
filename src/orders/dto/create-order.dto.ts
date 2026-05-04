import { Type } from 'class-transformer';
import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

export class OrderItemDto {
  // @IsUUID()
  @IsNotEmpty()
  menuItemId: string;

  @IsNumber()
  @Min(1)
  quantity: number;

  @IsNumber()
  @IsPositive()
  price: number;
}

export class CreateOrderDto {
  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  restaurantIds: string[];

  // @IsUUID()
  @IsNotEmpty()
  areaId: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];
}



export class BatchOrderItemDto {
  @IsNotEmpty()
  menuItemId: string;

  @IsNumber()
  @Min(1)
  quantity: number;

  @IsNumber()
  @IsPositive()
  price: number;
}

export class CreateBatchOrderDto {
  @IsNotEmpty()
  batchId: string;

  @IsNotEmpty()
  areaId: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BatchOrderItemDto)
  items: BatchOrderItemDto[];
}