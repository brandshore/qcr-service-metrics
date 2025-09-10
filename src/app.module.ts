import { Module, OnModuleInit } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { SharedModule } from './shared/shared.module'
import { MetricsModule } from './api/metrics/metrics.module'
import { OperationsModule } from './api/operations/operations.module'
import { AnalyticsModule } from './api/analytics/analytics.module'
import { PapersModule } from './api/papers/papers.module'
import { HealthModule } from './api/health/health.module'
import { PrometheusModule } from './api/prometheus/prometheus.module'
import { scheduleScrapers } from './scrapers/run'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    SharedModule,
    MetricsModule,
    OperationsModule,
    AnalyticsModule,
    PapersModule,
    HealthModule,
    PrometheusModule,
  ],
})
export class AppModule implements OnModuleInit {
  async onModuleInit() {
    await scheduleScrapers()
  }
}