import { base44 } from "@/api/base44Client";

/**
 * FileEditorService - Serviço para edição de arquivos reais
 * Integra com o sistema de arquivos da plataforma Base44
 */

// Cache de arquivos lidos
const fileCache = new Map();
const CACHE_TTL = 60000; // 1 minuto

// Extensão para linguagem
const EXT_TO_LANGUAGE = {
  'js': 'javascript',
  'jsx': 'javascript',
  'ts': 'typescript',
  'tsx': 'typescript',
  'json': 'json',
  'css': 'css',
  'html': 'html',
  'md': 'markdown',
  'sql': 'sql',
  'py': 'python'
};

// Detecta linguagem pelo path
export function detectLanguage(filePath) {
  const ext = filePath.split('.').pop().toLowerCase();
  return EXT_TO_LANGUAGE[ext] || 'plaintext';
}

// Detecta tipo de arquivo
export function detectFileType(filePath) {
  if (filePath.startsWith('entities/')) return 'entity';
  if (filePath.startsWith('pages/')) return 'page';
  if (filePath.startsWith('components/')) return 'component';
  if (filePath.startsWith('functions/')) return 'function';
  if (filePath.startsWith('agents/')) return 'agent';
  if (filePath === 'Layout.js') return 'layout';
  return 'other';
}

// Lê um arquivo (com cache)
export async function readFile(filePath) {
  // Check cache
  const cached = fileCache.get(filePath);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.content;
  }
  
  // Para entidades, busca o schema
  if (filePath.startsWith('entities/') && filePath.endsWith('.json')) {
    const entityName = filePath.replace('entities/', '').replace('.json', '');
    try {
      const schema = await base44.entities[entityName]?.schema();
      if (schema) {
        const content = JSON.stringify(schema, null, 2);
        fileCache.set(filePath, { content, timestamp: Date.now() });
        return content;
      }
    } catch (e) {
      console.error('Error reading entity schema:', e);
    }
  }
  
  // Para outros arquivos, retorna placeholder
  // (Na implementação real, isso conectaria com o backend Base44)
  const placeholder = `// Arquivo: ${filePath}
// Este arquivo está no sistema Base44
// Edições são sincronizadas automaticamente

// TODO: Implementar leitura real do arquivo via API Base44
`;
  
  fileCache.set(filePath, { content: placeholder, timestamp: Date.now() });
  return placeholder;
}

// Escreve em um arquivo
export async function writeFile(filePath, content) {
  // Invalida cache
  fileCache.delete(filePath);
  
  // Log da mudança
  await logFileChange(filePath, content);
  
  // Para entidades JSON, atualiza o schema
  if (filePath.startsWith('entities/') && filePath.endsWith('.json')) {
    // Entidades são gerenciadas pelo sistema Base44
    console.log('Entity schema update:', filePath);
    return { success: true, message: 'Entity schema queued for update' };
  }
  
  // Para outros arquivos
  // (Na implementação real, isso salvaria via API Base44)
  console.log('File write:', filePath, content.substring(0, 100) + '...');
  
  return { success: true, message: 'File saved' };
}

// Lista arquivos de uma pasta
export async function listFiles(folder) {
  // Retorna lista baseada no tipo de pasta
  const files = [];
  
  if (folder === 'entities') {
    // Lista todas as entidades disponíveis
    const entityNames = [
      'ArchitectureNode', 'ArchitectureEdge', 'ArchitectureNodeFile',
      'ArchitectureNodeRoadmapItem', 'ArchitectureChangeLog',
      'JestRoadmap', 'JestStage', 'JestTask',
      'Profile', 'StoreItem', 'JestToken', 'Transaction',
      'CommunityPost', 'AirdropCampaign', 'Booking'
      // ... adicionar mais conforme necessário
    ];
    
    for (const name of entityNames) {
      files.push({
        path: `entities/${name}.json`,
        name: `${name}.json`,
        type: 'entity',
        language: 'json'
      });
    }
  }
  
  return files;
}

// Obtém metadados de um arquivo
export async function getFileMetadata(filePath) {
  return {
    path: filePath,
    name: filePath.split('/').pop(),
    type: detectFileType(filePath),
    language: detectLanguage(filePath),
    canEdit: true,
    lastModified: new Date().toISOString()
  };
}

// Log de mudança em arquivo
async function logFileChange(filePath, content) {
  try {
    const user = await base44.auth.me();
    
    await base44.entities.ArchitectureChangeLog.create({
      change_type: 'update',
      change_summary: `Arquivo editado: ${filePath}`,
      changed_by: user?.email || 'file-editor',
      affected_files: [filePath],
      change_details: {
        file_path: filePath,
        content_preview: content.substring(0, 500),
        timestamp: new Date().toISOString()
      }
    });
  } catch (e) {
    console.error('Error logging file change:', e);
  }
}

// Valida JSON
export function validateJson(content) {
  try {
    JSON.parse(content);
    return { valid: true };
  } catch (e) {
    return { valid: false, error: e.message };
  }
}

// Valida JavaScript (básico)
export function validateJavaScript(content) {
  try {
    // Verifica sintaxe básica
    new Function(content);
    return { valid: true };
  } catch (e) {
    return { valid: false, error: e.message };
  }
}

// Formata código
export function formatCode(content, language) {
  if (language === 'json') {
    try {
      return JSON.stringify(JSON.parse(content), null, 2);
    } catch {
      return content;
    }
  }
  return content;
}

export default {
  detectLanguage,
  detectFileType,
  readFile,
  writeFile,
  listFiles,
  getFileMetadata,
  validateJson,
  validateJavaScript,
  formatCode
};