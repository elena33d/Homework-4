import { plainToInstance, Transform } from 'class-transformer';
import { IsByteLength, IsEmail, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min, MinLength, validateSync } from 'class-validator';
export class EnvironmentVariables {
  @IsOptional() @Transform(({ value }) => Number(value)) @IsInt() @Min(1) @Max(65535) PORT = 3000;
  @IsString() @IsNotEmpty() DB_HOST!: string;
  @Transform(({ value }) => Number(value)) @IsInt() @Min(1) @Max(65535) DB_PORT!: number;
  @IsString() @IsNotEmpty() DB_USERNAME!: string;
  @IsString() @IsNotEmpty() DB_PASSWORD!: string;
  @IsString() @IsNotEmpty() DB_DATABASE!: string;
  @IsString() @MinLength(32) JWT_ACCESS_SECRET!: string;
  @Transform(({ value }) => Number(value)) @IsInt() @Min(1) @Max(60) JWT_ACCESS_TTL_MINUTES!: number;
  @Transform(({ value }) => Number(value)) @IsInt() @Min(1) @Max(365) JWT_REFRESH_TTL_DAYS!: number;
  // потрібні тільки для npm run seed
  @IsOptional() @IsEmail() ADMIN_EMAIL?: string;
  @IsOptional() @IsString() @MinLength(8) @IsByteLength(8, 72) ADMIN_PASSWORD?: string;
}
export function validate(config: Record<string, unknown>) {
  const values = plainToInstance(EnvironmentVariables, config);
  const errors = validateSync(values);
  if (errors.length) throw new Error(errors.toString());
  return values;
}
