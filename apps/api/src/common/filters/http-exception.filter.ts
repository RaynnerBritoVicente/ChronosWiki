import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common'
import { FastifyReply, FastifyRequest } from 'fastify'

export interface ApiErrorResponse {
  statusCode: number
  error: string
  message: string | string[]
  timestamp: string
  path: string
}

/**
 * Captura todas as exceções HTTP e as normaliza no formato:
 * {
 *   statusCode: 404,
 *   error: "Not Found",
 *   message: "Página não encontrada",
 *   timestamp: "2024-01-01T00:00:00.000Z",
 *   path: "/api/v1/campaigns/abc/pages/slug"
 * }
 *
 * Exceções não-HTTP (erros inesperados) retornam 500 sem vazar detalhes internos.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name)

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const reply = ctx.getResponse<FastifyReply>()
    const request = ctx.getRequest<FastifyRequest>()

    let statusCode: number
    let message: string | string[]
    let error: string

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus()
      const res = exception.getResponse()

      // NestJS pode retornar string ou objeto com message/error
      if (typeof res === 'string') {
        message = res
        error = exception.name
      } else if (typeof res === 'object' && res !== null) {
        const body = res as Record<string, unknown>
        message = (body.message as string | string[]) ?? exception.message
        error = (body.error as string) ?? exception.name
      } else {
        message = exception.message
        error = exception.name
      }
    } else {
      // Erro inesperado — loga internamente mas não vaza stack trace
      statusCode = HttpStatus.INTERNAL_SERVER_ERROR
      message = 'Ocorreu um erro interno. Tente novamente mais tarde.'
      error = 'Internal Server Error'

      this.logger.error(
        `Unhandled exception on ${request.method} ${request.url}`,
        exception instanceof Error ? exception.stack : String(exception),
      )
    }

    const body: ApiErrorResponse = {
      statusCode,
      error,
      message,
      timestamp: new Date().toISOString(),
      path: request.url,
    }

    reply.status(statusCode).send(body)
  }
}
