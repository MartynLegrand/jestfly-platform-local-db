import { base44 } from "@/api/base44Client";

/**
 * ArchitectureSyncService - Sincroniza arquitetura com codebase real
 * Escaneia entities, pages, components, functions e cria nodes automaticamente
 */

// Mapeamento de pasta para tipo de node
const PATH_TYPE_MAP = {
  'entities/': 'entity',
  'pages/': 'ui_screen',
  'components/': 'ui_component',
  'functions/': 'service',
  'agents/': 'integration',
  'Layout.js': 'ui_component'
};

// Mapeamento de pasta para categoria
const PATH_CATEGORY_MAP = {
  'entities/': 'data',
  'pages/': 'frontend',
  'components/': 'frontend',
  'functions/': 'backend',
  'agents/': 'integrations'
};

// Detecta domínio pelo nome do arquivo
const DOMAIN_PATTERNS = {
  'Fan': 'fan',
  'Artist': 'artist',
  'Admin': 'admin',
  'Staff': 'staff',
  'Public': 'public',
  'Store': 'store',
  'NFT': 'nft',
  'Community': 'community',
  'Booking': 'bookings',
  'Planner': 'planner',
  'Radio': 'radio',
  'Live': 'live',
  'Airdrop': 'airdrop',
  'Gamification': 'gamification',
  'Wallet': 'wallet'
};

// Detecta o domínio baseado no nome do arquivo
function detectDomain(fileName) {
  for (const [pattern, domain] of Object.entries(DOMAIN_PATTERNS)) {
    if (fileName.includes(pattern)) {
      return domain;
    }
  }
  return 'core';
}

// Gera slug único
function generateSlug(name) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// Determina o nível hierárquico
function determineLevel(type, filePath) {
  if (type === 'product') return 0;
  if (type === 'domain') return 1;
  if (type === 'module') return 2;
  if (type === 'ui_screen' || type === 'entity') return 3;
  if (type === 'ui_component' || type === 'service') return 4;
  return 3;
}

// Analisa imports de um arquivo para detectar dependências
export function parseImports(content) {
  const imports = [];
  const importRegex = /import\s+.*?from\s+['"]([^'"]+)['"]/g;
  let match;
  
  while ((match = importRegex.exec(content)) !== null) {
    const path = match[1];
    imports.push({
      path,
      isLocal: path.startsWith('.') || path.startsWith('@/'),
      isComponent: path.includes('/components/'),
      isEntity: path.includes('base44') && content.includes('.entities.'),
      isPage: path.includes('/pages/')
    });
  }
  
  return imports;
}

// Detecta entidades usadas no arquivo
export function detectEntitiesUsed(content) {
  const entities = [];
  const entityRegex = /base44\.entities\.(\w+)/g;
  let match;
  
  while ((match = entityRegex.exec(content)) !== null) {
    if (!entities.includes(match[1])) {
      entities.push(match[1]);
    }
  }
  
  return entities;
}

// Detecta componentes importados
export function detectComponentsUsed(content) {
  const components = [];
  const componentRegex = /import\s+(?:\{[^}]+\}|\w+)\s+from\s+['"]@\/components\/([^'"]+)['"]/g;
  let match;
  
  while ((match = componentRegex.exec(content)) !== null) {
    components.push(match[1]);
  }
  
  return components;
}

// Cria ou atualiza um node baseado em arquivo
export async function syncFileToNode(filePath, fileType, existingNodes = []) {
  const fileName = filePath.split('/').pop().replace(/\.(js|jsx|json|ts|tsx)$/, '');
  const slug = generateSlug(fileName);
  
  // Verifica se já existe
  const existing = existingNodes.find(n => 
    n.slug === slug || 
    n.config_payload?.file_path === filePath
  );
  
  if (existing) {
    // Atualiza config_payload se necessário
    if (!existing.config_payload?.file_path) {
      await base44.entities.ArchitectureNode.update(existing.id, {
        config_payload: {
          ...existing.config_payload,
          file_path: filePath
        }
      });
    }
    return existing;
  }
  
  // Determina tipo baseado no path
  let type = 'other';
  for (const [pathPrefix, nodeType] of Object.entries(PATH_TYPE_MAP)) {
    if (filePath.startsWith(pathPrefix)) {
      type = nodeType;
      break;
    }
  }
  
  const domain = detectDomain(fileName);
  const level = determineLevel(type, filePath);
  
  // Cria o node
  const node = await base44.entities.ArchitectureNode.create({
    name: fileName,
    slug,
    type,
    level,
    short_label: fileName.length > 15 ? fileName.substring(0, 12) + '...' : fileName,
    health_status: 'operational',
    status: 'active',
    is_active: true,
    completion_score: 100,
    config_payload: {
      file_path: filePath,
      file_type: fileType,
      domain,
      component_name: type === 'ui_component' || type === 'ui_screen' ? fileName : undefined,
      entity_name: type === 'entity' ? fileName : undefined
    },
    position_x: 100 + Math.random() * 500,
    position_y: 100 + Math.random() * 500
  });
  
  return node;
}

// Cria conexão entre nodes baseado em dependências
export async function createDependencyEdge(fromNodeId, toNodeId, relationType, existingEdges = []) {
  // Verifica se já existe
  const existing = existingEdges.find(e => 
    e.from_node_id === fromNodeId && 
    e.to_node_id === toNodeId
  );
  
  if (existing) return existing;
  
  // Cria a edge
  const edge = await base44.entities.ArchitectureEdge.create({
    from_node_id: fromNodeId,
    to_node_id: toNodeId,
    relation_type: relationType,
    criticality: 'medium',
    status: 'active',
    is_active: true,
    label: relationType === 'imports' ? 'importa' : 
           relationType === 'data_flow' ? 'usa dados de' :
           relationType === 'renders' ? 'renderiza' : ''
  });
  
  return edge;
}

