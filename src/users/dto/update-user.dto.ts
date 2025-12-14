import { IsOptional, MinLength, Matches, IsNotEmpty, Length } from 'class-validator';

export class UpdateUserDto {
  @IsOptional()
  @IsNotEmpty()
  firstName?: string;

  @IsOptional()
  @IsNotEmpty()
  lastName?: string;

  @IsOptional()
  @Length(9, 9, { message: 'phone must be exactly 9 digits' })
  @Matches(/^\d{9}$/, { message: 'phone must contain only digits' })
  phone?: string;

  @IsOptional()
  @Length(8, 8, { message: 'dni must be exactly 8 characters' })
  @Matches(/^\d{8}$/, { message: 'dni must contain only digits' })
  dni?: string;

  @IsOptional()
  @MinLength(6)
  password?: string;
}