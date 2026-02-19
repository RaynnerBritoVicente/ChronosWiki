import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { CampaignMemberGuard } from '../../common/guards/campaign-member.guard'
import { CurrentUser, RequestUser } from '../../common/decorators/current-user.decorator'
import { CurrentMember, RequestCampaignMember } from '../../common/decorators/current-member.decorator'
import { WikiService } from './wiki.service'
import { SearchService } from './search.service'
import { GraphService } from './graph.service'
import { CreatePageDto } from './dto/create-page.dto'
import { UpdatePageDto } from './dto/update-page.dto'
import { ListPagesDto } from './dto/list-pages.dto'
import { SearchQueryDto } from './dto/search-query.dto'

@ApiTags('Wiki')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CampaignMemberGuard)
@Controller('campaigns/:campaignId/pages')
export class WikiController {
  constructor(
    private wikiService: WikiService,
    private searchService: SearchService,
    private graphService: GraphService,
  ) {}

  // ─── GET /campaigns/:campaignId/pages/tree ─────────────────────────────────
  @Get('tree')
  getTree(
    @Param('campaignId') campaignId: string,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.wikiService.getTree(campaignId, member.role)
  }

  // ─── GET /campaigns/:campaignId/pages/search?q=&scope= ────────────────────
  @Get('search')
  search(
    @Param('campaignId') campaignId: string,
    @Query() query: SearchQueryDto,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.searchService.search(campaignId, query, member.role)
  }

  // ─── GET /campaigns/:campaignId/pages/graph ────────────────────────────────
  // Retorna { nodes, edges, meta } para renderizar grafo narrativo
  @Get('graph')
  getGraph(
    @Param('campaignId') campaignId: string,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.graphService.getGraph(campaignId, member.role)
  }

  // ─── GET /campaigns/:campaignId/pages ─────────────────────────────────────
  @Get()
  findAll(
    @Param('campaignId') campaignId: string,
    @Query() query: ListPagesDto,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.wikiService.findAll(campaignId, query, member.role)
  }

  // ─── GET /campaigns/:campaignId/pages/:slug ────────────────────────────────
  @Get(':slug')
  findOne(
    @Param('campaignId') campaignId: string,
    @Param('slug') slug: string,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.wikiService.findBySlug(campaignId, slug, member.role)
  }

  // ─── GET /campaigns/:campaignId/pages/:slug/backlinks ─────────────────────
  @Get(':slug/backlinks')
  getBacklinks(
    @Param('campaignId') campaignId: string,
    @Param('slug') slug: string,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.wikiService.getBacklinks(campaignId, slug, member.role)
  }

  // ─── GET /campaigns/:campaignId/pages/:slug/revisions ─────────────────────
  @Get(':slug/revisions')
  getRevisions(
    @Param('campaignId') campaignId: string,
    @Param('slug') slug: string,
  ) {
    return this.wikiService.getRevisions(campaignId, slug)
  }

  // ─── POST /campaigns/:campaignId/pages ────────────────────────────────────
  @Post()
  create(
    @Param('campaignId') campaignId: string,
    @Body() dto: CreatePageDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.wikiService.create(campaignId, dto, user.id)
  }

  // ─── PATCH /campaigns/:campaignId/pages/:slug ─────────────────────────────
  @Patch(':slug')
  update(
    @Param('campaignId') campaignId: string,
    @Param('slug') slug: string,
    @Body() dto: UpdatePageDto,
    @CurrentUser() user: RequestUser,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.wikiService.update(campaignId, slug, dto, user.id, member.role)
  }

  // ─── DELETE /campaigns/:campaignId/pages/:slug ────────────────────────────
  @Delete(':slug')
  remove(
    @Param('campaignId') campaignId: string,
    @Param('slug') slug: string,
    @CurrentUser() user: RequestUser,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.wikiService.remove(campaignId, slug, user.id, member.role)
  }
}
