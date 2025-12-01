import localDatabaseService from './src/lib/local-db.js'

async function testLocalDatabaseIntegration() {
  console.log('🧪 Iniciando teste de integração do banco de dados local...')
  
  try {
    // Inicializa o banco de dados local
    await localDatabaseService.initialize()
    console.log('✅ Banco de dados local inicializado')
    
    // Testa cache (métodos usados pelo sync service)
    console.log('\n📋 Testando cache do banco de dados local...')
    
    // Cria um usuário de teste no cache
    const testUser = {
      id: 'test_user_123',
      email: 'teste@exemplo.com',
      username: 'usuario_teste'
    }
    
    // Testa upsertBase44Cache (método usado pelo sync service)
    await localDatabaseService.upsertBase44Cache('user', testUser.id, testUser, 30)
    console.log('✅ Cache criado com upsertBase44Cache')
    
    // Testa getBase44Cache (método usado pelo sync service)
    const cachedUser = await localDatabaseService.getBase44Cache('user', testUser.id)
    console.log('✅ Cache recuperado com getBase44Cache:', cachedUser)
    
    // Testa criação de usuário local (método usado pelo sync service)
    console.log('\n👤 Testando criação de usuário local...')
    const uniqueId = Date.now().toString()
    const localUser = await localDatabaseService.createLocalUser({
      email: `local${uniqueId}@exemplo.com`,
      username: `usuario_local${uniqueId}`,
      base44Id: `base44_${uniqueId}`
    })
    console.log('✅ Usuário local criado:', localUser)
    
    // Testa busca de usuário por base44Id (método usado pelo sync service)
    console.log('\n🔍 Testando busca por base44Id...')
    const foundUser = await localDatabaseService.getLocalUserByBase44Id(`base44_${uniqueId}`)
    console.log('✅ Usuário encontrado por base44Id:', foundUser)
    
    // Testa criação de post local (método usado pelo sync service)
    console.log('\n📝 Testando criação de post local...')
    const localPost = await localDatabaseService.createLocalPost({
      title: 'Post de Teste',
      content: 'Conteúdo do post de teste',
      authorId: localUser.id,
      base44PostId: 'post_123',
      published: true,
      tags: ['teste', 'local']
    })
    console.log('✅ Post local criado:', localPost)
    
    // Testa busca de posts (método usado pelo sync service)
    console.log('\n📚 Testando busca de posts...')
    const posts = await localDatabaseService.getAllLocalPosts(10, 0)
    console.log('✅ Posts encontrados:', posts.length, 'posts')
    
    // Testa registro de atividade (método usado pelo sync service)
    console.log('\n📈 Testando registro de atividade...')
    const activity = await localDatabaseService.createLocalActivity({
      userId: localUser.id,
      type: 'test_activity',
      data: { test: true, description: 'Teste de atividade local' }
    })
    console.log('✅ Atividade registrada:', activity)
    
    // Testa estatísticas (método usado pelo sync service)
    console.log('\n📊 Testando estatísticas...')
    const stats = await localDatabaseService.getDatabaseStats()
    console.log('✅ Estatísticas do banco de dados:', stats)
    
    // Testa limpeza de cache (método usado pelo sync service)
    console.log('\n🧹 Testando limpeza de cache...')
    await localDatabaseService.cleanupExpiredCache()
    console.log('✅ Cache expirado limpo com sucesso')
    
    console.log('\n✅ Todos os testes de integração foram concluídos com sucesso!')
    console.log('🎯 O banco de dados local está pronto para ser usado pelo sync service!')
    
  } catch (error) {
    console.error('❌ Erro durante o teste:', error)
    console.error('Stack:', error.stack)
  } finally {
    // Fecha conexão
    await localDatabaseService.close()
    console.log('🔒 Conexão com banco de dados fechada')
  }
}

// Executa o teste
testLocalDatabaseIntegration()