import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, Min, IsUUID, IsDateString } from 'class-validator';
import { Type } from 'class-transformer';
export class FindShowingsQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() filmId?: string;
  @ApiPropertyOptional({ example: '2027-12-20' }) @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/) @IsDateString({ strict: true }) date?: string;
  @ApiPropertyOptional({ default: 1, minimum: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' }) @IsOptional() @IsIn(['asc', 'desc']) sort: 'asc' | 'desc' = 'asc';
}
