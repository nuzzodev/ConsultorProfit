import { articlesRepo } from '../repositories/local/articlesRepo'
import { memoryCache } from '../utils/cache'
import type { CreateLocalArticle, UpdateLocalArticle } from '../../shared/types/articles'

const CACHE_TTL = 300 // 5 minutos en segundos
const CACHE_PREFIX = 'article:price:'

export class LocalArticleService {

  /* ==========================================
     CRUD INDIVIDUAL (existente)
     ========================================== */

  async createArticle(data: CreateLocalArticle) {
    const article = await articlesRepo.createArticle(data)
    memoryCache.delete(`${CACHE_PREFIX}${data.associationId.trim()}`)
    return article
  }

  async updateArticleByAssociationId(associationId: string, data: UpdateLocalArticle) {
    const article = await articlesRepo.updateArticleByAssociationId(associationId, data)
    memoryCache.delete(`${CACHE_PREFIX}${associationId.trim()}`)
    return article
  }

  async getArticleByAssociationId(associationId: string) {
    const cacheKey = `${CACHE_PREFIX}${associationId.trim()}`
    const cached = memoryCache.get(cacheKey)
    if (cached) return cached

    const article = await articlesRepo.getArticleByAssociationId(associationId)
    if (article) memoryCache.set(cacheKey, article, CACHE_TTL)
    return article
  }

  async getArticlesByAssociationIds(associationIds: string[]) {
    if (!associationIds.length) return []

    const cleanIds = associationIds.map(id => id.trim())
    const cachedArticles: any[] = []
    const missingIds: string[] = []

    for (const id of cleanIds) {
      const cacheKey = `${CACHE_PREFIX}${id}`
      const cached = memoryCache.get(cacheKey)
      if (cached) cachedArticles.push(cached)
      else missingIds.push(id)
    }

    if (missingIds.length > 0) {
      const freshArticles = await articlesRepo.getArticlesByAssociationIds(missingIds)
      for (const article of freshArticles) {
        const cacheKey = `${CACHE_PREFIX}${article.associationId.trim()}`
        memoryCache.set(cacheKey, article, CACHE_TTL)
      }
      cachedArticles.push(...freshArticles)
    }

    return cachedArticles
  }

  async setArticleImage(associationId: string, imgUrl: string | null) {
    const updated = await articlesRepo.updateArticleByAssociationId(associationId, { imgUrl })
    memoryCache.delete(`${CACHE_PREFIX}${associationId.trim()}`)
    return updated
  }

}

export const localArticleService = new LocalArticleService()
