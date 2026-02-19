import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { APP_GUARD } from '@nestjs/core'
import { IdentityModule } from './modules/identity/identity.module'
import { CampaignModule } from './modules/campaign/campaign.module'
import { WikiModule } from './modules/wiki/wiki.module'
import { TagModule } from './modules/tag/tag.module'
import { RevisionModule } from './modules/revision/revision.module'
import { MediaModule } from './modules/media/media.module'
import { DatabaseModule } from './common/database.module'
import { JwtAuthGuard } from './common/guards/jwt-auth.guard'

@Module({
  imports: [
    // ─── Config ──────────────────────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),

    // ─── Infra ────────────────────────────────────────────────────────────────
    DatabaseModule,

    // ─── Domain modules ───────────────────────────────────────────────────────
    IdentityModule,
    CampaignModule,
    WikiModule,
    TagModule,
    RevisionModule,
    MediaModule,
  ],
  providers: [
    // JwtAuthGuard aplicado globalmente — use @Public() para rotas abertas
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AppModule {}
