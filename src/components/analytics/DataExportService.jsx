/**
 * DataExportService - Export de dados em CSV/PDF
 * Para admin e usuários
 */

import { base44 } from "@/api/base44Client";

class DataExportServiceClass {
  // Exportar para CSV
  toCSV(data, columns) {
    if (!data || data.length === 0) return '';

    // Headers
    const headers = columns.map(c => c.label || c.key);
    
    // Rows
    const rows = data.map(item => 
      columns.map(col => {
        let value = item[col.key];
        
        // Formatar valor
        if (col.formatter) {
          value = col.formatter(value, item);
        }
        
        // Escapar para CSV
        if (value === null || value === undefined) return '';
        value = String(value);
        if (value.includes(',') || value.includes('"') || value.includes('\n')) {
          value = `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      })
    );

    return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  }

  // Download CSV
  downloadCSV(data, columns, filename) {
    const csv = this.toCSV(data, columns);
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // ============== EXPORTS ESPECÍFICOS ==============

  // Exportar transações
  async exportTransactions(userId, options = {}) {
    const { startDate, endDate, type } = options;
    
    let transactions = await base44.entities.Transaction.filter({ user_id: userId });
    
    if (startDate) {
      transactions = transactions.filter(t => new Date(t.created_date) >= new Date(startDate));
    }
    if (endDate) {
      transactions = transactions.filter(t => new Date(t.created_date) <= new Date(endDate));
    }
    if (type) {
      transactions = transactions.filter(t => t.type === type);
    }

    const columns = [
      { key: 'created_date', label: 'Data', formatter: (v) => new Date(v).toLocaleString('pt-BR') },
      { key: 'type', label: 'Tipo' },
      { key: 'amount', label: 'Valor' },
      { key: 'source', label: 'Origem' },
      { key: 'description', label: 'Descrição' },
      { key: 'status', label: 'Status' },
    ];

    this.downloadCSV(transactions, columns, 'transacoes');
  }

  // Exportar NFTs
  async exportNFTs(userId) {
    const nfts = await base44.entities.JestToken.filter({ owner_id: userId });

    const columns = [
      { key: 'name', label: 'Nome' },
      { key: 'collection', label: 'Coleção' },
      { key: 'rarity', label: 'Raridade' },
      { key: 'price', label: 'Preço' },
      { key: 'is_listed', label: 'Listado', formatter: (v) => v ? 'Sim' : 'Não' },
      { key: 'is_staked', label: 'Em Stake', formatter: (v) => v ? 'Sim' : 'Não' },
      { key: 'created_date', label: 'Adquirido em', formatter: (v) => new Date(v).toLocaleDateString('pt-BR') },
    ];

    this.downloadCSV(nfts, columns, 'meus_nfts');
  }

  // Exportar pedidos
  async exportOrders(userId, role = 'buyer') {
    const filterKey = role === 'seller' ? 'seller_id' : 'buyer_id';
    const orders = await base44.entities.Order.filter({ [filterKey]: userId });

    const columns = [
      { key: 'order_number', label: 'Pedido' },
      { key: 'created_date', label: 'Data', formatter: (v) => new Date(v).toLocaleString('pt-BR') },
      { key: role === 'seller' ? 'buyer_name' : 'seller_name', label: role === 'seller' ? 'Comprador' : 'Vendedor' },
      { key: 'subtotal', label: 'Subtotal' },
      { key: 'discount', label: 'Desconto' },
      { key: 'shipping_cost', label: 'Frete' },
      { key: 'total', label: 'Total' },
      { key: 'payment_status', label: 'Pagamento' },
      { key: 'order_status', label: 'Status' },
    ];

    this.downloadCSV(orders, columns, `pedidos_${role}`);
  }

  // Exportar bookings
  async exportBookings(userId, role = 'fan') {
    const filterKey = role === 'artist' ? 'artist_id' : 'fan_id';
    const bookings = await base44.entities.Booking.filter({ [filterKey]: userId });

    const columns = [
      { key: 'created_date', label: 'Criado em', formatter: (v) => new Date(v).toLocaleDateString('pt-BR') },
      { key: role === 'artist' ? 'fan_name' : 'artist_name', label: role === 'artist' ? 'Solicitante' : 'Artista' },
      { key: 'booking_type', label: 'Tipo' },
      { key: 'date', label: 'Data', formatter: (v) => v ? new Date(v).toLocaleDateString('pt-BR') : '-' },
      { key: 'price', label: 'Valor' },
      { key: 'status', label: 'Status' },
    ];

    this.downloadCSV(bookings, columns, `bookings_${role}`);
  }

  // ============== EXPORTS ADMIN ==============

  // Exportar usuários (admin)
  async exportUsers() {
    const profiles = await base44.entities.Profile.list();

    const columns = [
      { key: 'created_by', label: 'Email' },
      { key: 'display_name', label: 'Nome' },
      { key: 'persona_type', label: 'Persona' },
      { key: 'is_official_artist', label: 'Artista Oficial', formatter: (v) => v ? 'Sim' : 'Não' },
      { key: 'jestcoin_balance', label: 'Saldo JC' },
      { key: 'followers_count', label: 'Seguidores' },
      { key: 'following_count', label: 'Seguindo' },
      { key: 'created_date', label: 'Cadastro', formatter: (v) => new Date(v).toLocaleDateString('pt-BR') },
    ];

    this.downloadCSV(profiles, columns, 'usuarios');
  }

  // Exportar analytics (admin)
  async exportAnalytics(period = 'month') {
    const now = new Date();
    let startDate;
    
    if (period === 'week') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (period === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else {
      startDate = new Date(now.getFullYear(), 0, 1);
    }

    // Coletar métricas por dia
    const days = [];
    const current = new Date(startDate);
    
    while (current <= now) {
      const dayStr = current.toISOString().split('T')[0];
      
      // Buscar dados do dia
      const transactions = await base44.entities.Transaction.filter({});
      const dayTransactions = transactions.filter(t => 
        t.created_date?.startsWith(dayStr)
      );

      const posts = await base44.entities.CommunityPost.filter({});
      const dayPosts = posts.filter(p => p.created_date?.startsWith(dayStr));

      days.push({
        date: dayStr,
        transactions: dayTransactions.length,
        volume: dayTransactions.reduce((sum, t) => sum + (t.amount || 0), 0),
        posts: dayPosts.length,
      });

      current.setDate(current.getDate() + 1);
    }

    const columns = [
      { key: 'date', label: 'Data' },
      { key: 'transactions', label: 'Transações' },
      { key: 'volume', label: 'Volume (JC)' },
      { key: 'posts', label: 'Posts' },
    ];

    this.downloadCSV(days, columns, `analytics_${period}`);
  }

  // Exportar audit logs (admin)
  async exportAuditLogs(options = {}) {
    const { startDate, endDate, action, userId } = options;
    
    let logs = await base44.entities.AuditLog.list('-created_date', 1000);
    
    if (startDate) {
      logs = logs.filter(l => new Date(l.created_date) >= new Date(startDate));
    }
    if (endDate) {
      logs = logs.filter(l => new Date(l.created_date) <= new Date(endDate));
    }
    if (action) {
      logs = logs.filter(l => l.action === action);
    }
    if (userId) {
      logs = logs.filter(l => l.user_email === userId);
    }

    const columns = [
      { key: 'created_date', label: 'Data/Hora', formatter: (v) => new Date(v).toLocaleString('pt-BR') },
      { key: 'user_email', label: 'Usuário' },
      { key: 'action', label: 'Ação' },
      { key: 'entity_type', label: 'Entidade' },
      { key: 'entity_id', label: 'ID' },
      { key: 'persona', label: 'Persona' },
      { key: 'details', label: 'Detalhes', formatter: (v) => v ? JSON.stringify(v) : '' },
    ];

    this.downloadCSV(logs, columns, 'audit_logs');
  }

  // Exportar relatório financeiro (admin)
  async exportFinancialReport(period = 'month') {
    const now = new Date();
    let startDate;
    
    if (period === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else {
      startDate = new Date(now.getFullYear(), 0, 1);
    }

    const transactions = await base44.entities.Transaction.filter({});
    const filtered = transactions.filter(t => 
      new Date(t.created_date) >= startDate
    );

    // Agrupar por fonte
    const bySource = {};
    filtered.forEach(t => {
      const source = t.source || 'other';
      if (!bySource[source]) {
        bySource[source] = { source, earn: 0, spend: 0, count: 0 };
      }
      if (t.type === 'earn') bySource[source].earn += t.amount || 0;
      if (t.type === 'spend') bySource[source].spend += t.amount || 0;
      bySource[source].count++;
    });

    const data = Object.values(bySource);

    const columns = [
      { key: 'source', label: 'Fonte' },
      { key: 'count', label: 'Transações' },
      { key: 'earn', label: 'Total Ganho' },
      { key: 'spend', label: 'Total Gasto' },
      { key: 'net', label: 'Líquido', formatter: (_, item) => item.earn - item.spend },
    ];

    this.downloadCSV(data, columns, `financeiro_${period}`);
  }

  // Gerar relatório em formato texto (para PDF)
  generateTextReport(title, sections) {
    let report = `${title}\n${'='.repeat(title.length)}\n\n`;
    report += `Gerado em: ${new Date().toLocaleString('pt-BR')}\n\n`;

    sections.forEach(section => {
      report += `${section.title}\n${'-'.repeat(section.title.length)}\n`;
      
      if (section.type === 'table' && section.data) {
        const headers = section.columns.map(c => c.label).join(' | ');
        report += headers + '\n';
        report += '-'.repeat(headers.length) + '\n';
        
        section.data.forEach(item => {
          const row = section.columns.map(col => {
            let val = item[col.key];
            if (col.formatter) val = col.formatter(val, item);
            return String(val || '');
          }).join(' | ');
          report += row + '\n';
        });
      } else if (section.type === 'metrics' && section.metrics) {
        section.metrics.forEach(m => {
          report += `${m.label}: ${m.value}\n`;
        });
      } else if (section.content) {
        report += section.content + '\n';
      }
      
      report += '\n';
    });

    return report;
  }
}

export const dataExportService = new DataExportServiceClass();
export default dataExportService;