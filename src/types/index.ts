
export interface ArxivPaper {
  readonly id: string
  readonly arxiv_id: string
  readonly title: string
  readonly abstract: string
  readonly authors: readonly string[]
  readonly published: Date
  readonly categories: readonly string[]
  readonly content?: string
  readonly analyzed: boolean
  readonly frameworks: readonly string[]
  readonly created_at: Date
  readonly updated_at: Date
}



export interface MetricsResponse {
  readonly stats: {
    readonly totalPapers: number
    readonly analyzedCount: number
    readonly lastUpdate: string
    readonly totalLinkedInPosts?: number
    readonly analyzedLinkedInPosts?: number
    readonly linkedInLastUpdate?: string | null
  }
  readonly summary?: {
    readonly totalPapers: number
    readonly analyzedPapers: number
    readonly linkedinPosts: number
    readonly arxivPapers: number
    readonly mostActiveFramework: string
  }
  readonly frameworks: Record<string, number>
  readonly applications?: Record<string, number>
  readonly algorithms?: Record<string, number>
  readonly qubitTechnology?: Record<string, number>
  readonly maturity?: Record<string, number>
  readonly platforms?: Record<string, number>
  readonly qubitStats?: {
    readonly average: number
    readonly maximum: number
    readonly minimum: number
    readonly papersWithCount: number
  }
  readonly trend: {
    readonly dates: readonly string[]
    readonly counts: readonly number[]
  }
  readonly types: Record<string, number>
  readonly authors: {
    readonly names: readonly string[]
    readonly counts: readonly number[]
  }
  readonly linkedin?: {
    readonly totalPosts: number
    readonly analyzedPosts: number
    readonly companies: number
    readonly engagementGrowth: string
    readonly skillDemand: number
  }
  readonly lastUpdated?: string
}


export interface PaperAnalysis {
  readonly frameworks: readonly ('qiskit' | 'pennylane' | 'cirq' | 'other')[]
  readonly topics: readonly string[]
  readonly keyFindings: readonly string[]
  readonly researchType: 'theoretical' | 'experimental' | 'application' | 'review'
  readonly industryRelevance: number
}