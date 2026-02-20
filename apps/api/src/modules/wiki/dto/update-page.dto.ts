import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsString, MinLength, MaxLength, IsOptional, IsBoolean, IsUUID, Matches } from 'class-validator'

export class UpdatePageDto {
  @ApiPropertyOptional({ example: 'Marcos Vieira', minLength: 1, maxLength: 200, description: 'Título da página' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title?: string

  @ApiPropertyOptional({ example: '# Marcos Vieira\nJornalista investigativo. [[Porto de Santos]]', description: 'Conteúdo em Markdown. Use [[Nome da Página]] para criar links internos.' })
  @IsOptional()
  @IsString()
  content?: string

  @ApiPropertyOptional({ example: 'Jornalista investigativo do jornal O Clarim.', maxLength: 500, description: 'Resumo exibido nas listagens. Gerado automaticamente se omitido.' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  excerpt?: string

  @ApiPropertyOptional({ example: 'https://res.cloudinary.com/chronos/image/...', description: 'URL da imagem de capa' })
  @IsOptional()
  @IsString()
  coverUrl?: string

  @ApiPropertyOptional({ example: false, description: 'Se verdadeiro, apenas o autor e MASTER conseguem ler' })
  @IsOptional()
  @IsBoolean()
  isPrivate?: boolean

  @ApiPropertyOptional({ example: 'uuid-page-parent', description: 'ID da página-mãe (para criar hierarquias)' })
  @IsOptional()
  @IsUUID()
  parentPageId?: string | null

  @ApiPropertyOptional({ example: 'marcos-vieira', description: 'Slug customizado (gerado automaticamente se omitido)' })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9-]+$/, { message: 'Slug deve conter apenas letras minúsculas, números e hífens' })
  slug?: string
}
