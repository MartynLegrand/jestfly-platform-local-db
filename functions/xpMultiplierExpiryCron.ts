/**
 * xpMultiplierExpiryCron - Remove multiplicadores de XP expirados
 * Executar a cada hora
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const now = new Date();

    // Buscar todos os UserLevel com multiplicador ativo
    const userLevels = await base44.asServiceRole.entities.UserLevel.filter({});
    
    const withActiveMultiplier = userLevels.filter(ul => 
      ul.xp_multiplier > 1 && ul.multiplier_expires_at
    );

    let resetCount = 0;

    for (const userLevel of withActiveMultiplier) {
      const expiresAt = new Date(userLevel.multiplier_expires_at);
      
      if (expiresAt <= now) {
        await base44.asServiceRole.entities.UserLevel.update(userLevel.id, {
          xp_multiplier: 1,
          multiplier_expires_at: null,
        });

        // Notificar usuário
        await base44.asServiceRole.entities.Notification.create({
          user_id: userLevel.user_id,
          type: 'system',
          title: 'Boost de XP Expirado',
          message: 'Seu multiplicador de XP voltou ao normal',
          icon: 'Zap',
          color: 'blue',
        });

        resetCount++;
      }
    }

    return Response.json({
      success: true,
      message: `${resetCount} multiplicadores resetados`,
      checked: withActiveMultiplier.length,
      resetCount,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});