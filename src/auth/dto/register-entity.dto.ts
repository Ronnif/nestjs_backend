import { IsString, IsNotEmpty, MinLength, Length, Matches, IsOptional, IsEmail } from 'class-validator';

export class RegisterEntityDto {
  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @IsNotEmpty()
  firstName: string;

  @IsString()
  @IsNotEmpty()
  lastName: string;

  @IsString()
  @Length(8, 8, { message: 'dni must be exactly 8 digits' })
  @Matches(/^\d{8}$/, { message: 'dni must contain only digits' })
  dni: string;

  @IsString()
  @Length(9, 9, { message: 'phone must be exactly 9 digits' })
  @Matches(/^\d{9}$/, { message: 'phone must contain only digits' })
  phone: string;

  @IsString()
  @IsNotEmpty()
  entityName: string;

  @IsEmail()
  @IsOptional()
  email?: string;
}