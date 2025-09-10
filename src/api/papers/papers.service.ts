import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../shared/prisma.service'

@Injectable()
export class PapersService {
  constructor(private prisma: PrismaService) {}

  async getPapers(framework?: string, limit: number = 20) {
    const papers = await this.prisma.arxivPaper.findMany({
      where: framework ? {
        frameworks: { has: framework }
      } : undefined,
      orderBy: { published: 'desc' },
      take: limit
    })

    const linkedinPosts = await this.prisma.linkedInPost.findMany({
      where: framework ? {
        frameworks: { has: framework }
      } : undefined,
      orderBy: { published: 'desc' },
      take: limit
    })


    const allPapers = [
      ...papers.map(p => ({
        ...p,
        source: 'arxiv' as const,
        url: `https://arxiv.org/abs/${p.arxiv_id}`,
        engagement: 0
      })),
      ...linkedinPosts.map(p => ({
        ...p,
        source: 'linkedin' as const,
        arxiv_id: null,
        categories: [],
        url: p.linkedin_url,
        engagement: 0
      }))
    ].sort((a, b) => {
      const dateA = a.published ? new Date(a.published).getTime() : 0
      const dateB = b.published ? new Date(b.published).getTime() : 0
      return dateB - dateA
    })
     .slice(0, limit)

    return allPapers
  }
}