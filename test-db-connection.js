// Teste simples de conexão com o banco de dados SQLite
import Database from 'better-sqlite3'
import fs from 'fs'
import path from 'path'

const dbPath = path.join(process.cwd(), 'dev.db')

console.log('🧪 Testando conexão com o banco de dados SQLite...')
console.log(`📁 Caminho do banco: ${dbPath}`)

try {
  // Verificar se o arquivo do banco existe
  if (fs.existsSync(dbPath)) {
    console.log('✅ Arquivo do banco de dados encontrado')
    
    // Testar conexão com better-sqlite3
    const db = new Database(dbPath)
    
    // Executar uma query simples
    const result = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()
    console.log('✅ Conexão estabelecida com sucesso!')
    console.log('📊 Tabelas encontradas:', result.map(row => row.name))
    
    db.close()
    console.log('\n🎉 Teste de conexão concluído com sucesso!')
  } else {
    console.log('❌ Arquivo do banco de dados não encontrado')
  }
} catch (error) {
  console.error('❌ Erro durante o teste:', error.message)
}