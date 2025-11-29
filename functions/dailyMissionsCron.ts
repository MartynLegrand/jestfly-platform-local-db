/**
 * Cron job para resetar missões diárias
 * Executa diariamente à meia-noite
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const yesterday = new Date(now.setDate(now.getDate() - 1)).toISOString().split('T')[0];
    
    // Get all active users (users with recent activity)
    const recentActivities = await base44.asServiceRole.entities.ActivityFeed.filter({}, '-created_date', 500);
    const activeUserIds = [...new Set(recentActivities.map(a => a.user_id))];
    
    // Get available daily missions
    const missions = await base44.asServiceRole.entities.DailyMission.filter({
      is_active: true,
    });
    
    if (missions.length === 0) {
      return Response.json({
        success: true,
        message: 'No active missions configured',
      });
    }
    
    // Weighted random selection of 3 missions per user
    const selectMissions = (allMissions, count = 3) => {
      const weighted = [];
      allMissions.forEach(m => {
        const weight = m.weight || 1;
        for (let i = 0; i < weight; i++) {
          weighted.push(m);
        }
      });
      
      const selected = [];
      while (selected.length < count && weighted.length > 0) {
        const idx = Math.floor(Math.random() * weighted.length);
        const mission = weighted[idx];
        if (!selected.find(s => s.id === mission.id)) {
          selected.push(mission);
        }
        weighted.splice(idx, 1);
      }
      
      return selected;
    };
    
    const results = {
      users_processed: 0,
      missions_assigned: 0,
    };
    
    for (const userId of activeUserIds.slice(0, 100)) { // Limit to 100 users per run
      try {
        // Select random missions for this user
        const userMissions = selectMissions(missions, 3);
        
        for (const mission of userMissions) {
          // Check if already has this mission for today
          const existing = await base44.asServiceRole.entities.UserMissionProgress.filter({
            user_id: userId,
            mission_id: mission.id,
            date: today,
          });
          
          if (existing.length === 0) {
            // Create mission progress
            await base44.asServiceRole.entities.UserMissionProgress.create({
              user_id: userId,
              mission_id: mission.id,
              date: today,
              current_count: 0,
              completed: false,
              claimed: false,
            });
            
            results.missions_assigned++;
          }
        }
        
        results.users_processed++;
      } catch (error) {
        console.error(`Error processing user ${userId}:`, error);
      }
    }
    
    // Clean up old mission progress (older than 7 days)
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const oldProgress = await base44.asServiceRole.entities.UserMissionProgress.filter({});
    
    let cleaned = 0;
    for (const progress of oldProgress) {
      if (progress.date < weekAgo) {
        await base44.asServiceRole.entities.UserMissionProgress.delete(progress.id);
        cleaned++;
      }
    }
    
    return Response.json({
      success: true,
      date: today,
      results: {
        ...results,
        old_progress_cleaned: cleaned,
      },
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});