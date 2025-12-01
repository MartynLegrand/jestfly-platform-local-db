// Teste do serviço de banco de dados local
import localDatabaseService from './src/lib/local-db.js'

async function testLocalDatabase() {
  console.log('🧪 Iniciando testes do banco de dados local...\n')

  try {
    // Inicializar o banco de dados
    console.log('📋 Inicializando banco de dados...')
    await localDatabaseService.initialize()
    console.log('✅ Banco de dados inicializado\n')

    // Testar criação de usuário
    console.log('👤 Testando criação de usuário...')
    const userData = {
      email: 'teste@exemplo.com',
      username: 'usuario_teste',
      base44Id: 'base44_123'
    }
    
    const user = await localDatabaseService.createLocalUser(userData)
    console.log('✅ Usuário criado:', {
      id: user.id,
      email: user.email,
      username: user.username,
      base44Id: user.base44Id
    })

    // Testar busca de usuário por email
    console.log('\n🔍 Testando busca de usuário por email...')
    const foundUser = await localDatabaseService.getLocalUserByEmail('teste@exemplo.com')
    console.log('✅ Usuário encontrado por email:', foundUser.username)

    // Testar preferências do usuário
    console.log('\n⚙️ Testando preferências do usuário...')
    const preferences = {
      theme: 'dark',
      language: 'pt-BR',
      notifications: true
    }
    
    const userPreferences = await localDatabaseService.upsertUserPreferences(user.id, preferences)
    console.log('✅ Preferências criadas:', {
      theme: userPreferences.theme,
      language: userPreferences.language,
      notifications: userPreferences.notifications
    })

    // Testar criação de post
    console.log('\n📝 Testando criação de post...')
    const postData = {
      title: 'Meu primeiro post',
      content: 'Este é o conteúdo do meu primeiro post no banco de dados local.',
      authorId: user.id,
      tags: ['teste', 'local', 'post']
    }
    
    const post = await localDatabaseService.createLocalPost(postData)
    console.log('✅ Post criado:', {
      id: post.id,
      title: post.title,
      author: post.authorUsername,
      tags: post.tags
    })

    // Testar criação de comentário
    console.log('\n💬 Testando criação de comentário...')
    const commentData = {
      content: 'Este é um comentário de teste!',
      authorId: user.id,
      postId: post.id
    }
    
    const comment = await localDatabaseService.createLocalComment(commentData)
    console.log('✅ Comentário criado:', {
      id: comment.id,
      content: comment.content,
      author: comment.authorUsername
    })

    // Testar criação de atividade
    console.log('\n📊 Testando criação de atividade...')
    const activityData = {
      type: 'POST_CREATED',
      description: 'Usuário criou um novo post',
      userId: user.id,
      metadata: { postId: post.id, title: post.title }
    }
    
    const activity = await localDatabaseService.createLocalActivity(activityData)
    console.log('✅ Atividade criada:', {
      id: activity.id,
      type: activity.type,
      description: activity.description,
      user: activity.userUsername
    })

    // Testar cache do Base44
    console.log('\n🗄️ Testando cache do Base44...')
    const cacheData = {
      entityType: 'USER',
      entityId: 'base44_user_123',
      data: { name: 'João Silva', email: 'joao@exemplo.com', profile: 'desenvolvedor' },
      ttl: 3600
    }
    
    const cached = await localDatabaseService.upsertBase44Cache(cacheData)
    console.log('✅ Cache criado:', {
      entityType: cached.entityType,
      entityId: cached.entityId,
      data: cached.data
    })

    // Testar busca de cache
    console.log('\n🔍 Testando busca de cache...')
    const foundCache = await localDatabaseService.getBase44Cache('USER', 'base44_user_123')
    console.log('✅ Cache encontrado:', foundCache ? 'Sim' : 'Não')

    // Testar estatísticas do banco de dados
    console.log('\n📈 Testando estatísticas do banco de dados...')
    const stats = await localDatabaseService.getDatabaseStats()
    console.log('✅ Estatísticas:', stats)

    // Testar health check
    console.log('\n🏥 Testando health check...')
    const health = await localDatabaseService.healthCheck()
    console.log('✅ Status de saúde:', health)

    // Testar busca de todos os dados
    console.log('\n📋 Testando busca de todos os dados...')
    const allUsers = await localDatabaseService.getAllLocalUsers()
    const allPosts = await localDatabaseService.getAllLocalPosts()
    const allActivities = await localDatabaseService.getAllLocalActivities()
    
    console.log('✅ Total de usuários:', allUsers.length)
    console.log('✅ Total de posts:', allPosts.length)
    console.log('✅ Total de atividades:', allActivities.length)

    // Testar atualização de dados
    console.log('\n✏️ Testando atualização de dados...')
    const updatedUser = await localDatabaseService.updateLocalUser(user.id, {
      username: 'usuario_atualizado'
    })
    console.log('✅ Usuário atualizado:', updatedUser.username)

    // Testar limpeza de cache
    console.log('\n🧹 Testando limpeza de cache...')
    const cleaned = await localDatabaseService.cleanupExpiredCache()
    console.log('✅ Registros de cache removidos:', cleaned)

    console.log('\n🎉 Todos os testes foram concluídos com sucesso!')

  } catch (error) {
    console.error('❌ Erro durante os testes:', error)
  } finally {
    // Fechar conexão
    console.log('\n🔒 Fechando conexão com o banco de dados...')
    await localDatabaseService.close()
    console.log('✅ Conexão fechada')
  }
}

// Executar testes se este arquivo for executado diretamente
if (import.meta.url === `file://${process.argv[1]}`) {
  testLocalDatabase()
}

export { testLocalDatabase }