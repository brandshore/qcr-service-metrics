import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../shared/prisma.service'

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  getLiveness() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString()
    }
  }

  async getReadiness() {
    const checks = {
      database: 'healthy'
    }
    let overallStatus = 'ready'

    try {
      await this.prisma.$queryRaw`SELECT 1`
      checks.database = 'healthy'
    } catch (error) {
      checks.database = 'unhealthy'
      overallStatus = 'degraded'
    }

    return {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      checks
    }
  }
}