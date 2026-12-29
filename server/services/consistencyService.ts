import { articlesRepo } from '../repositories/local/articlesRepo'
import { articulosRepo } from '../repositories/profit/articulosRepo'
import { Errors } from '../utils/errors'

export interface VerificationReport {
  total: number
  verified: number
  orphans: number
  duration: string
  orphanIds: string[]
  executedAt: string
}

export class ConsistencyService {
  
  /**
   * Ejecutar verificación completa
   */
  async runVerification(): Promise<VerificationReport> {
    const startTime = Date.now()
    
    // 1. Obtener todos los IDs locales
    const localIds = await articlesRepo.getAllAssociationIds()
    
    if (!localIds.length) {
      return {
        total: 0,
        verified: 0,
        orphans: 0,
        duration: '0s',
        orphanIds: [],
        executedAt: new Date().toISOString()
      }
    }
    
    // 2. Verificar cuáles existen en Profit
    let existingIds: Set<string>
    
    try {
      existingIds = await articulosRepo.verifyArticlesExist(localIds)
    } catch (error: any) {
      console.error('Error consultando el sistema de origen:', error)
      throw Errors.internal('No se pudo conectar con el sistema de origen para verificar consistencia')
    }
    
    // 3. Detectar huérfanos
    const orphans = localIds.filter(id => !existingIds.has(id))
    const verified = localIds.filter(id => existingIds.has(id))
    
    // 4. Marcar en PostgreSQL
    if (orphans.length > 0) {
      await articlesRepo.markAsOrphans(orphans)
    }
    
    if (verified.length > 0) {
      await articlesRepo.markAsVerified(verified)
    }
    
    // 5. Calcular duración
    const durationMs = Date.now() - startTime
    const duration = durationMs < 1000 
      ? `${durationMs}ms` 
      : `${(durationMs / 1000).toFixed(2)}s`
    
    return {
      total: localIds.length,
      verified: verified.length,
      orphans: orphans.length,
      duration,
      orphanIds: orphans,
      executedAt: new Date().toISOString()
    }
  }

  /**
   * Obtener huérfanos paginados
   */
  async getOrphans(pagina: number = 1, porPagina: number = 20) {
    const page = Math.max(1, pagina)
    const limit = Math.min(100, Math.max(1, porPagina))
    
    const [orphans, total] = await Promise.all([
      articlesRepo.getOrphans(page, limit),
      articlesRepo.countOrphans()
    ])
    
    const totalPaginas = Math.ceil(total / limit)
    
    return {
      data: orphans,
      paginacion: {
        pagina: page,
        porPagina: limit,
        total,
        totalPaginas,
        tieneAnterior: page > 1,
        tieneSiguiente: page < totalPaginas
      }
    }
  }

  /**
   * Obtener estado general
   */
  async getStatus() {
    return await articlesRepo.getConsistencyStatus()
  }

  /**
   * Obtener todos los huérfanos (para PDF)
   */
  async getAllOrphansForPDF() {
    return await articlesRepo.getAllOrphans()
  }
}

export const consistencyService = new ConsistencyService()