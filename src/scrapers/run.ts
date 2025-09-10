import { scrapeArxiv, scrapeLatestArxiv, getArxivStats } from './arxiv'
import { analyzeAllPending } from '../llm/analyze'
import { scrapeGoogleLinkedIn, scrapeLatestGoogleLinkedIn, getLinkedInStats } from './google-linkedin'
import cron from 'node-cron'

export async function runScrapers(fullScrape = false, includeLinkedIn = false) {
  
  try {

    const arxivStatsBefore = await getArxivStats()
    const linkedinStatsBefore = await getLinkedInStats()
    

    if (fullScrape) {
      await scrapeArxiv()
    } else {
      await scrapeLatestArxiv()
    }
    

    if (includeLinkedIn) {
      if (fullScrape) {
        await scrapeGoogleLinkedIn()
      } else {
        await scrapeLatestGoogleLinkedIn()
      }
    }
    

    const arxivStatsAfter = await getArxivStats()
    const linkedinStatsAfter = await getLinkedInStats()
    

    
  } catch (error) {
  }
}


if (require.main === module) {
  const args = process.argv.slice(2)
  const fullScrape = args.includes('--full') || args.includes('-f')
  const includeLinkedIn = args.includes('--linkedin') || args.includes('-l')
  
  if (fullScrape) {
    runScrapers(true, includeLinkedIn)
  } else {
    runScrapers(false, includeLinkedIn)
  }
}


export function scheduleScrapers() {

  cron.schedule('0 */6 * * *', () => {
    runScrapers(false)
  })
  

  cron.schedule('0 2 * * 0', () => {
    runScrapers(true)
  })
  
  

  runScrapers(false)
}