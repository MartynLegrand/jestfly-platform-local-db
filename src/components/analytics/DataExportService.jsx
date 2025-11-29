/**
 * DataExportService - Exportação de dados (CSV/PDF)
 */

import { base44 } from "@/api/base44Client";

class DataExportServiceClass {
  // Exportar para CSV
  exportToCSV(data, filename) {
    if (!data || data.length === 0) {
      throw new Error('Nenhum dado para exportar');
    }

    // Obter headers das chaves do primeiro objeto
    const headers = Object.keys(data[0]);
    
    // Criar linhas CSV
    const csvRows = [
      headers.join(','), // Header row
      ...data.map(row => 
        headers.map(header => {
          let value = row[header];
          
          // Tratar valores especiais
          if (value === null || value === undefined) {
            return '';
          }
          if (typeof value === 'object') {
            value = JSON.stringify(value);
          }
          if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
            value = `"${value.replace(/"/g, '""')}"`;
          }
          
          return value;
        }).join(',')
      ),
    ];

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    
    this._downloadBlob(blob, `${filename}.csv`);
    
    return { success: true, rowCount: data.length };
  }

  // Exportar para JSON
  exportToJSON(data, filename) {
    const jsonContent = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json' });
    
    this._downloadBlob(blob, `${filename}.json`);
    
    return { success: true };
  }

  // Exportar transações
  async exportTransactions(userId, options = {}) {
    const { startDate, endDate, type } = options;
    
    let transactions = await base44.entities.Transaction.filter({
      user_id: userId,
    });

    // Filtrar por data
    if (startDate) {
      transactions = transactions.filter(t => 
        new Date(t.created_date) >= new Date(startDate)
      );
    }
    if (endDate) {
      transactions = transactions.filter(t => 
        new Date(t.created_date) <= new Date(endDate)
      );
    }
    if (type) {
      transactions = transactions.filter(t => t.type === type);
    }

    // Formatar para export
    const exportData = transactions.map(t => ({
      data: new Date(t.created_date).toLocaleDateString('pt-BR'),
      hora: new Date(t.created_date).toLocaleTimeString('pt-BR'),
      tipo: t.type === 'earn' ? 'Recebido' : 'Gasto',
      valor: t.amount,
      origem: t.source,
      descricao: t.description,
      status: t.status,
    }));

    return this.exportToCSV(exportData, `transacoes_${userId}`);
  }

  // Exportar NFTs
  async exportNFTs(userId) {
    const nfts = await base44.entities.JestToken.filter({ owner_id: userId });

    const exportData = nfts.map(n => ({
      nome: n.name,
      colecao: n.collection,
      raridade: n.rarity,
      tipo: n.token_type,
      preco: n.price || 0,
      em_stake: n.is_staked ? 'Sim' : 'Não',
      listado: n.is_listed ? 'Sim' : 'Não',
      data_aquisicao: new Date(n.created_date).toLocaleDateString('pt-BR'),
    }));

    return this.exportToCSV(exportData, `nfts_${userId}`);
  }

  // Exportar pedidos
  async exportOrders(userId, role = 'buyer') {
    const filterField = role === 'seller' ? 'seller_id' : 'buyer_id';
    const orders = await base44.entities.Order.filter({ [filterField]: userId });

    const exportData = orders.map(o => ({
      numero_pedido: o.order_number,
      data: new Date(o.created_date).toLocaleDateString('pt-BR'),
      itens: o.items?.length || 0,
      subtotal: o.subtotal,
      desconto: o.discount || 0,
      frete: o.shipping_cost || 0,
      total: o.total,
      pagamento: o.payment_method,
      status_pagamento: o.payment_status,
      status_pedido: o.order_status,
    }));

    return this.exportToCSV(exportData, `pedidos_${role}_${userId}`);
  }

  // Exportar analytics (admin)
  async exportAnalytics(type, options = {}) {
    let data = [];
    let filename = '';

    switch (type) {
      case 'users':
        const profiles = await base44.entities.Profile.list('-created_date', 1000);
        data = profiles.map(p => ({
          usuario: p.display_name,
          email: p.created_by,
          tipo: p.persona_type,
          nivel: p.level || 1,
          data_cadastro: new Date(p.created_date).toLocaleDateString('pt-BR'),
          verificado: p.is_official_artist ? 'Sim' : 'Não',
        }));
        filename = 'usuarios';
        break;

      case 'sales':
        const sales = await base44.entities.NFTListing.filter({ status: 'sold' });
        data = sales.map(s => ({
          nft: s.token_name,
          vendedor: s.seller_name,
          comprador: s.buyer_name,
          preco: s.final_price,
          taxa_plataforma: s.platform_fee,
          royalty: s.royalty_fee,
          data: new Date(s.sold_at).toLocaleDateString('pt-BR'),
        }));
        filename = 'vendas_nft';
        break;

      case 'transactions':
        const transactions = await base44.entities.Transaction.list('-created_date', 1000);
        data = transactions.map(t => ({
          usuario: t.user_id,
          tipo: t.type,
          valor: t.amount,
          origem: t.source,
          descricao: t.description,
          data: new Date(t.created_date).toLocaleDateString('pt-BR'),
        }));
        filename = 'transacoes_plataforma';
        break;

      default:
        throw new Error('Tipo de export não suportado');
    }

    return this.exportToCSV(data, filename);
  }

  // Helper para download
  _downloadBlob(blob, filename) {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  }
}

export const dataExportService = new DataExportServiceClass();
export default dataExportService;