import { NestFactory } from '@nestjs/core'
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify'
import { ValidationPipe, Logger, INestApplication } from '@nestjs/common'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import { ConfigService } from '@nestjs/config'
import multipart from '@fastify/multipart'
import { AppModule } from './app.module'
import { HttpExceptionFilter } from './common/filters/http-exception.filter'
import { TransformInterceptor } from './common/interceptors/transform.interceptor'

async function bootstrap() {
  const app = (await NestFactory.create(
    AppModule,
    new FastifyAdapter({ 
      logger: true,
      bodyLimit: 5 * 1024 * 1024,
    } as any) as any,
  )) as unknown as NestFastifyApplication & INestApplication

  // ─── Multipart (upload de arquivos) ───────────────────────────────────────
  await (app as any).register(multipart, {
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  })

  const configService = app.get(ConfigService)
  const port    = configService.get<number>('PORT', 3001)
  const nodeEnv = configService.get<string>('NODE_ENV', 'development')

  // ─── Global pipes ──────────────────────────────────────────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  )

  // ─── Global filters e interceptors ────────────────────────────────────────
  app.useGlobalFilters(new HttpExceptionFilter())
  app.useGlobalInterceptors(new TransformInterceptor())

  // ─── CORS via Fastify ─────────────────────────────────────────────────────
  await (app as any).register(await import('@fastify/cors'), {
    origin: configService.get<string>('FRONTEND_URL', 'http://localhost:3000'),
    credentials: true,
  })

  // ─── Global prefix ────────────────────────────────────────────────────────
  app.setGlobalPrefix('api/v1')

  // ─── Swagger ──────────────────────────────────────────────────────────────
  if (nodeEnv !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Chronos Wiki API')
      .setDescription(
        `API REST da plataforma **Chronos Wiki** — sistema de campanha RPG com wiki colaborativa.

## Autenticação

Todas as rotas protegidas requerem um **Bearer JWT** obtido em \`POST /auth/login\` ou \`POST /auth/register\`.

Clique em **Authorize** e insira: \`Bearer <seu_token>\`

## Respostas

Todas as respostas de sucesso seguem o envelope:
\`\`\`json
{ "data": <payload>, "meta": { "timestamp": "...", "path": "..." } }
\`\`\`

Erros seguem o formato:
\`\`\`json
{ "statusCode": 404, "error": "Not Found", "message": "...", "timestamp": "...", "path": "..." }
\`\`\`

## Roles

| Role | Permissões |
|------|-----------|
| **MASTER** | Acesso total à campanha — editar/deletar qualquer página, gerenciar membros e tags |
| **PLAYER** | Leitura de páginas públicas, criar e editar apenas as próprias páginas |
`,
      )
      .setVersion('1.0')
      .setContact('Chronos Wiki', 'https://github.com/chronos-wiki', 'dev@chronos.wiki')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Token JWT obtido em POST /auth/login',
        },
        'JWT',
      )
      .addTag('Auth',            'Registro, login e dados do usuário autenticado')
      .addTag('Campaigns',       'Gerenciamento de campanhas e membros')
      .addTag('Wiki',            'Páginas da wiki com Markdown e [[wiki links]]')
      .addTag('Character Stats', 'Fichas de personagem (FOR/AGI/INT/VIG/PRE) — Ordem Paranormal')
      .addTag('Tags',            'Tags coloridas e associação com páginas')
      .addTag('Revisions',       'Histórico de edições e rollback')
      .addTag('Media',           'Upload de imagens via Cloudinary')
      .build()

    const document = SwaggerModule.createDocument(app, swaggerConfig)

    SwaggerModule.setup('docs', app, document, {
      swaggerOptions: {
        persistAuthorization: true,          // mantém o token entre recarregamentos
        tagsSorter: 'alpha',
        operationsSorter: 'alpha',
        docExpansion: 'none',                // colapsa tudo por padrão
        filter: true,                        // habilita filtro por endpoint
        tryItOutEnabled: true,               // habilita "Try it out" por padrão
      },
      customSiteTitle: 'Chronos Wiki — API Docs',
      customfavIcon: 'https://nestjs.com/img/logo-small.svg',
    })

    // JSON bruto para importar no Insomnia / Postman
    app.use('/docs-json', (_req: unknown, res: { json: (d: unknown) => void }) => res.json(document))

    Logger.log(`📖 Swagger  → http://localhost:${port}/docs`, 'Bootstrap')
    Logger.log(`📄 JSON     → http://localhost:${port}/docs-json`, 'Bootstrap')
  }

  await app.listen(port, '0.0.0.0')
  Logger.log(`🚀 API      → http://localhost:${port}/api/v1`, 'Bootstrap')
}

bootstrap()
