import { IsString, IsOptional, IsArray, IsInt, IsBoolean, IsEnum, ValidateNested, Min, Max, Allow } from 'class-validator';
import { Type } from 'class-transformer';

export enum VehicleKindDto { SHIP = 'SHIP', TRAIN = 'TRAIN' }
export enum CabinCategoryDto {
  INSIDE='INSIDE', OCEANVIEW='OCEANVIEW', BALCONY='BALCONY', SUITE='SUITE',
  COMPARTMENT_2='COMPARTMENT_2', COMPARTMENT_4='COMPARTMENT_4', COMPARTMENT_6='COMPARTMENT_6',
  SALON='SALON', VIP='VIP', SLEEPER_SUITE='SLEEPER_SUITE', OTHER='OTHER',
}
export class CabinTypeInputDto {
  @IsOptional() @IsString() id?: string;
  @IsString() name: string;
  @IsOptional() @IsString() code?: string;
  @IsOptional() @IsEnum(CabinCategoryDto) category?: CabinCategoryDto;
  @IsOptional() @IsInt() @Min(1) @Max(12) @Type(() => Number) maxOccupancy?: number;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @Allow() images?: any;
  @IsOptional() @IsInt() @Type(() => Number) sortOrder?: number;
}
export class CreateVehicleDto {
  @IsEnum(VehicleKindDto) kind: VehicleKindDto;
  @IsString() name: string;
  @IsOptional() @IsString() nameEn?: string;
  @IsOptional() @IsString() slug?: string;
  @IsOptional() @IsString() operator?: string;
  @IsOptional() @IsInt() @Min(1) @Max(5) @Type(() => Number) stars?: number;
  @IsOptional() @IsInt() @Min(0) @Type(() => Number) capacity?: number;
  @IsOptional() @IsString() featuredImage?: string;
  @IsOptional() @Allow() galleryImages?: any;
  @IsOptional() @IsString() shortDescription?: string;
  @IsOptional() @IsString() fullDescription?: string;
  @IsOptional() @Allow() amenities?: any;
  @IsOptional() @Allow() specs?: any;
  @IsOptional() @IsString() seoTitle?: string;
  @IsOptional() @IsString() seoDescription?: string;
  @IsOptional() @IsString() seoImage?: string;
  @IsOptional() @IsString() focusKeyword?: string;
  @IsOptional() @IsString() ogImage?: string;
  @IsOptional() @IsString() canonical?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsInt() @Type(() => Number) sortOrder?: number;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CabinTypeInputDto) cabinTypes?: CabinTypeInputDto[];
}
export class UpdateVehicleDto extends CreateVehicleDto {}
export class QueryVehicleDto {
  @IsOptional() @IsEnum(VehicleKindDto) kind?: VehicleKindDto;
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @Type(() => Number) page?: number;
  @IsOptional() @Type(() => Number) limit?: number;
}
