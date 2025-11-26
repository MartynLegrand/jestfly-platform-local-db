import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import PageShell from "@/components/ui/PageShell";
import LeaderboardWidget from "@/components/gamification/LeaderboardWidget";

export default function Leaderboard() {
  const [user, setUser] = useState(null);
  
  React.useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  return (
    <PageShell
      title="Ranking"
      subtitle="Veja quem está no topo da plataforma"
    >
      <div className="max-w-2xl mx-auto">
        <LeaderboardWidget user={user} fullPage />
      </div>
    </PageShell>
  );
}