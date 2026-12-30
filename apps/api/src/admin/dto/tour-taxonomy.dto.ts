import { IsString, IsOptional, IsBoolean, IsInt, IsEnum, Min, Matches } from 'class-validator';
import { Type } from 'class-transformer';

export enum AdminDestKind { COUNTRY = 'COUNTRY', CITY = 'CITY' }

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class CreateTourCategoryDto {
  @IsOptional() @IsString() image?: string;
  @IsOptional() @IsString() banner?: string;
  @IsString() name: string;
  @IsString() @Matches(SLUG_RE, { message: 'slug باید لاتین و kebab-case باشد' }) slug: string;
}
export class UpdateTourCategoryDto {
  @IsOptional() @IsString() image?: string;
  @IsOptional() @IsString() banner?: string;
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() @Matches(SLUG_RE) slug?: string;
}

export class CreateTourDestinationDto {
  @IsString() name: string;
  @IsString() @Matches(SLUG_RE, { message: 'slug باید لاتین و kebab-case باشد' }) slug: string;
  @IsOptional() @IsString() parentId?: string;
  @IsOptional() @IsEnum(AdminDestKind) kind?: AdminDestKind;
  @IsOptional() @IsBoolean() isDomestic?: boolean;
  @IsOptional() @IsString() image?: string;
  @IsOptional() @IsString() banner?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsInt() @Min(0) @Type(() => Number) sortOrder?: number;
  @IsOptional() @IsBoolean() isActive?: boolean;
}
export class UpdateTourDestinationDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() @Matches(SLUG_RE) slug?: string;
  @IsOptional() @IsString() parentId?: string;
  @IsOptional() @IsEnum(AdminDestKind) kind?: AdminDestKind;
  @IsOptional() @IsBoolean() isDomestic?: boolean;
  @IsOptional() @IsString() image?: string;
  @IsOptional() @IsString() banner?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsInt() @Min(0) @Type(() => Number) sortOrder?: number;
  @IsOptional() @IsBoolean() isActive?: boolean;
}