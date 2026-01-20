
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsNumber, IsString, IsOptional, IsBoolean, IsObject, Min } from "class-validator";

export enum ShopItemType {
    GOLD = "GOLD",
    GEM = "GEM",
    CASH = "CASH"
}

export class CreateShopItemDto {
    @ApiProperty()
    @IsString()
    key: string;

    @ApiProperty({ enum: ShopItemType })
    @IsEnum(ShopItemType)
    type: ShopItemType;

    @ApiProperty()
    @IsString()
    name: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty()
    @IsNumber()
    @Min(0)
    price: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    currency?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    stock?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsObject()
    limitConfig?: Record<string, any>;

    @ApiPropertyOptional()
    @IsOptional()
    @IsObject()
    rewardConfig?: Record<string, any>;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    isVisible?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    icon?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    sortOrder?: number;
}
