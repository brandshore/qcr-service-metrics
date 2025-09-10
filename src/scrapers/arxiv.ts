import axios from 'axios'
import { parseString } from 'xml2js'
import { promisify } from 'util'
import { prisma } from '../lib/prisma'

const parseXml = promisify(parseString)

interface ArxivAuthor {
  name: string[]
}

interface ArxivCategory {
  $: {
    term: string
  }
}

interface ArxivEntry {
  id: string[]
  title: string[]
  summary: string[]
  published: string[]
  author?: ArxivAuthor[]
  category?: ArxivCategory[]
}

interface ArxivResponse {
  feed: {
    entry?: ArxivEntry[]
  }
}


const ARXIV_CONFIG = {

  batchSize: 200,

  maxPapersPerRun: 500,

  delayBetweenCalls: 3000,

  baseUrl: 'http://export.arxiv.org/api/query'
}

/**
 * Main ArXiv scraper function - implements continuous collection
 * Uses pagination to fetch papers beyond initial limit
 * Tracks progress to avoid duplicates and enable incremental updates
 */
export async function scrapeArxiv() {
  const query = 'cat:quant-ph AND (qiskit OR pennylane OR cirq OR "quantum computing")'
  
  let totalNewPapers = 0
  let totalProcessed = 0
  let startIndex = 0
  let hasMoreResults = true
  
  
  while (hasMoreResults && totalProcessed < ARXIV_CONFIG.maxPapersPerRun) {
    try {

      const url = `${ARXIV_CONFIG.baseUrl}?search_query=${encodeURIComponent(query)}&start=${startIndex}&max_results=${ARXIV_CONFIG.batchSize}&sortBy=submittedDate&sortOrder=descending`
      
      const response = await axios.get(url)
      const result = await parseXml(response.data) as ArxivResponse
      
      const entries = result.feed.entry || []
      const totalResults = parseInt(result.feed['opensearch:totalResults']?.[0] || '0')
      

      let batchNewPapers = 0
      let consecutiveDuplicates = 0
      
      for (const entry of entries) {
        const arxivId = entry.id[0].split('/').pop()
        

        const exists = await prisma.arxivPaper.findUnique({
          where: { arxiv_id: arxivId }
        })
        
        if (!exists) {
          await prisma.arxivPaper.create({
            data: {
              arxiv_id: arxivId,
              title: entry.title[0].trim(),
              abstract: entry.summary[0].trim(),
              authors: entry.author?.map((a) => a.name[0]) || [],
              published: new Date(entry.published[0]),
              categories: entry.category?.map((c) => c.$.term) || [],
              content: entry.summary[0].trim(),
              frameworks: []
            }
          })
          batchNewPapers++
          consecutiveDuplicates = 0
        } else {
          consecutiveDuplicates++

          if (consecutiveDuplicates > 20) {
            hasMoreResults = false
            break
          }
        }
      }
      
      totalNewPapers += batchNewPapers
      totalProcessed += entries.length
      startIndex += ARXIV_CONFIG.batchSize
      
      

      if (startIndex >= totalResults || entries.length === 0) {
        hasMoreResults = false
      }
      

      if (hasMoreResults) {
        await new Promise(resolve => setTimeout(resolve, ARXIV_CONFIG.delayBetweenCalls))
      }
      
    } catch (error) {

      hasMoreResults = false
    }
  }
  

  const totalPapersInDb = await prisma.arxivPaper.count()
  
  
  return totalNewPapers
}

/**
 * Scrape only the latest papers since last run
 * More efficient for scheduled updates
 */
export async function scrapeLatestArxiv() {
  const query = 'cat:quant-ph AND (qiskit OR pennylane OR cirq OR "quantum computing")'
  

  const latestPaper = await prisma.arxivPaper.findFirst({
    orderBy: { published: 'desc' },
    select: { published: true }
  })
  
  const lastDate = latestPaper?.published || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  
  

  const url = `${ARXIV_CONFIG.baseUrl}?search_query=${encodeURIComponent(query)}&max_results=100&sortBy=submittedDate&sortOrder=descending`
  
  try {
    const response = await axios.get(url)
    const result = await parseXml(response.data) as ArxivResponse
    
    const entries = result.feed.entry || []
    let newPapers = 0
    
    for (const entry of entries) {
      const publishedDate = new Date(entry.published[0])
      

      if (publishedDate <= lastDate) {
        break
      }
      
      const arxivId = entry.id[0].split('/').pop()
      

      const exists = await prisma.arxivPaper.findUnique({
        where: { arxiv_id: arxivId }
      })
      
      if (!exists) {
        await prisma.arxivPaper.create({
          data: {
            arxiv_id: arxivId,
            title: entry.title[0].trim(),
            abstract: entry.summary[0].trim(),
            authors: entry.author?.map((a) => a.name[0]) || [],
            published: publishedDate,
            categories: entry.category?.map((c) => c.$.term) || [],
            content: entry.summary[0].trim(),
            frameworks: []
          }
        })
        newPapers++
      }
    }
    
    return newPapers
  } catch (error) {
    throw error
  }
}

/**
 * Get statistics about the current database state
 */
export async function getArxivStats() {
  const totalPapers = await prisma.arxivPaper.count()
  const analyzedPapers = await prisma.arxivPaper.count({ where: { analyzed: true } })
  const oldestPaper = await prisma.arxivPaper.findFirst({
    orderBy: { published: 'asc' },
    select: { published: true }
  })
  const newestPaper = await prisma.arxivPaper.findFirst({
    orderBy: { published: 'desc' },
    select: { published: true }
  })
  
  return {
    totalPapers,
    analyzedPapers,
    dateRange: {
      oldest: oldestPaper?.published,
      newest: newestPaper?.published
    },
    coverage: analyzedPapers / totalPapers
  }
}