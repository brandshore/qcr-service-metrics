import OpenAI from 'openai'
import { prisma } from '../lib/prisma'
import dotenv from 'dotenv'


let analysisRunning = false
let shouldStopAnalysis = false

dotenv.config()

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
})


const deepseek = new OpenAI({
  baseURL: 'https://api.deepseek.com',
  apiKey: process.env.DEEPSEEK_API_KEY
})

interface AnalysisResult {
  frameworks: string[]
  hardware_platforms: string[]
  design_tools: string[]
  research_applications: string[]
  qubit_count: number | null
  algorithm_type: string
  complexity_class: string
  qubit_technology: string
  research_maturity: string
  quantum_advantage: string
}

export async function analyzeLinkedInPost(postId: string) {
  const post = await prisma.linkedInPost.findUnique({
    where: { id: postId }
  })
  
  if (!post) return
  
  try {

    const completion = await deepseek.chat.completions.create({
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
      analysisResult = {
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
    

    const embeddingInput = `${post.title} ${post.snippet || post.content || ''} ${analysisResult.research_applications.join(' ')} ${analysisResult.algorithm_type} ${analysisResult.qubit_technology}`
    
    const embeddingResponse = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: embeddingInput,
      dimensions: 1536
    })
    
    const embedding = embeddingResponse.data[0].embedding
    

    await prisma.$executeRaw`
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
    
    return analysisResult
  } catch (error) {
    throw error
  }
}

export async function analyzeArxivPaper(paperId: string) {
  const paper = await prisma.arxivPaper.findUnique({
    where: { id: paperId }
  })
  
  if (!paper) return
  
  try {

    const completion = await deepseek.chat.completions.create({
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

      analysisResult = {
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
    

    const embeddingInput = `${paper.title} ${paper.abstract} ${analysisResult.research_applications.join(' ')} ${analysisResult.algorithm_type} ${analysisResult.qubit_technology}`
    
    const embeddingResponse = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: embeddingInput,
      dimensions: 1536
    })
    
    const embedding = embeddingResponse.data[0].embedding
    

    await prisma.$executeRaw`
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
    
    return analysisResult
  } catch (error) {
    throw error
  }
}


export function stopAnalysis() {
  if (analysisRunning) {
    shouldStopAnalysis = true
  }
}


export function isAnalysisRunning() {
  return analysisRunning
}

export async function analyzeAllPending() {
  if (analysisRunning) {
    return
  }
  
  analysisRunning = true
  shouldStopAnalysis = false
  
  try {
    
    while (!shouldStopAnalysis) {

      const papers = await prisma.arxivPaper.findMany({
        where: { analyzed: false },
        take: 5
      })
      

      const linkedinPosts = await prisma.linkedInPost.findMany({
        where: { analyzed: false },
        take: 5
      })
      
      const totalItems = papers.length + linkedinPosts.length
      
      if (totalItems === 0) {
        break
      }
      
      

      for (let i = 0; i < papers.length && !shouldStopAnalysis; i++) {
        const paper = papers[i]
        
        try {
          await analyzeArxivPaper(paper.id)
        } catch (error) {
        }
      }
      

      for (let i = 0; i < linkedinPosts.length && !shouldStopAnalysis; i++) {
        const post = linkedinPosts[i]
        
        try {
          await analyzeLinkedInPost(post.id)
        } catch (error) {
        }
      }
      
      if (shouldStopAnalysis) {
        break
      }
      

      const remainingPapers = await prisma.arxivPaper.count({ where: { analyzed: false } })
      const remainingPosts = await prisma.linkedInPost.count({ where: { analyzed: false } })
      
      

    }
    
    if (!shouldStopAnalysis) {
    }
  } finally {
    analysisRunning = false
    shouldStopAnalysis = false
  }
}