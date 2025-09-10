import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../shared/prisma.service'

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getAnalytics() {
    const papers = await this.prisma.arxivPaper.findMany({
      where: { analyzed: true },
      orderBy: { published: 'desc' }
    })

    const linkedinPosts = await this.prisma.linkedInPost.findMany({
      where: { analyzed: true },
      orderBy: { published: 'desc' }
    })


    const allPapers = [
      ...papers.map(p => ({
        ...p,
        source: 'arxiv' as const,
        url: `https://arxiv.org/abs/${p.arxiv_id}`
      })),
      ...linkedinPosts.map(p => ({
        ...p,
        source: 'linkedin' as const,
        arxiv_id: null,
        url: p.linkedin_url
      }))
    ].sort((a, b) => {
      const dateA = a.published ? new Date(a.published).getTime() : 0
      const dateB = b.published ? new Date(b.published).getTime() : 0
      return dateB - dateA
    })

    return { papers: allPapers }
  }
}