import { Controller, Get, HttpStatus, Res } from '@nestjs/common'
import { ApiTags, ApiOperation } from '@nestjs/swagger'
import { Response } from 'express'
import { HealthService } from './health.service'

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get('liveness')
  @ApiOperation({ summary: 'Liveness probe endpoint' })
  getLiveness() {
    return this.healthService.getLiveness()
  }

  @Get('readiness')
  @ApiOperation({ summary: 'Readiness probe endpoint' })
  async getReadiness(@Res() res: Response) {
    const result = await this.healthService.getReadiness()
    
    const statusCode = result.status === 'ready' ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE
    
    res.status(statusCode).json(result)
  }
}