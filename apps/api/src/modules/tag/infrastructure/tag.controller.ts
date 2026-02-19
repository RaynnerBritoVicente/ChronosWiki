import { Controller, Get, Post, Patch, Delete, Put, Body, Param, UseGuards, HttpCode, HttpStatus } from '@nestjs/common'
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger'
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard'
import { CampaignMemberGuard } from '../../../common/guards/campaign-member.guard'
import { CurrentMember, RequestCampaignMember } from '../../../common/decorators/current-member.decorator'
import { CampaignRole } from '@prisma/client'
import { TagService } from '../application/tag.service'
import { CreateTagDto } from '../application/dto/create-tag.dto'
import { UpdateTagDto } from '../application/dto/update-tag.dto'
import { SetPageTagsDto } from '../application/dto/set-page-tags.dto'

@ApiTags('Tags')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CampaignMemberGuard)
@Controller('campaigns/:campaignId')
@ApiParam({ name: 'campaignId', description: 'UUID da campanha' })
export class TagController {
  constructor(private tagService: TagService) {}

  @Get('tags')
  @ApiOperation({ summary: 'Listar tags da campanha', description: 'Retorna todas as tags com contagem de páginas associadas.' })
  @ApiResponse({ status: 200, description: 'Array de tags ordenadas por nome.' })
  findAll(@Param('campaignId') campaignId: string) {
    return this.tagService.findAll(campaignId)
  }

  @Get('tags/:tagId')
  @ApiOperation({ summary: 'Buscar tag por ID' })
  @ApiParam({ name: 'tagId', description: 'UUID da tag' })
  @ApiResponse({ status: 200, description: 'Tag encontrada.' })
  @ApiResponse({ status: 404, description: 'Tag não encontrada.' })
  findOne(@Param('campaignId') campaignId: string, @Param('tagId') tagId: string) {
    return this.tagService.findOne(campaignId, tagId)
  }

  @Post('tags')
  @ApiOperation({ summary: 'Criar tag', description: 'Cria nova tag na campanha. Requer role MASTER.' })
  @ApiResponse({ status: 201, description: 'Tag criada.' })
  @ApiResponse({ status: 409, description: 'Tag com este nome já existe na campanha.' })
  create(@Param('campaignId') campaignId: string, @Body() dto: CreateTagDto, @CurrentMember() member: RequestCampaignMember) {
    return this.tagService.create(campaignId, dto, member.role)
  }

  @Patch('tags/:tagId')
  @ApiOperation({ summary: 'Atualizar tag', description: 'Atualiza name e/ou color. Requer role MASTER.' })
  @ApiParam({ name: 'tagId', description: 'UUID da tag' })
  @ApiResponse({ status: 200, description: 'Tag atualizada.' })
  update(@Param('campaignId') campaignId: string, @Param('tagId') tagId: string, @Body() dto: UpdateTagDto, @CurrentMember() member: RequestCampaignMember) {
    return this.tagService.update(campaignId, tagId, dto, member.role)
  }

  @Delete('tags/:tagId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Deletar tag', description: 'Remove a tag e todas as associações com páginas. Requer role MASTER.' })
  @ApiParam({ name: 'tagId', description: 'UUID da tag' })
  @ApiResponse({ status: 200, description: '`{ deleted: true }`' })
  remove(@Param('campaignId') campaignId: string, @Param('tagId') tagId: string, @CurrentMember() member: RequestCampaignMember) {
    return this.tagService.remove(campaignId, tagId, member.role)
  }

  @Get('tags/:tagId/pages')
  @ApiOperation({ summary: 'Páginas de uma tag', description: 'Lista páginas associadas a esta tag. PLAYERs não veem páginas privadas.' })
  @ApiParam({ name: 'tagId', description: 'UUID da tag' })
  @ApiResponse({ status: 200, description: 'Array de páginas com metadados básicos.' })
  getPages(@Param('campaignId') campaignId: string, @Param('tagId') tagId: string, @CurrentMember() member: RequestCampaignMember) {
    return this.tagService.getPages(campaignId, tagId, member.role === CampaignRole.MASTER)
  }

  @Put('pages/:pageSlug/tags')
  @ApiOperation({ summary: 'Definir tags de uma página', description: 'Substitui completamente as tags da página (set semântico). Envie `tagIds: []` para remover todas. Requer role MASTER.' })
  @ApiParam({ name: 'pageSlug', description: 'Slug da página', example: 'marcos-vieira' })
  @ApiResponse({ status: 200, description: 'Página com as tags atualizadas.' })
  @ApiResponse({ status: 400, description: 'Uma ou mais tags não pertencem a esta campanha.' })
  setPageTags(@Param('campaignId') campaignId: string, @Param('pageSlug') pageSlug: string, @Body() dto: SetPageTagsDto, @CurrentMember() member: RequestCampaignMember) {
    return this.tagService.setPageTags(campaignId, pageSlug, dto, member.role)
  }
}
