import { Controller, Get, Post, Delete, Param, Req, UseGuards, BadRequestException, HttpCode, HttpStatus } from '@nestjs/common'
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiParam, ApiConsumes, ApiBody } from '@nestjs/swagger'
import { FastifyRequest } from 'fastify'
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard'
import { CampaignMemberGuard } from '../../../common/guards/campaign-member.guard'
import { CurrentMember, RequestCampaignMember } from '../../../common/decorators/current-member.decorator'
import { MediaService } from '../application/media.service'

@ApiTags('Media')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CampaignMemberGuard)
@Controller('campaigns/:campaignId/media')
@ApiParam({ name: 'campaignId', description: 'UUID da campanha' })
export class MediaController {
  constructor(private mediaService: MediaService) {}

  @Get()
  @ApiOperation({ summary: 'Listar mídias da campanha', description: 'Retorna todas as imagens enviadas para a campanha, em ordem decrescente de upload.' })
  @ApiResponse({ status: 200, description: 'Array de registros de mídia com URL, filename e mimeType.' })
  findAll(@Param('campaignId') campaignId: string) {
    return this.mediaService.findAll(campaignId)
  }

  @Post()
  @ApiOperation({ summary: 'Upload de imagem', description: 'Faz upload de uma imagem via `multipart/form-data` (campo `file`). Formatos aceitos: JPEG, PNG, GIF, WEBP, AVIF. Tamanho máximo: 5 MB. Requer role MASTER.' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary', description: 'Imagem a enviar' } } } })
  @ApiResponse({ status: 201, description: 'Imagem enviada ao Cloudinary. Retorna registro com URL pública.' })
  @ApiResponse({ status: 400, description: 'Tipo de arquivo não suportado ou arquivo maior que 5 MB.' })
  @ApiResponse({ status: 403, description: 'Apenas o MASTER pode fazer upload.' })
  async upload(@Param('campaignId') campaignId: string, @Req() req: FastifyRequest, @CurrentMember() member: RequestCampaignMember) {
    if (!req.isMultipart()) throw new BadRequestException('A requisição deve ser multipart/form-data')
    const data = await req.file()
    if (!data) throw new BadRequestException('Nenhum arquivo enviado. Use o campo "file".')
    const buffer = await data.toBuffer()
    return this.mediaService.upload(campaignId, { buffer, mimetype: data.mimetype, filename: data.filename, size: buffer.length }, member.role)
  }

  @Delete(':mediaId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Deletar mídia', description: 'Remove o registro do banco e deleta a imagem do Cloudinary. Requer role MASTER.' })
  @ApiParam({ name: 'mediaId', description: 'UUID da mídia' })
  @ApiResponse({ status: 200, description: '`{ deleted: true }`' })
  @ApiResponse({ status: 404, description: 'Mídia não encontrada.' })
  remove(@Param('campaignId') campaignId: string, @Param('mediaId') mediaId: string, @CurrentMember() member: RequestCampaignMember) {
    return this.mediaService.remove(campaignId, mediaId, member.role)
  }
}
