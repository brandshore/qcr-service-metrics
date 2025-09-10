import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../shared/prisma.service'
import { MetricsResponse } from '../../types/index'

@Injectable()
export class MetricsService {
  private cachedMetrics: MetricsResponse | null = null
  private cacheTime = 0
  private readonly CACHE_DURATION = 5 * 60 * 1000

  constructor(private readonly prisma: PrismaService) {}

  async getMetrics() {

    if (this.cachedMetrics && (Date.now() - this.cacheTime) < this.CACHE_DURATION) {
      return this.cachedMetrics
    }


    const totalPapers = await this.prisma.arxivPaper.count()
    const analyzedCount = await this.prisma.arxivPaper.count({ where: { analyzed: true } })
    

    const frameworkPapers = await this.prisma.arxivPaper.findMany({
      where: { analyzed: true },
      select: { frameworks: true }
    })
    
    const frameworkCounts: Record<string, number> = {}
    frameworkPapers.forEach(paper => {
      paper.frameworks.forEach((framework: string) => {
        frameworkCounts[framework] = (frameworkCounts[framework] || 0) + 1
      })
    })
    

    const applicationPapers = await this.prisma.arxivPaper.findMany({
      where: { analyzed: true },
      select: { research_applications: true }
    })
    
    const applicationCounts: Record<string, number> = {}
    applicationPapers.forEach(paper => {
      paper.research_applications?.forEach((app: string) => {
        applicationCounts[app] = (applicationCounts[app] || 0) + 1
      })
    })
    

    const maturityData = await this.prisma.arxivPaper.groupBy({
      by: ['research_maturity'],
      where: { 
        analyzed: true,
        research_maturity: { not: null }
      },
      _count: true
    })
    
    const maturityCounts: Record<string, number> = {}
    maturityData.forEach(item => {
      if (item.research_maturity) {
        maturityCounts[item.research_maturity] = item._count
      }
    })
    

    const authorPapers = await this.prisma.arxivPaper.findMany({
      where: { analyzed: true },
      select: { authors: true }
    })
    
    const authorCounts: Record<string, number> = {}
    authorPapers.forEach(paper => {
      paper.authors.forEach((author: string) => {
        authorCounts[author] = (authorCounts[author] || 0) + 1
      })
    })
    

    const sortedAuthors = Object.entries(authorCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 50)
    

    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    const recentPapers = await this.prisma.arxivPaper.findMany({
      where: { published: { gte: thirtyDaysAgo } },
      select: { published: true },
      orderBy: { published: 'asc' }
    })

    const recentLinkedIn = await this.prisma.linkedInPost.findMany({
      where: { published: { gte: thirtyDaysAgo } },
      select: { published: true },
      orderBy: { published: 'asc' }
    })
    

    const trendData: Record<string, { arxiv: number; linkedin: number }> = {}
    
    recentPapers.forEach(paper => {
      const date = paper.published.toISOString().split('T')[0]
      if (!trendData[date]) trendData[date] = { arxiv: 0, linkedin: 0 }
      trendData[date].arxiv++
    })

    recentLinkedIn.forEach(post => {
      const date = post.published.toISOString().split('T')[0]
      if (!trendData[date]) trendData[date] = { arxiv: 0, linkedin: 0 }
      trendData[date].linkedin++
    })
    

    const totalLinkedIn = await this.prisma.linkedInPost.count()
    const analyzedLinkedIn = await this.prisma.linkedInPost.count({ where: { analyzed: true } })
    

    const lastLinkedInPost = await this.prisma.linkedInPost.findFirst({
      orderBy: { published: 'desc' },
      select: { published: true }
    })


    const trendArray = Object.entries(trendData)
      .sort(([a], [b]) => a.localeCompare(b))
    
    const response = {
      stats: {
        totalPapers,
        analyzedCount,
        lastUpdate: new Date().toISOString(),
        totalLinkedInPosts: totalLinkedIn,
        analyzedLinkedInPosts: analyzedLinkedIn,
        linkedInLastUpdate: lastLinkedInPost?.published?.toISOString() || null
      },
      summary: {
        totalPapers,
        analyzedPapers: analyzedCount,
        linkedinPosts: totalLinkedIn,
        arxivPapers: totalPapers,
        mostActiveFramework: Object.entries(frameworkCounts)
          .sort(([,a], [,b]) => b - a)[0]?.[0] || 'Unknown'
      },
      frameworks: frameworkCounts,
      publicationTrend: trendArray.map(([date, data]) => ({
        date,
        arxiv: data.arxiv,
        linkedin: data.linkedin
      })),

      trend: {
        dates: trendArray.map(([date]) => date),
        counts: trendArray.map(([, data]) => data.arxiv + data.linkedin)
      },
      applications: applicationCounts,
      maturity: maturityCounts,
      authors: {
        names: sortedAuthors.map(([name]) => name),
        counts: sortedAuthors.map(([, count]) => count)
      },
      linkedin: {
        totalPosts: totalLinkedIn,
        analyzedPosts: analyzedLinkedIn,
        companies: 0,
        engagementGrowth: '0%',
        skillDemand: 0
      },
      types: {},
      lastUpdated: new Date().toISOString()
    }


    this.cachedMetrics = response
    this.cacheTime = Date.now()

    return response
  }

  clearCache() {
    this.cachedMetrics = null
    this.cacheTime = 0
  }
}