// Sincroniza dependências de um node
export async function syncNodeDependencies(node, fileContent, allNodes, existingEdges) {
  const edges = [];
  
  // Detecta entidades usadas
  const entitiesUsed = detectEntitiesUsed(fileContent);
  for (const entityName of entitiesUsed) {
    const entityNode = allNodes.find(n => 
      n.type === 'entity' && 
      (n.name === entityName || n.config_payload?.entity_name === entityName)
    );
    
    if (entityNode && entityNode.id !== node.id) {
      const edge = await createDependencyEdge(node.id, entityNode.id, 'data_flow', existingEdges);
      edges.push(edge);
    }
  }
  
  // Detecta componentes importados
  const componentsUsed = detectComponentsUsed(fileContent);
  for (const componentPath of componentsUsed) {
    const componentName = componentPath.split('/').pop();
    const componentNode = allNodes.find(n => 
      n.type === 'ui_component' && 
      (n.name === componentName || n.config_payload?.component_name === componentName)
    );
    
    if (componentNode && componentNode.id !== node.id) {
      const edge = await createDependencyEdge(node.id, componentNode.id, 'imports', existingEdges);
      edges.push(edge);
    }
  }
  
  return edges;
}

// Sincroniza toda a arquitetura
export async function syncFullArchitecture(fileList) {
  const results = {
    nodesCreated: 0,
    nodesUpdated: 0,
    edgesCreated: 0,
    errors: []
  };
  
  try {
    // Busca nodes existentes
    const existingNodes = await base44.entities.ArchitectureNode.filter({ is_active: true });
    const existingEdges = await base44.entities.ArchitectureEdge.list();
    
    // Processa cada arquivo
    for (const file of fileList) {
      try {
        const node = await syncFileToNode(file.path, file.type, existingNodes);
        if (!existingNodes.find(n => n.id === node.id)) {
          results.nodesCreated++;
          existingNodes.push(node);
        } else {
          results.nodesUpdated++;
        }
      } catch (e) {
        results.errors.push({ file: file.path, error: e.message });
      }
    }
    
    return results;
  } catch (e) {
    results.errors.push({ error: e.message });
    return results;
  }
}

// Cria estrutura hierárquica inicial (Product -> Domains -> Modules)
export async function createBaseHierarchy() {
  const existingNodes = await base44.entities.ArchitectureNode.filter({ is_active: true });
  
  // Product root
  let productNode = existingNodes.find(n => n.type === 'product');
  if (!productNode) {
    productNode = await base44.entities.ArchitectureNode.create({
      name: 'Jestfly Platform',
      slug: 'jestfly-platform',
      type: 'product',
      level: 0,
      short_label: 'Jestfly',
      health_status: 'operational',
      status: 'active',
      is_active: true,
      completion_score: 0,
      position_x: 600,
      position_y: 50,
      description_simple: 'Plataforma completa para artistas e fãs',
      business_purpose: 'Conectar artistas e fãs através de NFTs, comunidade e gamificação',
      config_payload: {}
    });
  }
  
  // Domains
  const domains = [
    { name: 'Fan Domain', slug: 'fan-domain', desc: 'Experiência do fã', x: 200, y: 200 },
    { name: 'Artist Domain', slug: 'artist-domain', desc: 'Ferramentas do artista', x: 500, y: 200 },
    { name: 'Admin Domain', slug: 'admin-domain', desc: 'Administração da plataforma', x: 800, y: 200 },
    { name: 'Public Domain', slug: 'public-domain', desc: 'Páginas públicas', x: 1100, y: 200 }
  ];
  
  for (const domain of domains) {
    let domainNode = existingNodes.find(n => n.slug === domain.slug);
    if (!domainNode) {
      domainNode = await base44.entities.ArchitectureNode.create({
        name: domain.name,
        slug: domain.slug,
        type: 'domain',
        level: 1,
        parent_id: productNode.id,
        short_label: domain.name.replace(' Domain', ''),
        health_status: 'operational',
        status: 'active',
        is_active: true,
        completion_score: 0,
        position_x: domain.x,
        position_y: domain.y,
        description_simple: domain.desc,
        config_payload: {}
      });
      
      // Liga ao product
      await base44.entities.ArchitectureEdge.create({
        from_node_id: productNode.id,
        to_node_id: domainNode.id,
        relation_type: 'hard_dependency',
        criticality: 'critical',
        status: 'active',
        is_active: true,
        label: 'contém'
      });
    }
  }
  
  return { productNode, domains: domains.length };
}

// Log de mudança automático
export async function logArchitectureChange(data) {
  try {
    const user = await base44.auth.me();
    await base44.entities.ArchitectureChangeLog.create({
      ...data,
      changed_by: user?.email || 'sync-service',
      change_type: data.change_type || 'sync'
    });
  } catch (e) {
    console.error('Error logging change:', e);
  }
}

export default {
  parseImports,
  detectEntitiesUsed,
  detectComponentsUsed,
  syncFileToNode,
  createDependencyEdge,
  syncNodeDependencies,
  syncFullArchitecture,
  createBaseHierarchy,
  logArchitectureChange
};