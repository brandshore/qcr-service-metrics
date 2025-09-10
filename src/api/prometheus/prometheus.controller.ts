import { Controller, Get, Header, Inject } from '@nestjs/common'
import { ApiTags, ApiOperation, ApiExcludeEndpoint } from '@nestjs/swagger'
import { PrometheusService } from './prometheus.service'

@ApiTags('metrics')
@Controller()
export class PrometheusController {
  private prometheusService: PrometheusService

  constructor(@Inject(PrometheusService) prometheusService: PrometheusService) {
    this.prometheusService = prometheusService
  }

  @Get('metrics')
  @ApiExcludeEndpoint()
  @Header('Content-Type', 'text/plain')
  async getMetrics(): Promise<string> {
    return this.prometheusService.getMetrics()
  }

  @Get('metrics/json')
  @ApiOperation({ summary: 'Get metrics in JSON format' })
  async getMetricsJson() {
    return this.prometheusService.getMetricsJson()
  }
}