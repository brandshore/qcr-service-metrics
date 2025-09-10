import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../shared/prisma.service'
import { MetricsService } from '../metrics/metrics.service'
import { LLMService } from '../../llm/llm.service'

@Injectable()
export class OperationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metricsService: MetricsService,
    private readonly llmService: LLMService
  ) {}

  async reanalyze(mode?: string) {
    if (this.llmService.isAnalysisRunning()) {
      this.llmService.stopAnalysis()
      await new Promise(resolve => setTimeout(resolve, 2000))
    }
    
    let resetCount = 0
    
    if (mode === 'all') {

      await this.prisma.$executeRaw`
        UPDATE qcr_metrics."ArxivPaper" 
        SET analyzed = false, 
            frameworks = '{}',
            research_applications = '{}',
            hardware_platforms = '{}',
            design_tools = '{}',
            qubit_count = null,
            algorithm_type = null,
            complexity_class = null,
            qubit_technology = null,
            research_maturity = null,
            quantum_advantage = null
      `
      
      await this.prisma.$executeRaw`
        UPDATE qcr_metrics."LinkedInPost" 
        SET analyzed = false, 
            frameworks = '{}',
            research_applications = '{}',
            hardware_platforms = '{}',
            design_tools = '{}',
            qubit_count = null,
            algorithm_type = null,
            complexity_class = null,
            qubit_technology = null,
            research_maturity = null,
            quantum_advantage = null
      `
      
      const totalPapers = await this.prisma.arxivPaper.count()
      const totalLinkedin = await this.prisma.linkedInPost.count()
      resetCount = totalPapers + totalLinkedin
    } else {

      await this.prisma.$executeRaw`
        UPDATE qcr_metrics."ArxivPaper" 
        SET analyzed = false, 
            frameworks = '{}',
            research_applications = '{}',
            hardware_platforms = '{}',
            design_tools = '{}'
        WHERE 'other' = ANY(frameworks) OR analyzed = false
      `
      
      const otherCount = await this.prisma.arxivPaper.count({
        where: {
          OR: [
            { frameworks: { has: 'other' } },
            { analyzed: false }
          ]
        }
      })
      resetCount = otherCount
    }
    
    this.llmService.analyzeAllPending().catch(err => {
    })
    
    return { 
      status: 'Reanalysis started',
      message: `Reset ${resetCount} papers for fresh analysis`,
      mode: mode || 'other'
    }
  }

  async analyzeUnanalyzed() {
    const unanalyzedCount = await this.prisma.arxivPaper.count({
      where: { analyzed: false }
    })
    
    const unanalyzedLinkedInCount = await this.prisma.linkedInPost.count({
      where: { analyzed: false }
    })
    
    const totalUnanalyzed = unanalyzedCount + unanalyzedLinkedInCount
    
    if (totalUnanalyzed === 0) {
      return { 
        status: 'No unanalyzed papers',
        message: 'All papers and posts have already been analyzed',
        count: 0
      }
    }
    
    this.llmService.analyzeAllPending().catch(err => {
    })
    
    return { 
      status: 'Analysis started',
      message: `Started analyzing ${totalUnanalyzed} unanalyzed items`,
      count: totalUnanalyzed
    }
  }

  async refresh() {

    this.metricsService.clearCache()
    
    

    const { runScrapers } = await import('../../scrapers/run')
    

    runScrapers(false, true).catch(err => {
    })
    
    return { 
      status: 'Refresh started',
      message: 'Scraping initiated in background. Data will update shortly.'
    }
  }
}