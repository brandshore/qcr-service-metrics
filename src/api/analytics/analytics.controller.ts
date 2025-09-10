import { Controller, Get } from '@nestjs/common'
import { ApiTags, ApiOperation } from '@nestjs/swagger'
import { AnalyticsService } from './analytics.service'

@ApiTags('analytics')
@Controller()
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('analytics')
  @ApiOperation({ summary: 'Get analytics data for papers' })
  async getAnalytics() {
    return this.analyticsService.getAnalytics()
  }
}