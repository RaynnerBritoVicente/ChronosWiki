import { Module } from '@nestjs/common'
import { RevisionController } from './infrastructure/revision.controller'
import { RevisionService } from './application/revision.service'
import { WikiModule } from '../wiki/wiki.module'

@Module({
  imports: [WikiModule], // acessa PageLinkService para resincronizar links no rollback
  controllers: [RevisionController],
  providers: [RevisionService],
  exports: [RevisionService],
})
export class RevisionModule {}
