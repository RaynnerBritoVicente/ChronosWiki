import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common'
import { Observable } from 'rxjs'
import { map } from 'rxjs/operators'
import { FastifyRequest } from 'fastify'

export interface ApiResponse<T> {
  data: T
  meta: {
    timestamp: string
    path: string
  }
}

/**
 * Envolve todas as respostas de sucesso no formato:
 * {
 *   data: <payload>,
 *   meta: { timestamp, path }
 * }
 *
 * Isso mantém consistência com o formato de erro do HttpExceptionFilter,
 * e facilita evolução futura (paginação, cursors, etc).
 */
@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiResponse<T>> | Promise<Observable<ApiResponse<T>>> {
    const request = context.switchToHttp().getRequest<FastifyRequest>()

    return next.handle().pipe(
      map((data) => ({
        data,
        meta: {
          timestamp: new Date().toISOString(),
          path: request.url,
        },
      })),
    )
  }
}
