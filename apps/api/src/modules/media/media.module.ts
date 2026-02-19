import { Module } from '@nestjs/common'
import { MediaController } from './infrastructure/media.controller'
import { MediaService } from './application/media.service'
import { CloudinaryService } from './application/cloudinary.service'

@Module({
  controllers: [MediaController],
  providers: [MediaService, CloudinaryService],
  exports: [MediaService, CloudinaryService],
})
export class MediaModule {}
