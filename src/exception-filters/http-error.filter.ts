import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common'
import { Response } from 'express'

@Catch(HttpException)
export class HttpErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger('HttpErrorFilter')

  catch(exception: HttpException, host: ArgumentsHost): void {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<Response>()
    const request = ctx.getRequest()
    const statusCode = exception.getStatus()

    const errorResponse = exception.getResponse()
    let message = exception.message
    let errors = null

    if (typeof errorResponse === 'object' && errorResponse !== null) {
      const errorObj = errorResponse as { message?: string, error?: string, errors?: unknown }
      message = errorObj.message || message
      errors = errorObj.errors || null
    }

    const prodErrorResponse = {
      statusCode,
      message,
      ...(errors && { errors }),
      timestamp: new Date().toISOString(),
      path: request.url
    }

    const devErrorResponse = {
      ...prodErrorResponse,
      method: request.method,
      errorName: exception.name
    }

    const errorLog = process.env.NODE_ENV === 'production' ? prodErrorResponse : devErrorResponse

    if (statusCode >= 500) {
      this.logger.error(`${request.method} ${request.url}`, JSON.stringify(errorLog))
    } else {
      this.logger.warn(`${request.method} ${request.url}`, JSON.stringify(errorLog))
    }

    response.status(statusCode).json(prodErrorResponse)
  }
}