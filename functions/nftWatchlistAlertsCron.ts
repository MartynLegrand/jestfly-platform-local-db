import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * Cron Job: Verificar alertas de preço para NFTs na watchlist
 * Executa 1x por hora
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Buscar todos watchlist items ativos
    const watchlistItems = await base44.asServiceRole.entities.NFTWatchlist.list();

    let alertsSent = 0;

    for (const item of watchlistItems) {
      try {
        // Buscar NFT atual
        const nfts = await base44.asServiceRole.entities.JestToken.filter({
          id: item.token_id,
        });
        const nft = nfts[0];

        if (!nft) continue;

        const currentPrice = nft.price || 0;
        let shouldAlert = false;
        let alertMessage = '';

        // Verificar alerta de preço abaixo
        if (item.price_alert_below && currentPrice > 0 && currentPrice <= item.price_alert_below) {
          if (!item.alerted_below_at || new Date(nft.updated_date) > new Date(item.alerted_below_at)) {
            shouldAlert = true;
            alertMessage = `${item.token_name} está agora a ${currentPrice} JC (abaixo de ${item.price_alert_below} JC)`;
            
            await base44.asServiceRole.entities.NFTWatchlist.update(item.id, {
              alerted_below_at: new Date().toISOString(),
            });
          }
        }

        // Verificar alerta de preço acima
        if (item.price_alert_above && currentPrice >= item.price_alert_above) {
          if (!item.alerted_above_at || new Date(nft.updated_date) > new Date(item.alerted_above_at)) {
            shouldAlert = true;
            alertMessage = `${item.token_name} está agora a ${currentPrice} JC (acima de ${item.price_alert_above} JC)`;
            
            await base44.asServiceRole.entities.NFTWatchlist.update(item.id, {
              alerted_above_at: new Date().toISOString(),
            });
          }
        }

        // Notificar se listado para venda
        if (item.notify_on_sale && nft.is_listed) {
          if (!item.notified_listed_at || new Date(nft.updated_date) > new Date(item.notified_listed_at)) {
            await base44.asServiceRole.entities.Notification.create({
              user_id: item.user_id,
              type: 'nft',
              title: '🏷️ NFT Listado!',
              message: `${item.token_name} foi listado por ${currentPrice} JC`,
              icon: 'Tag',
              color: 'blue',
              action_url: '/nft-marketplace',
            });

            await base44.asServiceRole.entities.NFTWatchlist.update(item.id, {
              notified_listed_at: new Date().toISOString(),
            });

            alertsSent++;
          }
        }

        // Enviar alerta de preço
        if (shouldAlert) {
          await base44.asServiceRole.entities.Notification.create({
            user_id: item.user_id,
            type: 'nft',
            title: '📊 Alerta de Preço!',
            message: alertMessage,
            icon: 'TrendingUp',
            color: 'amber',
            action_url: '/nft-marketplace',
          });

          alertsSent++;
        }

        // Atualizar preço atual no watchlist
        if (currentPrice !== item.current_price) {
          await base44.asServiceRole.entities.NFTWatchlist.update(item.id, {
            current_price: currentPrice,
            price_change: currentPrice - item.added_price,
            price_change_percent: item.added_price > 0
              ? ((currentPrice - item.added_price) / item.added_price) * 100
              : 0,
          });
        }

      } catch (itemError) {
        console.error(`Erro ao processar watchlist item ${item.id}:`, itemError);
      }
    }

    return Response.json({
      success: true,
      alertsSent,
      itemsProcessed: watchlistItems.length,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('NFT Watchlist alerts cron error:', error);
    return Response.json({ 
      error: error.message,
      timestamp: new Date().toISOString(),
    }, { status: 500 });
  }
});