import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsOptional, IsString, IsBoolean, IsUUID } from 'class-validator'
import { Transform } from 'class-transformer'

export class ListPagesDto {
  @ApiPropertyOptional({ example: 'marcos', description: 'Filtra páginas pelo título (case-insensitive)' })
  @IsOptional()
  @IsString()
  search?: string

  @ApiPropertyOptional({ example: 'uuid-da-tag', description: 'Filtra páginas que possuem esta tag' })
  @IsOptional()
  @IsUUID()
  tagId?: string

  @ApiPropertyOptional({ example: false, description: 'Inclui páginas privadas (apenas MASTER)' })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  includePrivate?: boolean

  @ApiPropertyOptional({ example: 'uuid-da-pagina-pai', description: 'Filtra por página pai. Passe null para listar somente páginas raiz.' })
  @IsOptional()
  @IsUUID()
  parentPageId?: string
}
