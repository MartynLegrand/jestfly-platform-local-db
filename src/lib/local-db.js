// Serviço de banco de dados local usando better-sqlite3
import Database from 'better-sqlite3'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Caminho do banco de dados
const DB_PATH = path.join(process.cwd(), 'dev.db')

// Classe principal do serviço de banco de dados local
export class LocalDatabaseService {
  constructor() {
    this.db = null
    this.initialized = false
  }

  // Inicializar conexão com o banco de dados
  async initialize() {
    try {
      this.db = new Database(DB_PATH, { verbose: console.log })
      this.initialized = true
      console.log('✅ Banco de dados local inicializado com sucesso')
      return true
    } catch (error) {
      console.error('❌ Erro ao inicializar banco de dados:', error)
      throw error
    }
  }

  // Fechar conexão com o banco de dados
  async close() {
    if (this.db) {
      this.db.close()
      this.initialized = false
      console.log('🔒 Conexão com banco de dados fechada')
    }
  }

  // Verificar se o banco está inicializado
  ensureInitialized() {
    if (!this.initialized || !this.db) {
      throw new Error('Banco de dados não inicializado. Execute initialize() primeiro.')
    }
  }

  // ===== USUÁRIOS LOCAIS =====

  // Criar usuário local
  async createLocalUser(data) {
    this.ensureInitialized()
    
    const { email, username, base44Id } = data
    const now = new Date().toISOString()
    
    const stmt = this.db.prepare(`
      INSERT INTO local_users (id, email, username, base44Id, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    
    const id = this.generateId()
    stmt.run(id, email, username, base44Id, now, now)
    
    return this.getLocalUserById(id)
  }

  // Buscar usuário local por ID
  async getLocalUserById(id) {
    this.ensureInitialized()
    
    const stmt = this.db.prepare('SELECT * FROM local_users WHERE id = ?')
    return stmt.get(id)
  }

  // Buscar usuário local por email
  async getLocalUserByEmail(email) {
    this.ensureInitialized()
    
    const stmt = this.db.prepare('SELECT * FROM local_users WHERE email = ?')
    return stmt.get(email)
  }

  // Buscar usuário local por Base44 ID
  async getLocalUserByBase44Id(base44Id) {
    this.ensureInitialized()
    
    const stmt = this.db.prepare('SELECT * FROM local_users WHERE base44Id = ?')
    return stmt.get(base44Id)
  }

  // Buscar todos os usuários locais
  async getAllLocalUsers() {
    this.ensureInitialized()
    
    const stmt = this.db.prepare('SELECT * FROM local_users ORDER BY createdAt DESC')
    return stmt.all()
  }

  // Atualizar usuário local
  async updateLocalUser(id, data) {
    this.ensureInitialized()
    
    const { email, username, base44Id } = data
    const now = new Date().toISOString()
    
    const stmt = this.db.prepare(`
      UPDATE local_users 
      SET email = ?, username = ?, base44Id = ?, updatedAt = ?
      WHERE id = ?
    `)
    
    const result = stmt.run(email, username, base44Id, now, id)
    
    if (result.changes === 0) {
      throw new Error('Usuário não encontrado')
    }
    
    return this.getLocalUserById(id)
  }

  // Deletar usuário local
  async deleteLocalUser(id) {
    this.ensureInitialized()
    
    // Deletar preferências do usuário
    this.db.prepare('DELETE FROM user_preferences WHERE userId = ?').run(id)
    
    // Deletar posts do usuário
    this.db.prepare('DELETE FROM local_posts WHERE authorId = ?').run(id)
    
    // Deletar comentários do usuário
    this.db.prepare('DELETE FROM local_comments WHERE authorId = ?').run(id)
    
    // Deletar atividades do usuário
    this.db.prepare('DELETE FROM local_activities WHERE userId = ?').run(id)
    
    // Deletar usuário
    const stmt = this.db.prepare('DELETE FROM local_users WHERE id = ?')
    const result = stmt.run(id)
    
    return result.changes > 0
  }

  // ===== PREFERÊNCIAS DO USUÁRIO =====

  // Criar ou atualizar preferências do usuário
  async upsertUserPreferences(userId, preferences) {
    this.ensureInitialized()
    
    const existing = await this.getUserPreferences(userId)
    const now = new Date().toISOString()
    
    if (existing) {
      const stmt = this.db.prepare(`
        UPDATE user_preferences 
        SET theme = ?, language = ?, notifications = ?, updatedAt = ?
        WHERE userId = ?
      `)
      stmt.run(
        preferences.theme || existing.theme,
        preferences.language || existing.language,
        preferences.notifications !== undefined ? preferences.notifications : existing.notifications,
        now,
        userId
      )
    } else {
      const stmt = this.db.prepare(`
        INSERT INTO user_preferences (id, userId, theme, language, notifications, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      const id = this.generateId()
      stmt.run(
        id,
        userId,
        preferences.theme || 'light',
        preferences.language || 'pt-BR',
        preferences.notifications !== undefined ? preferences.notifications : true,
        now,
        now
      )
    }
    
    return this.getUserPreferences(userId)
  }

  // Buscar preferências do usuário
  async getUserPreferences(userId) {
    this.ensureInitialized()
    
    const stmt = this.db.prepare('SELECT * FROM user_preferences WHERE userId = ?')
    return stmt.get(userId)
  }

  // ===== POSTS LOCAIS =====

  // Criar post local
  async createLocalPost(data) {
    this.ensureInitialized()
    
    const { title, content, authorId, tags } = data
    const now = new Date().toISOString()
    
    const stmt = this.db.prepare(`
      INSERT INTO local_posts (id, title, content, authorId, tags, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    
    const id = this.generateId()
    const tagsJson = tags ? JSON.stringify(tags) : null
    stmt.run(id, title, content, authorId, tagsJson, now, now)
    
    return this.getLocalPostById(id)
  }

  // Buscar post por ID
  async getLocalPostById(id) {
    this.ensureInitialized()
    
    const stmt = this.db.prepare(`
      SELECT p.*, u.username as authorUsername, u.email as authorEmail
      FROM local_posts p
      JOIN local_users u ON p.authorId = u.id
      WHERE p.id = ?
    `)
    return stmt.get(id)
  }

  // Buscar todos os posts
  async getAllLocalPosts(limit = 50, offset = 0) {
    this.ensureInitialized()
    
    const stmt = this.db.prepare(`
      SELECT p.*, u.username as authorUsername, u.email as authorEmail
      FROM local_posts p
      JOIN local_users u ON p.authorId = u.id
      ORDER BY p.createdAt DESC
      LIMIT ? OFFSET ?
    `)
    return stmt.all(limit, offset)
  }

  // Buscar posts por autor
  async getLocalPostsByAuthor(authorId, limit = 50, offset = 0) {
    this.ensureInitialized()
    
    const stmt = this.db.prepare(`
      SELECT p.*, u.username as authorUsername, u.email as authorEmail
      FROM local_posts p
      JOIN local_users u ON p.authorId = u.id
      WHERE p.authorId = ?
      ORDER BY p.createdAt DESC
      LIMIT ? OFFSET ?
    `)
    return stmt.all(authorId, limit, offset)
  }

  // Atualizar post
  async updateLocalPost(id, data) {
    this.ensureInitialized()
    
    const { title, content, tags } = data
    const now = new Date().toISOString()
    
    const stmt = this.db.prepare(`
      UPDATE local_posts 
      SET title = ?, content = ?, tags = ?, updatedAt = ?
      WHERE id = ?
    `)
    
    const tagsJson = tags ? JSON.stringify(tags) : null
    const result = stmt.run(title, content, tagsJson, now, id)
    
    if (result.changes === 0) {
      throw new Error('Post não encontrado')
    }
    
    return this.getLocalPostById(id)
  }

  // Deletar post
  async deleteLocalPost(id) {
    this.ensureInitialized()
    
    // Deletar comentários do post
    this.db.prepare('DELETE FROM local_comments WHERE postId = ?').run(id)
    
    // Deletar post
    const stmt = this.db.prepare('DELETE FROM local_posts WHERE id = ?')
    const result = stmt.run(id)
    
    return result.changes > 0
  }

  // ===== COMENTÁRIOS LOCAIS =====

  // Criar comentário local
  async createLocalComment(data) {
    this.ensureInitialized()
    
    const { content, authorId, postId } = data
    const now = new Date().toISOString()
    
    const stmt = this.db.prepare(`
      INSERT INTO local_comments (id, content, authorId, postId, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    
    const id = this.generateId()
    stmt.run(id, content, authorId, postId, now, now)
    
    return this.getLocalCommentById(id)
  }

  // Buscar comentário por ID
  async getLocalCommentById(id) {
    this.ensureInitialized()
    
    const stmt = this.db.prepare(`
      SELECT c.*, u.username as authorUsername, u.email as authorEmail
      FROM local_comments c
      JOIN local_users u ON c.authorId = u.id
      WHERE c.id = ?
    `)
    return stmt.get(id)
  }

  // Buscar comentários por post
  async getLocalCommentsByPost(postId, limit = 50, offset = 0) {
    this.ensureInitialized()
    
    const stmt = this.db.prepare(`
      SELECT c.*, u.username as authorUsername, u.email as authorEmail
      FROM local_comments c
      JOIN local_users u ON c.authorId = u.id
      WHERE c.postId = ?
      ORDER BY c.createdAt DESC
      LIMIT ? OFFSET ?
    `)
    return stmt.all(postId, limit, offset)
  }

  // Atualizar comentário
  async updateLocalComment(id, data) {
    this.ensureInitialized()
    
    const { content } = data
    const now = new Date().toISOString()
    
    const stmt = this.db.prepare(`
      UPDATE local_comments 
      SET content = ?, updatedAt = ?
      WHERE id = ?
    `)
    
    const result = stmt.run(content, now, id)
    
    if (result.changes === 0) {
      throw new Error('Comentário não encontrado')
    }
    
    return this.getLocalCommentById(id)
  }

  // Deletar comentário
  async deleteLocalComment(id) {
    this.ensureInitialized()
    
    const stmt = this.db.prepare('DELETE FROM local_comments WHERE id = ?')
    const result = stmt.run(id)
    
    return result.changes > 0
  }

  // ===== ATIVIDADES LOCAIS =====

  // Criar atividade local
  async createLocalActivity(data) {
    this.ensureInitialized()
    
    const { type, userId, data: activityData, ipAddress, userAgent } = data
    const now = new Date().toISOString()
    
    const stmt = this.db.prepare(`
      INSERT INTO local_activities (id, type, data, userId, ipAddress, userAgent, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    
    const id = this.generateId()
    const dataJson = activityData ? JSON.stringify(activityData) : null
    stmt.run(id, type, dataJson, userId, ipAddress || null, userAgent || null, now)
    
    return this.getLocalActivityById(id)
  }

  // Buscar atividade por ID
  async getLocalActivityById(id) {
    this.ensureInitialized()
    
    const stmt = this.db.prepare(`
      SELECT a.*, u.username as userUsername, u.email as userEmail
      FROM local_activities a
      JOIN local_users u ON a.userId = u.id
      WHERE a.id = ?
    `)
    return stmt.get(id)
  }

  // Buscar atividades por usuário
  async getLocalActivitiesByUser(userId, limit = 50, offset = 0) {
    this.ensureInitialized()
    
    const stmt = this.db.prepare(`
      SELECT a.*, u.username as userUsername, u.email as userEmail
      FROM local_activities a
      JOIN local_users u ON a.userId = u.id
      WHERE a.userId = ?
      ORDER BY a.createdAt DESC
      LIMIT ? OFFSET ?
    `)
    return stmt.all(userId, limit, offset)
  }

  // Buscar todas as atividades
  async getAllLocalActivities(limit = 100, offset = 0) {
    this.ensureInitialized()
    
    const stmt = this.db.prepare(`
      SELECT a.*, u.username as userUsername, u.email as userEmail
      FROM local_activities a
      JOIN local_users u ON a.userId = u.id
      ORDER BY a.createdAt DESC
      LIMIT ? OFFSET ?
    `)
    return stmt.all(limit, offset)
  }

  // Deletar atividade
  async deleteLocalActivity(id) {
    this.ensureInitialized()
    
    const stmt = this.db.prepare('DELETE FROM local_activities WHERE id = ?')
    const result = stmt.run(id)
    
    return result.changes > 0
  }

  // ===== CACHE DO BASE44 =====

  // Criar ou atualizar cache do Base44
  async upsertBase44Cache(entityType, entityId, entityData, ttl = 3600) {
    this.ensureInitialized()
    
    const now = new Date().toISOString()
    const expiresAt = new Date(Date.now() + ttl * 1000).toISOString()
    
    const existing = await this.getBase44Cache(entityType, entityId)
    
    if (existing) {
      const stmt = this.db.prepare(`
        UPDATE base44_cache 
        SET data = ?, expiresAt = ?, updatedAt = ?
        WHERE entityType = ? AND entityId = ?
      `)
      stmt.run(JSON.stringify(entityData), expiresAt, now, entityType, entityId)
    } else {
      const stmt = this.db.prepare(`
        INSERT INTO base44_cache (id, entityType, entityId, data, expiresAt, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      const id = this.generateId()
      stmt.run(id, entityType, entityId, JSON.stringify(entityData), expiresAt, now, now)
    }
    
    return this.getBase44Cache(entityType, entityId)
  }

  // Buscar cache do Base44
  async getBase44Cache(entityType, entityId) {
    this.ensureInitialized()
    
    const stmt = this.db.prepare(`
      SELECT * FROM base44_cache 
      WHERE entityType = ? AND entityId = ? AND expiresAt > datetime('now')
    `)
    const result = stmt.get(entityType, entityId)
    
    if (result) {
      return {
        ...result,
        data: JSON.parse(result.data)
      }
    }
    
    return null
  }

  // Limpar cache expirado
  async cleanupExpiredCache() {
    this.ensureInitialized()
    
    const stmt = this.db.prepare('DELETE FROM base44_cache WHERE expiresAt <= datetime(\'now\')')
    const result = stmt.run()
    
    console.log(`🧹 Cache limpo: ${result.changes} registros removidos`)
    return result.changes
  }

  // ===== MÉTODOS UTILITÁRIOS =====

  // Gerar ID único (simula CUID)
  generateId() {
    return 'local_' + Date.now().toString(36) + Math.random().toString(36).substr(2)
  }

  // Estatísticas do banco de dados
  async getDatabaseStats() {
    this.ensureInitialized()
    
    const stats = {}
    const tables = ['local_users', 'user_preferences', 'local_posts', 'local_comments', 'local_activities', 'base44_cache']
    
    for (const table of tables) {
      const stmt = this.db.prepare(`SELECT COUNT(*) as count FROM ${table}`)
      const result = stmt.get()
      stats[table] = result.count
    }
    
    return stats
  }

  // Verificar saúde do banco de dados
  async healthCheck() {
    try {
      this.ensureInitialized()
      
      const stmt = this.db.prepare("SELECT name FROM sqlite_master WHERE type='table'")
      const tables = stmt.all()
      
      return {
        status: 'healthy',
        tables: tables.length,
        timestamp: new Date().toISOString()
      }
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message,
        timestamp: new Date().toISOString()
      }
    }
  }
}

// Exportar instância singleton
const localDatabaseService = new LocalDatabaseService()
export default localDatabaseService