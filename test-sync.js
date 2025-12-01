import localDatabaseService from './src/lib/local-db.js'
import SyncService from './src/api/syncService.js'

async function testSyncService() {
  console.log('🧪 Iniciando teste do serviço de sincronização...')
  
  try {
    // Inicializa o banco de dados local
    await localDatabaseService.initialize()
    console.log('✅ Banco de dados local inicializado')
    
    // Testa cache do sync service
    console.log('\n📋 Testando cache do sync service...')
    
    // Cria um usuário de teste no cache
    const testUser = {
      id: 'test_user_123',
      email: 'teste@exemplo.com',
      username: 'usuario_teste'
    }
    
    // Testa upsertBase44Cache
    await localDatabaseService.upsertBase44Cache('user', testUser.id, testUser, 30)
    console.log('✅ Cache criado com sucesso')
    
    // Testa getBase44Cache
    const cachedUser = await localDatabaseService.getBase44Cache('user', testUser.id)
    console.log('✅ Cache recuperado:', cachedUser)
    
    // Testa criação de usuário local
    console.log('\n👤 Testando criação de usuário local...')
    const localUser = await localDatabaseService.createLocalUser({
      email: 'local@exemplo.com',
      username: 'usuario_local',
      base44Id: 'base44_456'
    })
    console.log('✅ Usuário local criado:', localUser)
    
    // Testa busca de usuário por base44Id
    console.log('\n🔍 Testando busca por base44Id...')
    const foundUser = await localDatabaseService.getLocalUserByBase44Id('base44_456')
    console.log('✅ Usuário encontrado:', foundUser)
    
    // Testa estatísticas
    console.log('\n📊 Testando estatísticas...')
    const stats = await localDatabaseService.getStats()
    console.log('✅ Estatísticas:', stats)
    
    // Testa limpeza de cache
    console.log('\n🧹 Testando limpeza de cache...')
    const cleaned = await localDatabaseService.cleanExpiredCache()
    console.log(`✅ ${cleaned} entradas de cache removidas`)
    
    console.log('\n✅ Todos os testes do sync service foram concluídos com sucesso!')
    
  } catch (error) {
    console.error('❌ Erro durante o teste:', error)
  } finally {
    // Fecha conexão
    await localDatabaseService.close()
    console.log('🔒 Conexão com banco de dados fechada')
  }
}

// Executa o teste
testSyncService()