import { IsString, IsOptional, IsUUID, IsInt } from 'class-validator';

export class CreateFileDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsUUID()
  folderId?: string;

  @IsOptional()
  @IsString()
  alt?: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  metadata?: any;
}
