import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsOptional } from 'class-validator';

export class CreateTipDto {
  @ApiProperty({ example: 'Ahorra agua en casa' })
  @IsNotEmpty()
  @IsString()
  title: string;

  @ApiProperty({ example: 'agua' })
  @IsNotEmpty()
  @IsString()
  category: string;

  @ApiProperty({ example: 'Cierra la llave mientras te cepillas los dientes.' })
  @IsNotEmpty()
  @IsString()
  content: string;

  @ApiProperty({ example: 'https://ejemplo.com/imagen.jpg', required: false })
  @IsOptional()
  @IsString()
  imageUrl?: string;
}