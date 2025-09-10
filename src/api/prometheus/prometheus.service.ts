import { Injectable } from '@nestjs/common'
import { register, collectDefaultMetrics, Gauge } from 'prom-client'
import { PrismaService } from '../../shared/prisma.service'

@Injectable()
export class PrometheusService {
  private qcrPapersTotal: Gauge<string>
  private qcrPapersAnalyzed: Gauge<string>
  private qcrLinkedInPostsTotal: Gauge<string>
  private qcrLinkedInPostsAnalyzed: Gauge<string>

  constructor(private readonly prisma: PrismaService) {
    register.clear()
    collectDefaultMetrics({ register })

    this.qcrPapersTotal = new Gauge({
      name: 'qcr_papers_total',
      help: 'Total number of ArXiv papers in the database',
      registers: [register]
    })

    this.qcrPapersAnalyzed = new Gauge({
      name: 'qcr_papers_analyzed',
      help: 'Number of analyzed ArXiv papers',
      registers: [register]
    })

    this.qcrLinkedInPostsTotal = new Gauge({
      name: 'qcr_linkedin_posts_total',
      help: 'Total number of LinkedIn posts in the database',
      registers: [register]
    })

    this.qcrLinkedInPostsAnalyzed = new Gauge({
      name: 'qcr_linkedin_posts_analyzed',
      help: 'Number of analyzed LinkedIn posts',
      registers: [register]
    })
  }

  async updateMetrics() {
    try {
      const totalPapers = await this.prisma.arxivPaper.count()
      const analyzedPapers = await this.prisma.arxivPaper.count({ where: { analyzed: true } })
      const totalLinkedIn = await this.prisma.linkedInPost.count()
      const analyzedLinkedIn = await this.prisma.linkedInPost.count({ where: { analyzed: true } })

      this.qcrPapersTotal.set(totalPapers)
      this.qcrPapersAnalyzed.set(analyzedPapers)
      this.qcrLinkedInPostsTotal.set(totalLinkedIn)
      this.qcrLinkedInPostsAnalyzed.set(analyzedLinkedIn)
    } catch (error) {
    }
  }

  async getMetrics(): Promise<string> {
    await this.updateMetrics()
    return register.metrics()
  }

  async getMetricsJson() {
    await this.updateMetrics()
    
    const totalPapers = await this.prisma.arxivPaper.count()
    const analyzedPapers = await this.prisma.arxivPaper.count({ where: { analyzed: true } })
    const totalLinkedIn = await this.prisma.linkedInPost.count()
    const analyzedLinkedIn = await this.prisma.linkedInPost.count({ where: { analyzed: true } })

    return {
      qcr_papers_total: totalPapers,
      qcr_papers_analyzed: analyzedPapers,
      qcr_linkedin_posts_total: totalLinkedIn,
      qcr_linkedin_posts_analyzed: analyzedLinkedIn,
      timestamp: new Date().toISOString()
    }
  }
}