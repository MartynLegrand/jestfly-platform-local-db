import { LocalDatabaseService } from './localDatabase.js'
import localDatabaseService from '../lib/local-db.js'
import { User, Query } from './entities.js'

/**
 * Serviço de sincronização entre Base44 e banco de dados local
 * 
 * Este serviço gerencia:
 * - Sincronização de usuários do Base44 para o banco local
 * - Cache de dados do Base44
 * - Fallback para dados locais quando Base44 não está disponível
 */

export class SyncService {
  
  /**
   * Sincroniza um usuário do Base44 para o banco local
   */
  static async syncUser(userId) {
    try {
      // Busca usuário do Base44
      const base44User = await User.findById(userId)
      
      if (!base44User) {
        throw new Error(`Usuário ${userId} não encontrado no Base44`)
      }
      
      // Sincroniza para o banco local
      const localUser = await LocalDatabaseService.syncUserFromBase44({
        id: base44User.id,
        email: base44User.email,
        username: base44User.username || base44User.email?.split('@')[0]
      })
      
      // Armazena em cache
      await localDatabaseService.upsertBase44Cache('user', userId, base44User, 30)
      
      return {
        base44: base44User,
        local: localUser,
        synced: true
      }
    } catch (error) {
      console.error('Erro ao sincronizar usuário:', error)
      throw error
    }
  }
  
  /**
   * Busca usuário com fallback para cache local
   */
  static async getUser(userId, options = {}) {
    const { useCache = true, syncIfNeeded = true } = options
    
    try {
      // Primeiro tenta o cache local
      if (useCache) {
        const cachedUser = await localDatabaseService.getBase44Cache('user', userId)
        if (cachedUser) {
          return {
            data: cachedUser,
            source: 'cache',
            synced: true
          }
        }
      }
      
      // Busca do Base44
      const base44User = await User.findById(userId)
      
      if (base44User) {
        // Sincroniza com local se necessário
        if (syncIfNeeded) {
          await LocalDatabaseService.syncUserFromBase44({
            id: base44User.id,
            email: base44User.email,
            username: base44User.username || base44User.email?.split('@')[0]
          })
          
          // Atualiza cache
          await localDatabaseService.upsertBase44Cache('user', userId, base44User, 30)
        }
        
        return {
          data: base44User,
          source: 'base44',
          synced: true
        }
      }
      
      // Fallback: busca usuário local apenas
      const localUser = await LocalDatabaseService.getLocalUserByBase44Id(userId)
      if (localUser) {
        return {
          data: localUser,
          source: 'local',
          synced: false
        }
      }
      
      throw new Error(`Usuário ${userId} não encontrado`)
      
    } catch (error) {
      console.error('Erro ao buscar usuário:', error)
      
      // Último fallback: retorna dados locais se disponíveis
      const localUser = await LocalDatabaseService.getLocalUserByBase44Id(userId)
      if (localUser) {
        return {
          data: localUser,
          source: 'local_fallback',
          synced: false,
          error: error.message
        }
      }
      
      throw error
    }
  }
  
  /**
   * Sincroniza posts do Base44 para o banco local
   */
  static async syncPosts(filters = {}) {
    try {
      // Busca posts do Base44
      const base44Posts = await Query.posts.findMany(filters)
      
      // Sincroniza cada post
      const syncedPosts = []
      for (const post of base44Posts) {
        const localPost = await LocalDatabaseService.createLocalPost({
          title: post.title || 'Sem título',
          content: post.content || '',
          authorId: post.authorId,
          base44PostId: post.id,
          published: post.published || true,
          tags: post.tags || []
        })
        
        // Armazena em cache
        await localDatabaseService.upsertBase44Cache('post', post.id, post, 60)
        
        syncedPosts.push({
          base44: post,
          local: localPost
        })
      }
      
      return {
        synced: syncedPosts.length,
        posts: syncedPosts
      }
    } catch (error) {
      console.error('Erro ao sincronizar posts:', error)
      throw error
    }
  }
  
  /**
   * Busca posts com fallback para dados locais
   */
  static async getPosts(options = {}) {
    const { useLocal = true, syncFromBase44 = true, filters = {} } = options
    
    try {
      // Se deve sincronizar do Base44, tenta primeiro
      if (syncFromBase44) {
        try {
          const base44Posts = await Query.posts.findMany(filters)
          
          // Sincroniza para local
          for (const post of base44Posts) {
            await LocalDatabaseService.createLocalPost({
              title: post.title || 'Sem título',
              content: post.content || '',
              authorId: post.authorId,
              base44PostId: post.id,
              published: post.published || true,
              tags: post.tags || []
            })
            
            // Atualiza cache
            await localDatabaseService.upsertBase44Cache('post', post.id, post, 60)
          }
          
          return {
            data: base44Posts,
            source: 'base44',
            synced: true
          }
        } catch (base44Error) {
          console.warn('Base44 não disponível, usando dados locais:', base44Error.message)
        }
      }
      
      // Fallback para dados locais
      if (useLocal) {
        const localPosts = await LocalDatabaseService.getLocalPosts({
          ...filters,
          limit: filters.limit || 10
        })
        
        return {
          data: localPosts,
          source: 'local',
          synced: false
        }
      }
      
      throw new Error('Nenhuma fonte de dados disponível')
      
    } catch (error) {
      console.error('Erro ao buscar posts:', error)
      throw error
    }
  }
  
  /**
   * Registra atividade do usuário (analytics local)
   */
  static async trackActivity(userId, activityType, data = {}) {
    try {
      // Busca usuário local
      const localUser = await LocalDatabaseService.getLocalUserByBase44Id(userId)
      
      if (!localUser) {
        // Cria usuário local se não existir
        await this.syncUser(userId)
      }
      
      // Registra atividade
      const activity = await LocalDatabaseService.logActivity({
        type: activityType,
        userId: localUser?.id || userId,
        data,
        // Note: IP e UserAgent devem ser passados do frontend se necessário
      })
      
      return activity
    } catch (error) {
      console.error('Erro ao registrar atividade:', error)
      throw error
    }
  }
  
  /**
   * Obtem analytics de atividades
   */
  static async getActivityAnalytics(filters = {}) {
    try {
      return await LocalDatabaseService.getActivityAnalytics(filters)
    } catch (error) {
      console.error('Erro ao buscar analytics:', error)
      throw error
    }
  }
  
  /**
   * Limpa cache expirado
   */
  static async cleanupCache() {
    try {
      const cleaned = await localDatabaseService.cleanExpiredCache()
      console.log(`Cache limpo: ${cleaned} entradas removidas`)
      return cleaned
    } catch (error) {
      console.error('Erro ao limpar cache:', error)
      throw error
    }
  }
  
  /**
   * Obtem estatísticas gerais da sincronização
   */
  static async getSyncStats() {
    try {
      const localStats = await LocalDatabaseService.getStats()
      
      return {
        local: localStats,
        timestamp: new Date(),
        status: 'active'
      }
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error)
      throw error
    }
  }
}

export default SyncService