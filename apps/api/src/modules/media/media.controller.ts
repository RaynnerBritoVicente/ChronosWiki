import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Req,
  UseGuards,
  BadRequestException,
} from '@nestjs/common'
import { ApiBearerAuth, ApiTags, ApiConsumes, ApiBody } from '@nestjs/swagger'
import { FastifyRequest } from 'fastify'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { CampaignMemberGuard } from '../../common/guards/campaign-member.guard'
import { CurrentMember, RequestCampaignMember } from '../../common/decorators/current-member.decorator'
import { MediaService } from './media.service'

@ApiTags('Media')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CampaignMemberGuard)
@Controller('campaigns/:campaignId/media')
export class MediaController {
  constructor(private mediaService: MediaService) {}

  // ─── GET /campaigns/:campaignId/media ─────────────────────────────────────
  @Get()
  findAll(@Param('campaignId') campaignId: string) {
    return this.mediaService.findAll(campaignId)
  }

  // ─── POST /campaigns/:campaignId/media ────────────────────────────────────
  // Recebe multipart/form-data com campo "file"
  @Post()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  async upload(
    @Param('campaignId') campaignId: string,
    @Req() req: FastifyRequest,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    // @fastify/multipart processa o request
    if (!req.isMultipart()) {
      throw new BadRequestException('A requisição deve ser multipart/form-data')
    }

    const data = await req.file()
    if (!data) throw new BadRequestException('Nenhum arquivo enviado. Use o campo "file".')

    const buffer = await data.toBuffer()

    return this.mediaService.upload(
      campaignId,
      {
        buffer,
        mimetype: data.mimetype,
        filename: data.filename,
        size: buffer.length,
      },
      member.role,
    )
  }

  // ─── DELETE /campaigns/:campaignId/media/:mediaId ─────────────────────────
  @Delete(':mediaId')
  remove(
    @Param('campaignId') campaignId: string,
    @Param('mediaId') mediaId: string,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.mediaService.remove(campaignId, mediaId, member.role)
  }
}
