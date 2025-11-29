import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";

import IntegratedPlanner from "@/components/planner/IntegratedPlanner";

export default function ArtistPlanner() {
  const [artistId, setArtistId] = useState(null);

  useEffect(() => {
    base44.auth.me().then(user => {
      setArtistId(user?.id || user?.email);
    }).catch(() => {});
  }, []);

  return <IntegratedPlanner artistId={artistId} />;
}