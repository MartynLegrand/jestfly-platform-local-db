/**
 * Cron job para atualizar leaderboards
 * Executa a cada hora
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    const now = new Date();
    const weekStart = new Date(now.setDate(now.getDate() - now.getDay())).toISOString().split('T')[0];
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    
    // Get or create leaderboard entries
    const leaderboardTypes = ['xp', 'referrals', 'nft_sales', 'posts', 'community'];
    
    const results = {};
    
    for (const type of leaderboardTypes) {
      results[type] = { updated: 0 };
      
      // Calculate scores based on type
      let scoreData = [];
      
      if (type === 'xp') {
        const levels = await base44.asServiceRole.entities.UserLevel.list('-total_xp', 100);
        scoreData = levels.map(l => ({
          user_id: l.user_id,
          score: l.total_xp || 0,
          weekly_score: l.weekly_xp || 0,
          monthly_score: l.monthly_xp || 0,
        }));
      } else if (type === 'referrals') {
        const referrals = await base44.asServiceRole.entities.Referral.filter({
          status: 'rewarded',
        });
        
        const referralCounts = {};
        referrals.forEach(r => {
          if (!referralCounts[r.referrer_id]) {
            referralCounts[r.referrer_id] = 0;
          }
          referralCounts[r.referrer_id]++;
        });
        
        scoreData = Object.entries(referralCounts).map(([userId, count]) => ({
          user_id: userId,
          score: count,
        }));
      } else if (type === 'nft_sales') {
        const sales = await base44.asServiceRole.entities.NFTListing.filter({
          status: 'sold',
        });
        
        const salesByArtist = {};
        sales.forEach(s => {
          if (!salesByArtist[s.seller_id]) {
            salesByArtist[s.seller_id] = { count: 0, volume: 0 };
          }
          salesByArtist[s.seller_id].count++;
          salesByArtist[s.seller_id].volume += s.final_price || 0;
        });
        
        scoreData = Object.entries(salesByArtist).map(([userId, data]) => ({
          user_id: userId,
          score: data.volume,
          metadata: { sales_count: data.count },
        }));
      } else if (type === 'posts') {
        const posts = await base44.asServiceRole.entities.CommunityPost.list('-created_date', 1000);
        
        const postsByUser = {};
        posts.forEach(p => {
          if (!postsByUser[p.author_id]) {
            postsByUser[p.author_id] = { count: 0, likes: 0 };
          }
          postsByUser[p.author_id].count++;
          postsByUser[p.author_id].likes += p.likes_count || 0;
        });
        
        scoreData = Object.entries(postsByUser).map(([userId, data]) => ({
          user_id: userId,
          score: data.count,
          metadata: { total_likes: data.likes },
        }));
      } else if (type === 'community') {
        // Combined score: posts + comments + likes given
        const posts = await base44.asServiceRole.entities.CommunityPost.list('-created_date', 500);
        const comments = await base44.asServiceRole.entities.PostComment.list('-created_date', 500);
        const likes = await base44.asServiceRole.entities.PostLike.list('-created_date', 500);
        
        const communityScores = {};
        
        posts.forEach(p => {
          if (!communityScores[p.author_id]) communityScores[p.author_id] = 0;
          communityScores[p.author_id] += 10; // 10 points per post
        });
        
        comments.forEach(c => {
          if (!communityScores[c.user_id]) communityScores[c.user_id] = 0;
          communityScores[c.user_id] += 5; // 5 points per comment
        });
        
        likes.forEach(l => {
          if (!communityScores[l.user_id]) communityScores[l.user_id] = 0;
          communityScores[l.user_id] += 1; // 1 point per like given
        });
        
        scoreData = Object.entries(communityScores).map(([userId, score]) => ({
          user_id: userId,
          score,
        }));
      }
      
      // Sort and assign ranks
      scoreData.sort((a, b) => b.score - a.score);
      
      // Get profiles for user names
      const profiles = await base44.asServiceRole.entities.Profile.list();
      const profileMap = {};
      profiles.forEach(p => { profileMap[p.created_by] = p; });
      
      // Update or create leaderboard entries
      for (let i = 0; i < scoreData.length; i++) {
        const data = scoreData[i];
        const profile = profileMap[data.user_id];
        
        const existingEntries = await base44.asServiceRole.entities.Leaderboard.filter({
          user_id: data.user_id,
          leaderboard_type: type,
        });
        
        const entryData = {
          user_id: data.user_id,
          user_name: profile?.display_name || 'Usuário',
          user_avatar: profile?.avatar_url,
          leaderboard_type: type,
          score: data.score,
          rank: i + 1,
          previous_rank: existingEntries[0]?.rank || 0,
          weekly_score: data.weekly_score || 0,
          monthly_score: data.monthly_score || 0,
          metadata: data.metadata,
        };
        
        if (existingEntries[0]) {
          await base44.asServiceRole.entities.Leaderboard.update(existingEntries[0].id, entryData);
        } else {
          await base44.asServiceRole.entities.Leaderboard.create(entryData);
        }
        
        results[type].updated++;
      }
    }
    
    return Response.json({
      success: true,
      timestamp: new Date().toISOString(),
      results,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});