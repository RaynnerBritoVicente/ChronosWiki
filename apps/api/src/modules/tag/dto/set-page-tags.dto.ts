import { IsArray, IsUUID } from 'class-validator'

export class SetPageTagsDto {
  /**
   * Lista de IDs de tags a associar à página.
   * Substitui completamente as tags existentes (set semântico).
   * Envie [] para remover todas as tags.
   */
  @IsArray()
  @IsUUID('all', { each: true })
  tagIds!: string[]
}
