import { IsOptional, IsString, IsBoolean, IsUUID } from 'class-validator'
import { Transform } from 'class-transformer'

export class ListPagesDto {
  /** Filtrar por texto no título */
  @IsOptional()
  @IsString()
  search?: string

  /** Filtrar por tag id */
  @IsOptional()
  @IsUUID()
  tagId?: string

  /** Incluir páginas privadas (apenas MASTER) */
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  includePrivate?: boolean

  /** Filtrar por página pai */
  @IsOptional()
  @IsUUID()
  parentPageId?: string
}
