import {
  IsString, IsOptional, IsArray, IsNumber, IsEnum, IsBoolean,
  ValidateNested, IsInt, IsObject, Min, Max, Allow,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum AdminTourStatus {
  DRAFT = 'DRAFT', READY = 'READY', PUBLISHED = 'PUBLISHED', SELLING = 'SELLING',
  SOLD_OUT = 'SOLD_OUT', EXPIRED = 'EXPIRED', CANCELLED = 'CANCELLED', INACTIVE = 'INACTIVE',
}

export enum AdminTourCurrency { IRR = 'IRR', USD = 'USD', EUR = 'EUR', AED = 'AED', TRY = 'TRY', GBP = 'GBP' }
export enum AdminRateType { DOUBLE = 'DOUBLE', SINGLE = 'SINGLE', EXTRA_BED = 'EXTRA_BED', CHILD_NO_BED = 'CHILD_NO_BED', INFANT = 'INFANT' }

/* ─── نرخ‌های یک هتل در یک ارز ─── */
export class HotelRatesDto {
  @IsOptional() @IsNumber() @Min(0) doublePrice?: number;
  @IsOptional() @IsNumber() @Min(0) singlePrice?: number;
  @IsOptional() @IsNumber() @Min(0) extraBedPrice?: number;
  @IsOptional() @IsNumber() @Min(0) childNoBedPrice?: number;
  @IsOptional() @IsNumber() @Min(0) infantPrice?: number;
}

/* ─── هتل تور: hotelId از هتل‌های Core + نرخ‌ها per ارز ─── */
export class TourHotelInputDto {
  @IsString() hotelId: string;
  @IsOptional() @IsInt() @Min(0) @Type(() => Number) nights?: number;
  @IsOptional() @IsInt() @Min(0) @Type(() => Number) priority?: number;
  @IsObject() prices: Record<string, HotelRatesDto>; // کلید = ارز فعال؛ در سرویس اعتبارسنجی می‌شود
}

/* ─── تعدیل نرخ یک هتل در یک تاریخ (می‌تواند منفی باشد) ─── */
export class DateAdjustmentInputDto {
  @IsString() hotelId: string;
  @IsEnum(AdminTourCurrency) currency: AdminTourCurrency;
  @IsEnum(AdminRateType) rateType: AdminRateType;
  @IsNumber() delta: number;
}

export class TourDateInputDto {
  @IsString() startDate: string; // ISO میلادی
  @IsString() endDate: string;
  @IsInt() @Min(1) @Type(() => Number) totalCapacity: number;
  @IsOptional() @IsInt() @Min(0) @Type(() => Number) remainingCapacity?: number;
  @IsOptional() @IsString() status?: string; // ACTIVE | FULL | CANCELLED
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => DateAdjustmentInputDto)
  adjustments?: DateAdjustmentInputDto[];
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

export class CreateAdminTourDto {
  @IsString() title: string;
  @IsString() slug: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() shortDescription?: string;
  @IsOptional() @IsString() categoryId?: string;
  @IsOptional() @IsString() destinationId?: string;
  @IsOptional() @IsEnum(AdminTourStatus) status?: AdminTourStatus;
  @IsOptional() @IsInt() @Min(0) @Type(() => Number) durationDays?: number;
  @IsOptional() @IsInt() @Min(0) @Type(() => Number) durationNights?: number;
  @IsOptional() @IsString() transportType?: string;
  @IsOptional() @Allow() images?: any;

  @IsOptional() @IsEnum(AdminTourCurrency) primaryCurrency?: AdminTourCurrency;
  @IsOptional() @IsEnum(AdminTourCurrency) secondaryCurrency?: AdminTourCurrency;
  @IsOptional() @IsObject() discounts?: Record<string, number>; // {"IRR":10,"USD":5}

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => TourHotelInputDto)
  hotels?: TourHotelInputDto[];
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => TourDateInputDto)
  dates?: TourDateInputDto[];
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => TourItineraryDto)
  itineraries?: TourItineraryDto[];
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => TourServiceDto)
  services?: TourServiceDto[];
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

export class ChangeTourStatusDto {
  @IsEnum(AdminTourStatus) status: AdminTourStatus;
}