import { Module } from '@nestjs/common'
import { TagController } from './infrastructure/tag.controller'
import { TagService } from './application/tag.service'

@Module({
  controllers: [TagController],
  providers: [TagService],
  exports: [TagService],
})
export class TagModule {}
