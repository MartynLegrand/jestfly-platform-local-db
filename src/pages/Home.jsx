import React, { useEffect, useState } from 'react';
import { base44 } from "@/api/base44Client";
import { Loader2 } from "lucide-react";

const Home = () => {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const redirectBasedOnProfile = async () => {
      try {
        const user = await base44.auth.me();
        if (!user) {
          window.location.href = '/Landing';
          return;
        }

        const profiles = await base44.entities.Profile.filter({ created_by: user.email });
        const profile = profiles[0];

        if (!profile) {
          window.location.href = '/FanDashboard';
          return;
        }

        // Redirect based on persona_type
        switch (profile.persona_type) {
          case 'sysadmin':
          case 'operator':
            window.location.href = '/AdminDashboard';
            break;
          case 'staff':
            window.location.href = '/StaffDashboard';
            break;
          case 'artist':
            if (profile.is_official_artist) {
              window.location.href = '/ArtistDashboard';
            } else {
              window.location.href = '/FanDashboard';
            }
            break;
          case 'fan':
          default:
            window.location.href = '/FanDashboard';
            break;
        }
      } catch (error) {
        window.location.href = '/Landing';
      }
    };

    redirectBasedOnProfile();
  }, []);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
        <p className="text-textSecondary">Carregando seu painel...</p>
      </div>
    </div>
  );
};

export default Home;