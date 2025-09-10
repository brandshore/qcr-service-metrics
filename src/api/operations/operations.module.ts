import { Module } from '@nestjs/common'
import { OperationsController } from './operations.controller'
import { OperationsService } from './operations.service'
import { MetricsModule } from '../metrics/metrics.module'
import { LLMModule } from '../../llm/llm.module'
import { PrismaService } from '../../shared/prisma.service'

@Module({
  imports: [MetricsModule, LLMModule],
  controllers: [OperationsController],
  providers: [OperationsService, PrismaService],
})
export class OperationsModule {}