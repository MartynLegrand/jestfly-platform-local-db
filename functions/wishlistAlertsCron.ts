import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * Cron Job: Verificar alertas de wishlist (estoque e preço)
 * Executa 1x por dia
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Buscar todos wishlist items
    const wishlistItems = await base44.asServiceRole.entities.Wishlist.list();

    let stockAlerts = 0;
    let priceAlerts = 0;

    for (const item of wishlistItems) {
      try {
        const products = await base44.asServiceRole.entities.StoreItem.filter({
          id: item.product_id,
        });
        const product = products[0];

        if (!product) continue;

        // Alerta de estoque
        if (item.notify_on_stock && product.is_available && (product.stock || 0) > 0) {
          if (!item.notified_stock_at || 
              new Date(product.updated_date) > new Date(item.notified_stock_at)) {
            
            await base44.asServiceRole.entities.Notification.create({
              user_id: item.user_id,
              type: 'store',
              title: '🔔 Produto Disponível!',
              message: `"${product.name}" voltou ao estoque!`,
              icon: 'Package',
              color: 'emerald',
              action_url: '/FanStore',
            });

            await base44.asServiceRole.entities.Wishlist.update(item.id, {
              notified_stock_at: new Date().toISOString(),
            });

            stockAlerts++;
          }
        }

        // Alerta de preço
        if (item.notify_on_sale) {
          const priceDropPercent = item.added_price > 0 
            ? ((item.added_price - product.price) / item.added_price) * 100 
            : 0;

          if (priceDropPercent > 10 || product.discount_percentage > 0) {
            if (!item.notified_sale_at || 
                new Date(product.updated_date) > new Date(item.notified_sale_at)) {
              
              await base44.asServiceRole.entities.Notification.create({
                user_id: item.user_id,
                type: 'store',
                title: '💰 Promoção!',
                message: `"${product.name}" está com ${product.discount_percentage || Math.floor(priceDropPercent)}% de desconto!`,
                icon: 'Tag',
                color: 'amber',
                action_url: '/FanStore',
              });

              await base44.asServiceRole.entities.Wishlist.update(item.id, {
                notified_sale_at: new Date().toISOString(),
              });

              priceAlerts++;
            }
          }
        }

        // Atualizar preços no wishlist
        if (product.price !== item.product_price) {
          await base44.asServiceRole.entities.Wishlist.update(item.id, {
            product_price: product.price,
            price_change: product.price - item.added_price,
            price_change_percent: item.added_price > 0 
              ? ((product.price - item.added_price) / item.added_price) * 100 
              : 0,
          });
        }

      } catch (itemError) {
        console.error(`Erro ao processar wishlist item ${item.id}:`, itemError);
      }
    }

    return Response.json({
      success: true,
      stockAlerts,
      priceAlerts,
      itemsProcessed: wishlistItems.length,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Wishlist alerts cron error:', error);
    return Response.json({ 
      error: error.message,
      timestamp: new Date().toISOString(),
    }, { status: 500 });
  }
});