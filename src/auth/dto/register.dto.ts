import { IsEnum, IsString, IsNotEmpty, MinLength, Length, Matches } from 'class-validator';
import { Role } from '../../common/enums/role.enum';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @Length(8, 8, { message: 'dni must be exactly 8 digits' })
  @Matches(/^\d{8}$/, { message: 'dni must contain only digits' })
  dni: string;

  @IsString()
  @IsNotEmpty()
  firstName: string;

  @IsString()
  @IsNotEmpty()
  lastName: string;

  @IsString()
  @Length(9, 9, { message: 'phone must be exactly 9 digits' })
  @Matches(/^\d{9}$/, { message: 'phone must contain only digits' })
  phone: string;

  @IsEnum(Role)
  role: Role;
}