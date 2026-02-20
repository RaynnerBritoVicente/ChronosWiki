import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsString, MinLength, MaxLength, IsOptional, Matches } from 'class-validator'

export class CreateCampaignDto {
  @ApiProperty({ example: 'Ordem Paranormal — Prime', minLength: 3, maxLength: 80 })
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  name!: string

  @ApiPropertyOptional({ example: 'A campanha principal. O Outro Lado aguarda.', maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string

  @ApiPropertyOptional({ example: 'https://res.cloudinary.com/chronos/image/...', description: 'URL da imagem de capa' })
  @IsOptional()
  @IsString()
  coverUrl?: string

  @ApiPropertyOptional({
    example: 'ordem-paranormal-prime',
    description: 'Slug personalizado. Se omitido, é gerado a partir do name. Apenas letras minúsculas, números e hífens.',
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9-]+$/, { message: 'Slug deve conter apenas letras minúsculas, números e hífens' })
  @MaxLength(100)
  slug?: string
}
