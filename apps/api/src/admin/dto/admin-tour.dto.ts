import { IsString, IsOptional, IsArray, IsNumber, IsEnum, IsBoolean, ValidateNested, IsInt, IsObject, Min, Max, Allow } from 'class-validator';
import { Type } from 'class-transformer';

export enum AdminTourStatus { DRAFT='DRAFT', READY='READY', PUBLISHED='PUBLISHED', SELLING='SELLING', SOLD_OUT='SOLD_OUT', EXPIRED='EXPIRED', CANCELLED='CANCELLED', INACTIVE='INACTIVE' }
export enum AdminTourKind { SINGLE='SINGLE', COMBINED='COMBINED', CRUISE='CRUISE', TRAIN='TRAIN' }
export enum AdminTourCurrency { IRR='IRR', USD='USD', EUR='EUR', AED='AED', TRY='TRY', GBP='GBP' }
export enum AdminSegmentKind { HOTEL='HOTEL', FLIGHT='FLIGHT', TRAIN='TRAIN', TRANSFER='TRANSFER' }
export enum AdminRateType { DOUBLE='DOUBLE', SINGLE='SINGLE', EXTRA_BED='EXTRA_BED', CHILD_NO_BED='CHILD_NO_BED', INFANT='INFANT' }

export class HotelRatesDto {
  @IsOptional() @IsNumber() @Min(0) doublePrice?: number;
  @IsOptional() @IsNumber() @Min(0) singlePrice?: number;
  @IsOptional() @IsNumber() @Min(0) extraBedPrice?: number;
  @IsOptional() @IsNumber() @Min(0) childNoBedPrice?: number;
  @IsOptional() @IsNumber() @Min(0) infantPrice?: number;
}
export class TourHotelInputDto {
  @IsString() hotelId: string;
  @IsOptional() @IsInt() @Min(0) @Type(() => Number) nights?: number;
  @IsOptional() @IsInt() @Min(0) @Type(() => Number) priority?: number;
  @IsObject() prices: Record<string, HotelRatesDto>;
}
export class TourPlaceInputDto {
  @IsOptional() @IsString() destinationId?: string;
  @IsOptional() @IsInt() @Min(1) @Max(14) @Type(() => Number) nights?: number;
  @IsOptional() @IsString() label?: string;
}
export class TourPackageItemInputDto {
  @IsInt() @Min(1) @Type(() => Number) placeIndex: number;
  @IsString() hotelId: string;
}
export class TourPackageInputDto {
  @IsOptional() @IsInt() @Min(0) @Type(() => Number) priority?: number;
  @IsOptional() @IsString() label?: string;
  @IsObject() prices: Record<string, HotelRatesDto>;
  @IsArray() @ValidateNested({ each: true }) @Type(() => TourPackageItemInputDto) items: TourPackageItemInputDto[];
}
export class DateAdjustmentInputDto {
  @IsOptional() @IsString() hotelId?: string;
  @IsOptional() @IsInt() @Min(1) @Type(() => Number) packageIndex?: number;
  @IsOptional() @IsInt() @Min(1) @Type(() => Number) cabinIndex?: number;
  @IsOptional() @IsInt() @Min(1) @Type(() => Number) segmentIndex?: number;
  @IsEnum(AdminTourCurrency) currency: AdminTourCurrency;
  @IsEnum(AdminRateType) rateType: AdminRateType;
  @IsNumber() delta: number;
}
export class TourDateInputDto {
  @IsString() startDate: string;
  @IsString() endDate: string;
  @IsInt() @Min(1) @Type(() => Number) totalCapacity: number;
  @IsOptional() @IsInt() @Min(0) @Type(() => Number) remainingCapacity?: number;
  @IsOptional() @IsString() status?: string;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => DateAdjustmentInputDto) adjustments?: DateAdjustmentInputDto[];
}
export class TourItineraryDto {
  @IsInt() @Type(() => Number) dayNumber: number;
  @IsString() title: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsInt() @Type(() => Number) order?: number;
}
export class TourServiceDto {
  @IsString() name: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsBoolean() isIncluded?: boolean;
}
export class TourCabinInputDto {
  @IsString() name: string;
  @IsOptional() @IsString() code?: string;
  @IsOptional() @IsString() vehicleCabinTypeId?: string;
  @IsOptional() @IsInt() @Min(0) @Type(() => Number) priority?: number;
  @IsObject() prices: Record<string, HotelRatesDto>;
}
export class TourSegmentInputDto {
  @IsEnum(AdminSegmentKind) kind: AdminSegmentKind;
  @IsOptional() @IsInt() @Min(0) @Type(() => Number) priority?: number;
  @IsOptional() @IsString() label?: string;
  @IsOptional() @IsString() destinationId?: string;
  @IsOptional() @IsString() hotelId?: string;
  @IsOptional() @IsInt() @Min(0) @Max(30) @Type(() => Number) nights?: number;
  @IsOptional() @IsString() originText?: string;
  @IsOptional() @IsString() destinationText?: string;
  @IsOptional() @IsBoolean() roundTrip?: boolean;
  @IsOptional() @IsObject() prices?: Record<string, HotelRatesDto>;
}
export class CreateAdminTourDto {
  @IsString() title: string;
  @IsString() slug: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() shortDescription?: string;
  @IsOptional() @IsString() categoryId?: string;
  @IsOptional() @IsString() destinationId?: string;
  @IsOptional() @IsEnum(AdminTourStatus) status?: AdminTourStatus;
  @IsOptional() @IsEnum(AdminTourKind) tourKind?: AdminTourKind;
  @IsOptional() @IsInt() @Min(2) @Max(6) @Type(() => Number) placeCount?: number;
  @IsOptional() @IsString() vehicleId?: string;
  @IsOptional() @IsInt() @Min(1) @Max(60) @Type(() => Number) vehicleNights?: number;
  @IsOptional() @IsInt() @Min(0) @Type(() => Number) durationDays?: number;
  @IsOptional() @IsInt() @Min(0) @Type(() => Number) durationNights?: number;
  @IsOptional() @IsString() transportType?: string;
  @IsOptional() @Allow() images?: any;
  @IsOptional() @IsEnum(AdminTourCurrency) primaryCurrency?: AdminTourCurrency;
  @IsOptional() @IsEnum(AdminTourCurrency) secondaryCurrency?: AdminTourCurrency;
  @IsOptional() @IsObject() discounts?: Record<string, number>;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => TourHotelInputDto) hotels?: TourHotelInputDto[];
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => TourPlaceInputDto) places?: TourPlaceInputDto[];
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => TourPackageInputDto) packages?: TourPackageInputDto[];
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => TourCabinInputDto) cabins?: TourCabinInputDto[];
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => TourSegmentInputDto) segments?: TourSegmentInputDto[];
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => TourDateInputDto) dates?: TourDateInputDto[];
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => TourItineraryDto) itineraries?: TourItineraryDto[];
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => TourServiceDto) services?: TourServiceDto[];

  @IsOptional() @Allow() fixedPrimaryRates?: any;
}
export class UpdateAdminTourDto extends CreateAdminTourDto {}
export class AdminTourQueryDto {
  @IsOptional() @Type(() => Number) page?: number;
  @IsOptional() @Type(() => Number) limit?: number;
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsEnum(AdminTourStatus) status?: AdminTourStatus;
  @IsOptional() @IsString() categoryId?: string;
  @IsOptional() @IsString() destinationId?: string;
}
export class ChangeTourStatusDto { @IsEnum(AdminTourStatus) status: AdminTourStatus; }
