import axios from 'axios'
import { prisma } from '../lib/prisma'
import dotenv from 'dotenv'

dotenv.config()


const GOOGLE_LINKEDIN_CONFIG = {

  resultsPerQuery: 10,

  maxPostsPerRun: 95,

  delayBetweenCalls: 1000,

  apiKey: process.env.GOOGLE_SEARCH_API_KEY,
  searchEngineId: process.env.GOOGLE_SEARCH_ENGINE_ID,
  baseUrl: 'https://www.googleapis.com/customsearch/v1'
}

interface GoogleSearchResult {
  title: string
  link: string
  snippet: string
  pagemap?: {
    person?: Array<{ name: string }>
    organization?: Array<{ name: string }>
  }
  displayLink?: string
}

interface GoogleSearchResponse {
  items?: GoogleSearchResult[]
  searchInformation?: {
    totalResults: string
  }
}

/**
 * Main Google LinkedIn scraper function - mirrors scrapeArxiv structure
 * Searches LinkedIn content via Google Custom Search API
 */
export async function scrapeGoogleLinkedIn() {

  const queries = [
    'site:linkedin.com "quantum computing"',
    'site:linkedin.com "qiskit"', 
    'site:linkedin.com "quantum research"',
    'site:linkedin.com "quantum hardware"',
    'site:linkedin.com "quantum AI"'
  ]
  
  let totalNewPosts = 0
  let totalProcessed = 0
  
  
  for (const query of queries) {
    if (totalProcessed >= GOOGLE_LINKEDIN_CONFIG.maxPostsPerRun) {
      break
    }
    
    try {
      

      const url = `${GOOGLE_LINKEDIN_CONFIG.baseUrl}?key=${GOOGLE_LINKEDIN_CONFIG.apiKey}&cx=${GOOGLE_LINKEDIN_CONFIG.searchEngineId}&q=${encodeURIComponent(query)}&num=${GOOGLE_LINKEDIN_CONFIG.resultsPerQuery}&sort=date&tbs=qdr:m`
      
      const response = await axios.get(url)
      const searchData: GoogleSearchResponse = response.data
      
      const results = searchData.items || []
      

      let queryNewPosts = 0
      
      for (const result of results) {

        const exists = await prisma.linkedInPost.findUnique({
          where: { linkedin_url: result.link }
        })
        
        if (!exists) {

          const author = result.pagemap?.person?.[0]?.name || 
                        result.pagemap?.organization?.[0]?.name || 
                        extractAuthorFromUrl(result.link)
          

          const company = result.pagemap?.organization?.[0]?.name || 
                         extractCompanyFromSnippet(result.snippet)
          
          await prisma.linkedInPost.create({
            data: {
              linkedin_url: result.link,
              title: result.title.trim(),
              snippet: result.snippet?.trim() || '',
              author: author,
              company: company,
              search_query: query,
              content: result.snippet?.trim() || '',
              frameworks: []
            }
          })
          
          queryNewPosts++
          totalNewPosts++
        }
        
        totalProcessed++
        

        if (totalProcessed >= GOOGLE_LINKEDIN_CONFIG.maxPostsPerRun) {
          break
        }
      }
      
      

      await new Promise(resolve => setTimeout(resolve, GOOGLE_LINKEDIN_CONFIG.delayBetweenCalls))
      
    } catch (error) {

    }
  }
  

  const totalPostsInDb = await prisma.linkedInPost.count()
  
  
  return totalNewPosts
}

/**
 * Scrape only the latest LinkedIn content (similar to scrapeLatestArxiv)
 */
export async function scrapeLatestGoogleLinkedIn() {

  const latestPost = await prisma.linkedInPost.findFirst({
    orderBy: { created_at: 'desc' },
    select: { created_at: true }
  })
  
  const lastDate = latestPost?.created_at || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  
  

  const recentQueries = [
    'site:linkedin.com "quantum computing"',
    'site:linkedin.com "quantum" "research"',
    'site:linkedin.com "qiskit"'
  ]
  
  let newPosts = 0
  
  for (const query of recentQueries) {
    try {
      const url = `${GOOGLE_LINKEDIN_CONFIG.baseUrl}?key=${GOOGLE_LINKEDIN_CONFIG.apiKey}&cx=${GOOGLE_LINKEDIN_CONFIG.searchEngineId}&q=${encodeURIComponent(query)}&num=5&sort=date&tbs=qdr:m`
      
      const response = await axios.get(url)
      const searchData: GoogleSearchResponse = response.data
      const results = searchData.items || []
      
      for (const result of results) {

        const exists = await prisma.linkedInPost.findUnique({
          where: { linkedin_url: result.link }
        })
        
        if (!exists) {
          const author = extractAuthorFromUrl(result.link)
          const company = extractCompanyFromSnippet(result.snippet)
          
          await prisma.linkedInPost.create({
            data: {
              linkedin_url: result.link,
              title: result.title.trim(),
              snippet: result.snippet?.trim() || '',
              author: author,
              company: company,
              search_query: query,
              content: result.snippet?.trim() || '',
              frameworks: []
            }
          })
          newPosts++
        }
      }
      

      await new Promise(resolve => setTimeout(resolve, 500))
      
    } catch (error) {
    }
  }
  
  return newPosts
}

/**
 * Get statistics about the current LinkedIn database state (like getArxivStats)
 */
export async function getLinkedInStats() {
  const totalPosts = await prisma.linkedInPost.count()
  const analyzedPosts = await prisma.linkedInPost.count({ where: { analyzed: true } })
  const oldestPost = await prisma.linkedInPost.findFirst({
    orderBy: { created_at: 'asc' },
    select: { created_at: true }
  })
  const newestPost = await prisma.linkedInPost.findFirst({
    orderBy: { created_at: 'desc' },
    select: { created_at: true }
  })
  
  return {
    totalPosts,
    analyzedPosts,
    dateRange: {
      oldest: oldestPost?.created_at,
      newest: newestPost?.created_at
    },
    coverage: totalPosts > 0 ? analyzedPosts / totalPosts : 0
  }
}


function extractAuthorFromUrl(url: string): string {

  const match = url.match(/linkedin\.com\/in\/([^\/\?]+)/)
  return match ? match[1].replace(/-/g, ' ') : 'LinkedIn User'
}

function extractCompanyFromSnippet(snippet: string): string | null {

  const companyPatterns = [
    /at\s+([A-Z][A-Za-z\s&]+?)[\.\,\|]/,
    /(@[A-Za-z]+)/,
    /(IBM|Google|Microsoft|Amazon|Meta|Apple)/i
  ]
  
  for (const pattern of companyPatterns) {
    const match = snippet?.match(pattern)
    if (match) {
      return match[1].trim()
    }
  }
  
  return null
}