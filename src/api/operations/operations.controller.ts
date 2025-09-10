import { Controller, Post, Body } from '@nestjs/common'
import { ApiTags, ApiOperation } from '@nestjs/swagger'
import { OperationsService } from './operations.service'
import { ReanalyzeDto } from './dto/reanalyze.dto'

@ApiTags('operations')
@Controller()
export class OperationsController {
  constructor(private readonly operationsService: OperationsService) {}

  @Post('reanalyze')
  @ApiOperation({ summary: 'Reanalyze papers' })
  async reanalyze(@Body() body: ReanalyzeDto) {
    return this.operationsService.reanalyze(body.mode)
  }

  @Post('analyze-unanalyzed')
  @ApiOperation({ summary: 'Analyze unanalyzed papers only' })
  async analyzeUnanalyzed() {
    return this.operationsService.analyzeUnanalyzed()
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Trigger new data scraping' })
  async refresh() {
    return this.operationsService.refresh()
  }
}