# Embedding Strategy for QCR Metrics

## Current Implementation (Keep as-is)
```typescript
// Title + Abstract embedding
embedding = openai.embed(`${paper.title} ${paper.abstract}`)
```

## Proposed Enhancement: Add Enriched Context

### 1. Keep existing embedding field unchanged
- Don't break existing similarity searches
- All 64 analyzed papers remain valid

### 2. Add enriched embedding with more context:
```typescript
const enrichedInput = `
Title: ${paper.title}
Abstract: ${paper.abstract}
Frameworks: ${frameworks.join(', ')}
Categories: ${paper.categories.join(', ')}
Authors: ${paper.authors.slice(0, 3).join(', ')}
Year: ${new Date(paper.published).getFullYear()}
`;

// Store in new field: embedding_enriched
```

### 3. Database Migration (Non-breaking):
```sql
ALTER TABLE "ArxivPaper" 
ADD COLUMN embedding_enriched vector(1536);
```

## Why This Strategy Works:

1. **No data loss** - Keep all existing embeddings
2. **A/B testable** - Compare search quality between both
3. **Gradual rollout** - Update papers incrementally
4. **Domain-aware** - Includes quantum-specific context (frameworks)

## Embedding Best Practices:

### DO:
- Include paper title (heavily weighted by models)
- Include abstract (core research summary)  
- Add categorical metadata (frameworks, year)
- Keep under 2000 tokens total

### DON'T:
- Include full paper text (too expensive, diluted signal)
- Include references (noise)
- Include author affiliations (not relevant for similarity)
- Chunk into multiple embeddings (complex retrieval)

## Search Implementation:
```sql
-- Find papers similar to paper X
SELECT 
  title,
  1 - (embedding <=> query_embedding) as similarity,
  frameworks
FROM "ArxivPaper"
WHERE embedding IS NOT NULL
ORDER BY embedding <=> query_embedding
LIMIT 10;
```

## Token Costs:
- Current: ~300 tokens/paper
- Enriched: ~400 tokens/paper
- Full text: ~10,000+ tokens/paper (not worth it)

## Next Steps:
1. Test similarity search with current embeddings first
2. If quality is good → ship it
3. If needs improvement → add enriched embeddings
4. Monitor which embedding performs better