// Teste simples do serviço de banco de dados local
import localDatabaseService from './src/lib/local-db.js'

console.log('🚀 Iniciando teste simples...')

try {
  // Inicializar o banco de dados
  console.log('📋 Inicializando banco de dados...')
  await localDatabaseService.initialize()
  console.log('✅ Banco de dados inicializado')

  // Testar criação de usuário
  console.log('👤 Criando usuário de teste...')
  const user = await localDatabaseService.createLocalUser({
    email: 'teste@exemplo.com',
    username: 'usuario_teste',
    base44Id: 'base44_123'
  })
  console.log('✅ Usuário criado com ID:', user.id)

  // Testar busca de usuário
  console.log('🔍 Buscando usuário...')
  const foundUser = await localDatabaseService.getLocalUserById(user.id)
  console.log('✅ Usuário encontrado:', foundUser.username)

  // Estatísticas
  console.log('📊 Verificando estatísticas...')
  const stats = await localDatabaseService.getDatabaseStats()
  console.log('✅ Estatísticas:', stats)

  console.log('🎉 Teste concluído com sucesso!')

} catch (error) {
  console.error('❌ Erro:', error.message)
} finally {
  await localDatabaseService.close()
  console.log('🔒 Conexão fechada')
}