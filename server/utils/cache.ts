export class MemoryCache {
  private cache = new Map<string, { data: any, expiresAt: number }>()
  
  /**
   * Obtener de caché o ejecutar la función fetch
   */
  async getOrSet<T>(
    key: string,
    ttlSeconds: number,
    fetchFn: () => Promise<T>
  ): Promise<T> {
    const cached = this.cache.get(key)
    
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T
    }
    
    const data = await fetchFn()
    
    this.cache.set(key, {
      data,
      expiresAt: Date.now() + (ttlSeconds * 1000)
    })
    
    return data
  }
  
  /**
   * Obtener de caché manualmente
   */
  get<T>(key: string): T | null {
    const cached = this.cache.get(key)
    
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T
    }
    
    // Si expiró, eliminar
    if (cached) {
      this.cache.delete(key)
    }
    
    return null
  }
  
  /**
   * Guardar en caché manualmente
   */
  set(key: string, data: any, ttlSeconds: number): void {
    this.cache.set(key, {
      data,
      expiresAt: Date.now() + (ttlSeconds * 1000)
    })
  }
  
  /**
   * Eliminar una clave específica
   */
  delete(key: string): void {
    this.cache.delete(key)
  }
  
  /**
   * Eliminar por prefijo
   */
  deleteByPrefix(prefix: string): void {
    for (const key of this.cache.keys()) {
      if (key.startsWith(prefix)) {
        this.cache.delete(key)
      }
    }
  }
  
  /**
   * Invalidar caché por prefijo
   */
  invalidate(prefix: string) {
    this.deleteByPrefix(prefix)
  }
  
  /**
   * Limpiar toda la caché
   */
  clear() {
    this.cache.clear()
  }
  
  /**
   * Obtener estadísticas de caché (para debugging)
   */
  getStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    }
  }
}

export const memoryCache = new MemoryCache()