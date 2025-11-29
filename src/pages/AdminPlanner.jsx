import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";

import IntegratedPlanner from "@/components/planner/IntegratedPlanner";

export default function AdminPlanner() {
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    base44.auth.me().then(user => {
      setUserId(user?.id || user?.email);
    }).catch(() => {});
  }, []);

  return <IntegratedPlanner artistId={userId} />;
}