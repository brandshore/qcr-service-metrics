import { Module } from '@nestjs/common'
import { PrometheusController } from './prometheus.controller'
import { PrometheusService } from './prometheus.service'
import { SharedModule } from '../../shared/shared.module'

@Module({
  imports: [SharedModule],
  controllers: [PrometheusController],
  providers: [PrometheusService],
  exports: [PrometheusService]
})
export class PrometheusModule {}