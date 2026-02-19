import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common'
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger'
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard'
import { CampaignMemberGuard } from '../../../common/guards/campaign-member.guard'
import { CurrentUser, RequestUser } from '../../../common/decorators/current-user.decorator'
import { CurrentMember, RequestCampaignMember } from '../../../common/decorators/current-member.decorator'
import { WikiService } from '../application/wiki.service'
import { SearchService } from '../application/search.service'
import { GraphService } from '../application/graph.service'
import { CreatePageDto } from '../application/dto/create-page.dto'
import { UpdatePageDto } from '../application/dto/update-page.dto'
import { ListPagesDto } from '../application/dto/list-pages.dto'
import { SearchQueryDto, SearchScope } from '../application/dto/search-query.dto'

@ApiTags('Wiki')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CampaignMemberGuard)
@Controller('campaigns/:campaignId/pages')
@ApiParam({ name: 'campaignId', description: 'UUID da campanha' })
export class WikiController {
  constructor(
    private wikiService: WikiService,
    private searchService: SearchService,
    private graphService: GraphService,
  ) {}

  @Get('tree')
  @ApiOperation({ summary: 'Árvore hierárquica de páginas', description: 'Retorna páginas raiz com seus filhos diretos (1 nível). PLAYERs não recebem páginas privadas.' })
  @ApiResponse({ status: 200, description: 'Array de nós raiz com childPages[].' })
  getTree(@Param('campaignId') campaignId: string, @CurrentMember() member: RequestCampaignMember) {
    return this.wikiService.getTree(campaignId, member.role)
  }

  @Get('search')
  @ApiOperation({ summary: 'Busca global na campanha', description: 'Pesquisa simultaneamente em títulos de página, conteúdo e nomes de tags. Resultados de título têm prioridade.' })
  @ApiQuery({ name: 'q', description: 'Texto a buscar (mín. 2 chars)', example: 'marcos' })
  @ApiQuery({ name: 'scope', enum: SearchScope, required: false, description: 'Escopo da busca' })
  @ApiResponse({ status: 200, description: '`{ pages[], tags[], total }`. pages têm campo `matchType: "title" | "content"`.' })
  search(@Param('campaignId') campaignId: string, @Query() query: SearchQueryDto, @CurrentMember() member: RequestCampaignMember) {
    return this.searchService.search(campaignId, query, member.role)
  }

  @Get('graph')
  @ApiOperation({ summary: 'Dados do grafo narrativo', description: 'Retorna nós (páginas) e arestas (PageLinks) para renderizar o mapa de conexões. Nós têm `group`, `color` e `linkCount` para visualização.' })
  @ApiResponse({ status: 200, description: '`{ nodes[], edges[], meta: { totalNodes, totalEdges, isolatedNodes } }`.' })
  getGraph(@Param('campaignId') campaignId: string, @CurrentMember() member: RequestCampaignMember) {
    return this.graphService.getGraph(campaignId, member.role)
  }

  @Get()
  @ApiOperation({ summary: 'Listar páginas da campanha', description: 'Suporta filtros por `search`, `tagId`, `parentPageId` e `includePrivate`. PLAYERs nunca veem páginas privadas.' })
  @ApiResponse({ status: 200, description: 'Array de páginas sem o campo `content` (use GET /:slug para conteúdo completo).' })
  findAll(@Param('campaignId') campaignId: string, @Query() query: ListPagesDto, @CurrentMember() member: RequestCampaignMember) {
    return this.wikiService.findAll(campaignId, query, member.role)
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Buscar página por slug', description: 'Retorna a página com conteúdo completo, tags, filhos diretos e links de saída (outboundLinks).' })
  @ApiParam({ name: 'slug', example: 'marcos-vieira' })
  @ApiResponse({ status: 200, description: 'Página completa com characterStats, tags, childPages e outboundLinks.' })
  @ApiResponse({ status: 403, description: 'Página privada — acesso restrito ao MASTER.' })
  @ApiResponse({ status: 404, description: 'Página não encontrada.' })
  findOne(@Param('campaignId') campaignId: string, @Param('slug') slug: string, @CurrentMember() member: RequestCampaignMember) {
    return this.wikiService.findBySlug(campaignId, slug, member.role)
  }

  @Get(':slug/backlinks')
  @ApiOperation({ summary: 'Backlinks de uma página', description: 'Lista todas as páginas que possuem `[[links]]` apontando para esta página.' })
  @ApiParam({ name: 'slug', example: 'porto-de-santos' })
  @ApiResponse({ status: 200, description: 'Array de PageLink com fromPage.' })
  getBacklinks(@Param('campaignId') campaignId: string, @Param('slug') slug: string, @CurrentMember() member: RequestCampaignMember) {
    return this.wikiService.getBacklinks(campaignId, slug, member.role)
  }

  @Get(':slug/revisions')
  @ApiOperation({ summary: 'Histórico de revisões', description: 'Lista snapshots do histórico em ordem decrescente (sem conteúdo). Use GET /revisions/:id para obter o conteúdo completo.' })
  @ApiParam({ name: 'slug', example: 'marcos-vieira' })
  @ApiResponse({ status: 200, description: 'Array de revisões com autor.' })
  getRevisions(@Param('campaignId') campaignId: string, @Param('slug') slug: string) {
    return this.wikiService.getRevisions(campaignId, slug)
  }

  @Post()
  @ApiOperation({ summary: 'Criar página', description: 'Cria nova página e sincroniza automaticamente os [[wiki links]] encontrados no conteúdo.' })
  @ApiResponse({ status: 201, description: 'Página criada com tags e metadados.' })
  create(@Param('campaignId') campaignId: string, @Body() dto: CreatePageDto, @CurrentUser() user: RequestUser) {
    return this.wikiService.create(campaignId, dto, user.id)
  }

  @Patch(':slug')
  @ApiOperation({ summary: 'Atualizar página', description: 'Atualiza campos parcialmente. Se `content` for alterado, salva revisão automática e resincroniza PageLinks. MASTER pode editar qualquer página; PLAYER só as próprias.' })
  @ApiParam({ name: 'slug', example: 'marcos-vieira' })
  @ApiResponse({ status: 200, description: 'Página atualizada.' })
  @ApiResponse({ status: 403, description: 'PLAYER tentou editar página de outro autor.' })
  update(@Param('campaignId') campaignId: string, @Param('slug') slug: string, @Body() dto: UpdatePageDto, @CurrentUser() user: RequestUser, @CurrentMember() member: RequestCampaignMember) {
    return this.wikiService.update(campaignId, slug, dto, user.id, member.role)
  }

  @Delete(':slug')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Deletar página', description: 'Remove a página e todos os PageLinks associados (cascade). MASTER pode deletar qualquer página; PLAYER só as próprias.' })
  @ApiParam({ name: 'slug', example: 'marcos-vieira' })
  @ApiResponse({ status: 200, description: '`{ deleted: true }`' })
  remove(@Param('campaignId') campaignId: string, @Param('slug') slug: string, @CurrentUser() user: RequestUser, @CurrentMember() member: RequestCampaignMember) {
    return this.wikiService.remove(campaignId, slug, user.id, member.role)
  }
}
