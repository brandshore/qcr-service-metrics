import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus, Logger } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { Response } from 'express'

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaClientExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('PrismaClientExceptionFilter')

  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost): void {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<Response>()
    const request = ctx.getRequest()

    let status = HttpStatus.INTERNAL_SERVER_ERROR
    let message = 'Database error occurred'

    switch (exception.code) {
      case 'P2000':
        status = HttpStatus.BAD_REQUEST
        message = 'The provided value for the column is too long'
        break
      case 'P2002':
        status = HttpStatus.CONFLICT
        message = 'Unique constraint violation'
        break
      case 'P2003':
        status = HttpStatus.BAD_REQUEST
        message = 'Foreign key constraint violation'
        break
      case 'P2025':
        status = HttpStatus.NOT_FOUND
        message = 'Record not found'
        break
      default:
        this.logger.error(`Database error: ${exception.code}`, exception.message)
    }

    const errorResponse = {
      statusCode: status,
      message,
      error: process.env.NODE_ENV !== 'production' ? exception.code : undefined,
      timestamp: new Date().toISOString(),
      path: request.url
    }

    response.status(status).json(errorResponse)
  }
}