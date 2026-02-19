import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common'
import { CampaignRole } from '@prisma/client'
import { PrismaService } from '../../../common/database.module'
import { CloudinaryService } from '../application/cloudinary.service'

// 5 MB em bytes
const MAX_FILE_SIZE = 5 * 1024 * 1024

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/avif',
]

export interface UploadFileInput {
  buffer: Buffer
  mimetype: string
  filename: string
  size: number
}

@Injectable()
export class MediaService {
  constructor(
    private prisma: PrismaService,
    private cloudinary: CloudinaryService,
  ) {}

  // ─── Listar mídias da campanha ─────────────────────────────────────────────
  async findAll(campaignId: string) {
    return this.prisma.media.findMany({
      where: { campaignId },
      orderBy: { createdAt: 'desc' },
    })
  }

  // ─── Upload de imagem ──────────────────────────────────────────────────────
  async upload(campaignId: string, file: UploadFileInput, memberRole: CampaignRole) {
    this.assertMaster(memberRole)
    this.validateFile(file)

    const result = await this.cloudinary.upload(file.buffer, {
      campaignId,
      filename: file.filename,
    })

    return this.prisma.media.create({
      data: {
        campaignId,
        url:      result.url,
        publicId: result.publicId,
        filename: file.filename,
        mimeType: file.mimetype,
        sizeBytes: file.size,
      },
    })
  }

  // ─── Deletar mídia ─────────────────────────────────────────────────────────
  async remove(campaignId: string, mediaId: string, memberRole: CampaignRole) {
    this.assertMaster(memberRole)

    const media = await this.prisma.media.findUnique({ where: { id: mediaId } })

    if (!media || media.campaignId !== campaignId) {
      throw new NotFoundException('Mídia não encontrada')
    }

    // Remove do Cloudinary (falha silenciosa — veja CloudinaryService)
    if (media.publicId) {
      await this.cloudinary.delete(media.publicId)
    }

    await this.prisma.media.delete({ where: { id: mediaId } })
    return { deleted: true }
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  private validateFile(file: UploadFileInput) {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException(
        `Tipo de arquivo não suportado: ${file.mimetype}. Use: JPEG, PNG, GIF, WEBP ou AVIF.`,
      )
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException(
        `Arquivo muito grande (${(file.size / 1024 / 1024).toFixed(1)} MB). Máximo: 5 MB.`,
      )
    }
  }

  private assertMaster(role: CampaignRole) {
    if (role !== CampaignRole.MASTER) {
      throw new ForbiddenException('Upload de mídia é restrito ao Mestre')
    }
  }
}
