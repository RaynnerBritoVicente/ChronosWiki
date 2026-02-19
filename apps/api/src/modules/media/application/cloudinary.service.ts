import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary'
import { Readable } from 'stream'

export interface CloudinaryUploadResult {
  url: string
  publicId: string
  width: number
  height: number
  format: string
  bytes: number
}

@Injectable()
export class CloudinaryService {
  private readonly logger = new Logger(CloudinaryService.name)

  constructor(private config: ConfigService) {
    cloudinary.config({
      cloud_name: this.config.getOrThrow('CLOUDINARY_CLOUD_NAME'),
      api_key:    this.config.getOrThrow('CLOUDINARY_API_KEY'),
      api_secret: this.config.getOrThrow('CLOUDINARY_API_SECRET'),
      secure: true,
    })
  }

  /**
   * Faz upload de um buffer ou stream para o Cloudinary.
   * Organiza arquivos em pastas por campanha: chronos/{campaignId}/
   */
  async upload(
    file: Buffer | Readable,
    options: { campaignId: string; filename: string },
  ): Promise<CloudinaryUploadResult> {
    return new Promise((resolve, reject) => {
      const folder = `chronos/${options.campaignId}`

      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          public_id: this.sanitizeFilename(options.filename),
          resource_type: 'image',
          allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif'],
          transformation: [
            { quality: 'auto', fetch_format: 'auto' }, // otimização automática
          ],
        },
        (error, result: UploadApiResponse | undefined) => {
          if (error || !result) {
            this.logger.error('Cloudinary upload failed', error)
            reject(new InternalServerErrorException('Falha ao fazer upload da imagem'))
            return
          }

          resolve({
            url:      result.secure_url,
            publicId: result.public_id,
            width:    result.width,
            height:   result.height,
            format:   result.format,
            bytes:    result.bytes,
          })
        },
      )

      if (Buffer.isBuffer(file)) {
        const readable = new Readable()
        readable.push(file)
        readable.push(null)
        readable.pipe(uploadStream)
      } else {
        file.pipe(uploadStream)
      }
    })
  }

  /**
   * Remove uma imagem do Cloudinary pelo publicId.
   */
  async delete(publicId: string): Promise<void> {
    try {
      await cloudinary.uploader.destroy(publicId)
    } catch (error) {
      // Loga mas não falha — o registro local pode ser limpo mesmo assim
      this.logger.warn(`Cloudinary delete failed for publicId: ${publicId}`, error)
    }
  }

  private sanitizeFilename(filename: string): string {
    return filename
      .replace(/\.[^/.]+$/, '')   // remove extensão
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 80)
  }
}
