import { Controller, Get, Query } from '@nestjs/common'
import { ApiTags, ApiOperation } from '@nestjs/swagger'
import { PapersService } from './papers.service'
import { GetPapersDto } from './dto/get-papers.dto'

@ApiTags('papers')
@Controller()
export class PapersController {
  constructor(private readonly papersService: PapersService) {}

  @Get('papers')
  @ApiOperation({ summary: 'Get papers data' })
  async getPapers(@Query() query: GetPapersDto) {
    const limit = query.limit ? parseInt(query.limit) : undefined
    return this.papersService.getPapers(query.framework, limit)
  }
}