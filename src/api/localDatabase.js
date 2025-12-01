// Serviço de banco de dados local que complementa o Base44
import localDatabaseService from '../lib/local-db.js'

/**
 * Serviço de banco de dados local que complementa o Base44
 * 
 * Este serviço fornece:
 * - Armazenamento local de dados adicionais
 * - Cache de dados do Base44
 * - Preferências e configurações locais
 * - Analytics e métricas locais
 */

export class LocalDatabaseService {
  // ===== USUÁRIOS LOCAIS =====
  
  /**
   * Cria ou atualiza um usuário local vinculado a um usuário do Base44
   */
  static async syncUserFromBase44(base44User) {
    const { id: base44Id, email, username } = base44User
    
    // Verificar se o usuário já existe
    const existingUser = await localDatabaseService.getLocalUserByEmail(email)
    
    if (existingUser) {
      // Atualizar usuário existente
      return await localDatabaseService.updateLocalUser(existingUser.id, {
        username,
        base44Id
      })
    } else {
      // Criar novo usuário
      return await localDatabaseService.createLocalUser({
        email,
        username,
        base44Id
      })
    }
  }
  
  /**
   * Busca usuário local por ID do Base44
   */
  static async getLocalUserByBase44Id(base44Id) {
    // Como não temos índice direto por base44Id, buscamos por email primeiro
    const users = await localDatabaseService.getAllLocalUsers()
    return users.find(user => user.base44Id === base44Id)
  }
  
  /**
   * Busca usuário local por email
   */
  static async getLocalUserByEmail(email) {
    return await localDatabaseService.getLocalUserByEmail(email)
  }
  
  /**
   * Cria um novo usuário local
   */
  static async createLocalUser(userData) {
    return await localDatabaseService.createLocalUser(userData)
  }
  
  /**
   * Atualiza um usuário local
   */
  static async updateLocalUser(id, userData) {
    return await localDatabaseService.updateLocalUser(id, userData)
  }
  
  /**
   * Deleta um usuário local e todos os seus dados relacionados
   */
  static async deleteLocalUser(id) {
    return await localDatabaseService.deleteLocalUser(id)
  }
  
  // ===== PREFERÊNCIAS DO USUÁRIO =====
  
  /**
   * Cria ou atualiza preferências do usuário
   */
  static async upsertUserPreferences(userId, preferences) {
    return await localDatabaseService.upsertUserPreferences(userId, preferences)
  }
  
  /**
   * Busca preferências do usuário
   */
  static async getUserPreferences(userId) {
    return await localDatabaseService.getUserPreferences(userId)
  }
  
  // ===== POSTS LOCAIS =====
  
  /**
   * Cria um novo post local
   */
  static async createLocalPost(postData) {
    return await localDatabaseService.createLocalPost(postData)
  }
  
  /**
   * Busca post por ID
   */
  static async getLocalPostById(id) {
    return await localDatabaseService.getLocalPostById(id)
  }
  
  /**
   * Busca todos os posts locais
   */
  static async getAllLocalPosts(limit = 50, offset = 0) {
    return await localDatabaseService.getAllLocalPosts(limit, offset)
  }
  
  /**
   * Busca posts por autor
   */
  static async getLocalPostsByAuthor(authorId, limit = 50, offset = 0) {
    return await localDatabaseService.getLocalPostsByAuthor(authorId, limit, offset)
  }
  
  /**
   * Atualiza um post local
   */
  static async updateLocalPost(id, postData) {
    return await localDatabaseService.updateLocalPost(id, postData)
  }
  
  /**
   * Deleta um post local
   */
  static async deleteLocalPost(id) {
    return await localDatabaseService.deleteLocalPost(id)
  }
  
  // ===== COMENTÁRIOS LOCAIS =====
  
  /**
   * Cria um novo comentário local
   */
  static async createLocalComment(commentData) {
    return await localDatabaseService.createLocalComment(commentData)
  }
  
  /**
   * Busca comentário por ID
   */
  static async getLocalCommentById(id) {
    return await localDatabaseService.getLocalCommentById(id)
  }
  
  /**
   * Busca comentários por post
   */
  static async getLocalCommentsByPost(postId, limit = 50, offset = 0) {
    return await localDatabaseService.getLocalCommentsByPost(postId, limit, offset)
  }
  
  /**
   * Atualiza um comentário local
   */
  static async updateLocalComment(id, commentData) {
    return await localDatabaseService.updateLocalComment(id, commentData)
  }
  
  /**
   * Deleta um comentário local
   */
  static async deleteLocalComment(id) {
    return await localDatabaseService.deleteLocalComment(id)
  }
  
  // ===== ATIVIDADES LOCAIS =====
  
  /**
   * Cria uma nova atividade local
   */
  static async createLocalActivity(activityData) {
    return await localDatabaseService.createLocalActivity(activityData)
  }
  
  /**
   * Busca atividade por ID
   */
  static async getLocalActivityById(id) {
    return await localDatabaseService.getLocalActivityById(id)
  }
  
  /**
   * Busca atividades por usuário
   */
  static async getLocalActivitiesByUser(userId, limit = 50, offset = 0) {
    return await localDatabaseService.getLocalActivitiesByUser(userId, limit, offset)
  }
  
  /**
   * Busca todas as atividades
   */
  static async getAllLocalActivities(limit = 100, offset = 0) {
    return await localDatabaseService.getAllLocalActivities(limit, offset)
  }
  
  /**
   * Deleta uma atividade local
   */
  static async deleteLocalActivity(id) {
    return await localDatabaseService.deleteLocalActivity(id)
  }
  
  // ===== CACHE DO BASE44 =====
  
  /**
   * Cria ou atualiza cache de dados do Base44
   */
  static async upsertBase44Cache(entityType, entityId, data, ttl = 3600) {
    return await localDatabaseService.upsertBase44Cache({
      entityType,
      entityId,
      data,
      ttl
    })
  }
  
  /**
   * Busca cache de dados do Base44
   */
  static async getBase44Cache(entityType, entityId) {
    return await localDatabaseService.getBase44Cache(entityType, entityId)
  }
  
  /**
   * Limpa cache expirado
   */
  static async cleanupExpiredCache() {
    return await localDatabaseService.cleanupExpiredCache()
  }
  
  // ===== MÉTODOS UTILITÁRIOS =====
  
  /**
   * Inicializa o serviço de banco de dados local
   */
  static async initialize() {
    return await localDatabaseService.initialize()
  }
  
  /**
   * Fecha a conexão com o banco de dados
   */
  static async close() {
    return await localDatabaseService.close()
  }
  
  /**
   * Verifica a saúde do banco de dados
   */
  static async healthCheck() {
    return await localDatabaseService.healthCheck()
  }
  
  /**
   * Obtém estatísticas do banco de dados
   */
  static async getDatabaseStats() {
    return await localDatabaseService.getDatabaseStats()
  }
  
  /**
   * Registra uma atividade no banco de dados local
   */
  static async logActivity(userId, type, description, metadata = {}) {
    try {
      return await localDatabaseService.createLocalActivity({
        userId,
        type,
        description,
        metadata
      })
    } catch (error) {
      console.error('Erro ao registrar atividade:', error)
      return null
    }
  }
}

export default LocalDatabaseService