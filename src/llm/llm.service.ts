import { Injectable, Logger, Inject } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import OpenAI from 'openai'
import { PrismaService } from '../shared/prisma.service'

interface AnalysisResult {
  readonly frameworks: string[]
  readonly hardware_platforms: string[]
  readonly design_tools: string[]
  readonly research_applications: string[]
  readonly qubit_count: number | null
  readonly algorithm_type: string
  readonly complexity_class: string
  readonly qubit_technology: string
  readonly research_maturity: string
  readonly quantum_advantage: string
}

interface AnalysisState {
  isRunning: boolean
  shouldStop: boolean
  currentBatch: number
  totalProcessed: number
  errors: number
}

@Injectable()
export class LLMService {
  private readonly logger = new Logger(LLMService.name)
  private readonly openai: OpenAI
  private readonly deepseek: OpenAI
  private readonly state: AnalysisState = {
    isRunning: false,
    shouldStop: false,
    currentBatch: 0,
    totalProcessed: 0,
    errors: 0
  }
  
  private readonly MAX_RETRIES = 3
  private readonly RETRY_DELAY = 2000
  private readonly BATCH_SIZE = 5
  
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ConfigService) private readonly config: ConfigService
  ) {
    this.openai = new OpenAI({
      apiKey: this.config.get<string>('OPENAI_API_KEY')
    })
    
    this.deepseek = new OpenAI({
      baseURL: 'https://api.deepseek.com',
      apiKey: this.config.get<string>('DEEPSEEK_API_KEY')
    })
  }
  
  async analyzeLinkedInPost(postId: string, retryCount = 0): Promise<AnalysisResult | null> {
    const post = await this.prisma.linkedInPost.findUnique({
      where: { id: postId }
    })
    
    if (!post) {
      this.logger.warn(`LinkedIn post not found: ${postId}`)
      return null
    }
    
    try {
      this.logger.debug(`Analyzing LinkedIn post: ${post.title.substring(0, 50)}...`)
      
      const completion = await this.deepseek.chat.completions.create({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'user',
            content: `Analyze this quantum computing LinkedIn post comprehensively:

Title: ${post.title}
Content: ${post.snippet || post.content || 'No content available'}
Author: ${post.author || 'Unknown'}
Company: ${post.company || 'Unknown'}

Extract and return ONLY the following information in JSON format:

{
  "frameworks": [],
  "hardware_platforms": [],
  "design_tools": [],
  "research_applications": [],
  "qubit_count": null,
  "algorithm_type": "",
  "complexity_class": "",
  "qubit_technology": "",
  "research_maturity": "",
  "quantum_advantage": ""
}

Return ONLY valid JSON. Use empty strings for unknown values, null for qubit_count if not mentioned.`
          }
        ],
        temperature: 0.1,
        max_tokens: 1000
      })
      
      const text = completion.choices[0]?.message?.content || '{}'
      
      let analysisResult: AnalysisResult
      try {
        let cleanedText = text.trim()
        cleanedText = cleanedText.replace(/^```json\s*/, '').replace(/\s*```$/, '')
        analysisResult = JSON.parse(cleanedText)
      } catch (parseError) {
        this.logger.error(`Failed to parse LinkedIn post analysis JSON: ${text}`)
        analysisResult = this.getDefaultAnalysisResult()
      }
      
      const embeddingInput = `${post.title} ${post.snippet || post.content || ''} ${analysisResult.research_applications.join(' ')} ${analysisResult.algorithm_type} ${analysisResult.qubit_technology}`
      
      const embeddingResponse = await this.openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: embeddingInput,
        dimensions: 1536
      })
      
      const embedding = embeddingResponse.data[0].embedding
      
      await this.prisma.$executeRaw`
        UPDATE qcr_metrics."LinkedInPost" 
        SET 
          frameworks = ${analysisResult.frameworks}::text[],
          embedding = ${JSON.stringify(embedding)}::vector,
          analyzed = true,
          research_applications = ${analysisResult.research_applications}::text[],
          hardware_platforms = ${analysisResult.hardware_platforms}::text[],
          design_tools = ${analysisResult.design_tools}::text[],
          qubit_count = ${analysisResult.qubit_count},
          algorithm_type = ${analysisResult.algorithm_type || null},
          complexity_class = ${analysisResult.complexity_class || null},
          qubit_technology = ${analysisResult.qubit_technology || null},
          research_maturity = ${analysisResult.research_maturity || null},
          quantum_advantage = ${analysisResult.quantum_advantage || null}
        WHERE id = ${postId}
      `
      
      this.logger.log(`LinkedIn analysis complete: ${post.title}`)
      return analysisResult
    } catch (error) {
      this.logger.error(`LinkedIn analysis error for ${postId}: ${error instanceof Error ? error.message : String(error)}`)
      
      if (retryCount < this.MAX_RETRIES) {
        this.logger.log(`Retrying LinkedIn post ${postId} (attempt ${retryCount + 1}/${this.MAX_RETRIES})`)
        await this.delay(this.RETRY_DELAY * (retryCount + 1))
        return this.analyzeLinkedInPost(postId, retryCount + 1)
      }
      
      await this.markAnalysisFailed('LinkedInPost', postId)
      return null
    }
  }
  
  async analyzeArxivPaper(paperId: string, retryCount = 0): Promise<AnalysisResult | null> {
    const paper = await this.prisma.arxivPaper.findUnique({
      where: { id: paperId }
    })
    
    if (!paper) {
      this.logger.warn(`ArXiv paper not found: ${paperId}`)
      return null
    }
    
    try {
      this.logger.debug(`Analyzing ArXiv paper: ${paper.title.substring(0, 50)}...`)
      
      const completion = await this.deepseek.chat.completions.create({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'user',
            content: `Analyze this quantum computing research paper comprehensively:

Title: ${paper.title}
Abstract: ${paper.abstract}

Extract and return ONLY the following information in JSON format:

{
  "frameworks": [],
  "hardware_platforms": [],
  "design_tools": [],
  "research_applications": [],
  "qubit_count": null,
  "algorithm_type": "",
  "complexity_class": "",
  "qubit_technology": "",
  "research_maturity": "",
  "quantum_advantage": ""
}

Return ONLY valid JSON. Use empty strings for unknown values, null for qubit_count if not mentioned.`
          }
        ],
        temperature: 0.1,
        max_tokens: 1000
      })
      
      const text = completion.choices[0]?.message?.content || '{}'
      
      let analysisResult: AnalysisResult
      try {
        let cleanedText = text.trim()
        cleanedText = cleanedText.replace(/^```json\s*/, '').replace(/\s*```$/, '')
        analysisResult = JSON.parse(cleanedText)
      } catch (parseError) {
        this.logger.error(`Failed to parse analysis JSON: ${text}`)
        analysisResult = this.getDefaultAnalysisResult()
      }
      
      const embeddingInput = `${paper.title} ${paper.abstract} ${analysisResult.research_applications.join(' ')} ${analysisResult.algorithm_type} ${analysisResult.qubit_technology}`
      
      const embeddingResponse = await this.openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: embeddingInput,
        dimensions: 1536
      })
      
      const embedding = embeddingResponse.data[0].embedding
      
      await this.prisma.$executeRaw`
        UPDATE qcr_metrics."ArxivPaper" 
        SET 
          frameworks = ${analysisResult.frameworks}::text[],
          embedding = ${JSON.stringify(embedding)}::vector,
          analyzed = true,
          research_applications = ${analysisResult.research_applications}::text[],
          hardware_platforms = ${analysisResult.hardware_platforms}::text[],
          design_tools = ${analysisResult.design_tools}::text[],
          qubit_count = ${analysisResult.qubit_count},
          algorithm_type = ${analysisResult.algorithm_type || null},
          complexity_class = ${analysisResult.complexity_class || null},
          qubit_technology = ${analysisResult.qubit_technology || null},
          research_maturity = ${analysisResult.research_maturity || null},
          quantum_advantage = ${analysisResult.quantum_advantage || null}
        WHERE id = ${paperId}
      `
      
      this.logger.log(`Analysis complete: ${paper.title}`)
      return analysisResult
    } catch (error) {
      this.logger.error(`Analysis error for ${paperId}: ${error instanceof Error ? error.message : String(error)}`)
      
      if (retryCount < this.MAX_RETRIES) {
        this.logger.log(`Retrying paper ${paperId} (attempt ${retryCount + 1}/${this.MAX_RETRIES})`)
        await this.delay(this.RETRY_DELAY * (retryCount + 1))
        return this.analyzeArxivPaper(paperId, retryCount + 1)
      }
      
      await this.markAnalysisFailed('ArxivPaper', paperId)
      return null
    }
  }
  
  async analyzeAllPending(): Promise<void> {
    if (this.state.isRunning) {
      this.logger.warn('Analysis already running, skipping...')
      return
    }
    
    this.state.isRunning = true
    this.state.shouldStop = false
    this.state.currentBatch = 0
    this.state.totalProcessed = 0
    this.state.errors = 0
    
    try {
      this.logger.log('Starting continuous analysis for both ArXiv papers and LinkedIn posts...')
      
      while (!this.state.shouldStop) {
        const papers = await this.prisma.arxivPaper.findMany({
          where: { analyzed: false },
          take: this.BATCH_SIZE
        })
        
        const linkedinPosts = await this.prisma.linkedInPost.findMany({
          where: { analyzed: false },
          take: this.BATCH_SIZE
        })
        
        const totalItems = papers.length + linkedinPosts.length
        
        if (totalItems === 0) {
          this.logger.log('All papers and LinkedIn posts analyzed successfully!')
          break
        }
        
        this.state.currentBatch++
        this.logger.log(`Processing batch ${this.state.currentBatch}: ${papers.length} ArXiv papers + ${linkedinPosts.length} LinkedIn posts...`)
        
        const analysisPromises: Promise<any>[] = []
        
        for (const paper of papers) {
          if (this.state.shouldStop) break
          analysisPromises.push(
            this.analyzeArxivPaper(paper.id).catch(error => {
              this.logger.error(`Failed to analyze paper ${paper.id}: ${error instanceof Error ? error.message : String(error)}`)
              this.state.errors++
              return null
            })
          )
        }
        
        for (const post of linkedinPosts) {
          if (this.state.shouldStop) break
          analysisPromises.push(
            this.analyzeLinkedInPost(post.id).catch(error => {
              this.logger.error(`Failed to analyze post ${post.id}: ${error instanceof Error ? error.message : String(error)}`)
              this.state.errors++
              return null
            })
          )
        }
        
        const results = await Promise.all(analysisPromises)
        const successCount = results.filter(r => r !== null).length
        this.state.totalProcessed += successCount
        
        if (this.state.shouldStop) {
          this.logger.log('Analysis stopped by user request')
          break
        }
        
        const remainingPapers = await this.prisma.arxivPaper.count({ where: { analyzed: false } })
        const remainingPosts = await this.prisma.linkedInPost.count({ where: { analyzed: false } })
        
        this.logger.log(`Batch ${this.state.currentBatch} complete. Processed: ${successCount}/${totalItems}. Remaining: ${remainingPapers} papers + ${remainingPosts} posts`)
        
        if (this.state.errors > 10) {
          await this.delay(5000)
          this.logger.warn('High error rate detected, adding delay...')
        }
      }
      
      if (!this.state.shouldStop) {
        this.logger.log(`Analysis complete! Total processed: ${this.state.totalProcessed}, Errors: ${this.state.errors}`)
      }
    } finally {
      this.state.isRunning = false
      this.state.shouldStop = false
    }
  }
  
  stopAnalysis(): void {
    if (this.state.isRunning) {
      this.logger.log('Stopping ongoing analysis...')
      this.state.shouldStop = true
    }
  }
  
  isAnalysisRunning(): boolean {
    return this.state.isRunning
  }
  
  getAnalysisState(): AnalysisState {
    return { ...this.state }
  }
  
  async retryFailedAnalyses(): Promise<void> {
    this.logger.log('Retrying failed analyses...')
    
    await this.prisma.$executeRaw`
      UPDATE qcr_metrics."ArxivPaper" 
      SET analyzed = false 
      WHERE analyzed = true 
      AND frameworks IS NULL
    `
    
    await this.prisma.$executeRaw`
      UPDATE qcr_metrics."LinkedInPost" 
      SET analyzed = false 
      WHERE analyzed = true 
      AND frameworks IS NULL
    `
    
    await this.analyzeAllPending()
  }
  
  private async markAnalysisFailed(type: 'ArxivPaper' | 'LinkedInPost', id: string): Promise<void> {
    const table = type === 'ArxivPaper' ? 'ArxivPaper' : 'LinkedInPost'
    await this.prisma.$executeRaw`
      UPDATE qcr_metrics."${table}" 
      SET analyzed = true 
      WHERE id = ${id}
    `
  }
  
  private getDefaultAnalysisResult(): AnalysisResult {
    return {
      frameworks: [],
      hardware_platforms: [],
      design_tools: [],
      research_applications: [],
      qubit_count: null,
      algorithm_type: '',
      complexity_class: '',
      qubit_technology: '',
      research_maturity: '',
      quantum_advantage: ''
    }
  }
  
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}