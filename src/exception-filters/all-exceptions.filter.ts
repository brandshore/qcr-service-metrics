import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus, Logger } from '@nestjs/common'
import { Response } from 'express'

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('AllExceptionsFilter')

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<Response>()
    const request = ctx.getRequest()

    const status = HttpStatus.INTERNAL_SERVER_ERROR
    let message = 'Internal server error'

    if (exception instanceof Error) {
      message = exception.message
      this.logger.error(`Unhandled error: ${exception.message}`, exception.stack)
    } else {
      this.logger.error('Unknown error occurred', exception)
    }

    const errorResponse = {
      statusCode: status,
      message: process.env.NODE_ENV === 'production' ? 'Internal server error' : message,
      timestamp: new Date().toISOString(),
      path: request.url
    }

    response.status(status).json(errorResponse)
  }
}