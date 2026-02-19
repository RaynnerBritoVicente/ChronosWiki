import { Module } from '@nestjs/common'
import { WikiController } from './infrastructure/wiki.controller'
import { WikiService } from './application/wiki.service'
import { PageLinkService } from './application/page-link.service'
import { SearchService } from './application/search.service'
import { GraphService } from './application/graph.service'
import { CharacterStatsController } from './infrastructure/character-stats.controller'
import { CharacterStatsService } from './application/character-stats.service'

@Module({
  controllers: [WikiController, CharacterStatsController],
  providers: [WikiService, PageLinkService, SearchService, GraphService, CharacterStatsService],
  exports: [WikiService, PageLinkService, SearchService, GraphService, CharacterStatsService],
})
export class WikiModule {}
