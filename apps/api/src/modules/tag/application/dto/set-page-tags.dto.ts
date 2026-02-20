import { ApiProperty } from '@nestjs/swagger'
import { IsArray, IsUUID } from 'class-validator'

export class SetPageTagsDto {
  @ApiProperty({
    type: [String],
    example: ['uuid-tag-npc', 'uuid-tag-local'],
    description: 'Lista de IDs de tags a associar. Substitui completamente as tags existentes. Envie [] para remover todas.',
  })
  @IsArray()
  @IsUUID('all', { each: true })
  tagIds!: string[]
}
