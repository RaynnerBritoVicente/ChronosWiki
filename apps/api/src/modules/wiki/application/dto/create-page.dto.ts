import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsString, MinLength, MaxLength, IsOptional, IsBoolean, IsUUID, Matches } from 'class-validator'

export class CreatePageDto {
  @ApiProperty({ example: 'Marcos Vieira', minLength: 1, maxLength: 200, description: 'Título da página' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string

  @ApiProperty({ example: '# Marcos Vieira\nJornalista investigativo. [[Porto de Santos]]', description: 'Conteúdo em Markdown. Use [[Nome da Página]] para criar links internos.' })
  @IsString()
  content!: string

  @ApiPropertyOptional({ example: 'Jornalista investigativo do jornal O Clarim.', maxLength: 500, description: 'Resumo exibido nas listagens. Gerado automaticamente se omitido.' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  excerpt?: string

  @ApiPropertyOptional({ example: 'https://res.cloudinary.com/chronos/...', description: 'URL da imagem de capa' })
  @IsOptional()
  @IsString()
  coverUrl?: string

  @ApiPropertyOptional({ example: false, default: false, description: 'Páginas privadas só são visíveis ao Mestre' })
  @IsOptional()
  @IsBoolean()
  isPrivate?: boolean

  @ApiPropertyOptional({ example: 'uuid-da-pagina-pai', description: 'ID da página pai para hierarquia' })
  @IsOptional()
  @IsUUID()
  parentPageId?: string

  @ApiPropertyOptional({
    example: 'marcos-vieira',
    description: 'Slug personalizado. Se omitido, é gerado a partir do title. Apenas letras minúsculas, números e hífens.',
    maxLength: 200,
  })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9-]+$/, { message: 'Slug deve conter apenas letras minúsculas, números e hífens' })
  @MaxLength(200)
  slug?: string
}
