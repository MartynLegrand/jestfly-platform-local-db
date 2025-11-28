import React from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { 
  Download, Play, Calendar, Mail, Instagram, Twitter, 
  Music, Youtube, Globe, FileText, Image, ArrowRight,
  Sparkles, Award, Users
} from "lucide-react";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import BackgroundRippleEffect from "@/components/ui/BackgroundRippleEffect";

// 3D Press Kit Components
import PressKitHero3D from "@/components/presskit/PressKitHero3D";
import PhotoGallery3D from "@/components/presskit/PhotoGallery3D";
import TrackPreview3D from "@/components/presskit/TrackPreview3D";
import ContactSection3D from "@/components/presskit/ContactSection3D";

// Mock data - In production, this would come from PressKit entity
const artistData = {
  name: "Jestfly",
  tagline: "The Future of Electronic Music",
  bioShort: "International DJ and producer pushing the boundaries of electronic music.",
  bioLong: `Jestfly is an international DJ and producer who has been pushing the boundaries of electronic music since 2018. With a unique blend of house, techno, and experimental sounds, Jestfly has performed at major festivals and venues worldwide.

Known for energetic live performances and innovative production techniques, Jestfly continues to redefine what's possible in electronic music. The artist's vision extends beyond just music – creating an entire ecosystem for fans through the Jestfly platform.`,
  genres: ["House", "Techno", "Electronic", "Experimental"],
  achievements: [
    "10M+ Streams on Spotify",
    "Featured on Beatport Top 100",
    "Performed at 50+ International Festivals",
    "Grammy Nominated Producer"
  ],
  stats: {
    followers: "500K+",
    monthlyListeners: "2M+",
    releases: "50+",
  },
  socials: {
    instagram: "https://instagram.com/jestfly",
    twitter: "https://twitter.com/jestfly",
    spotify: "https://open.spotify.com/artist/jestfly",
    youtube: "https://youtube.com/jestfly",
    website: "https://jestfly.com",
  },
  contact: {
    booking: "booking@jestfly.com",
    press: "press@jestfly.com",
    management: "mgmt@jestfly.com",
  },
  photos: [
    "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800",
    "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800",
    "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800",
    "https://images.unsplash.com/photo-1571266028243-e4733b0f0bb0?w=800",
  ],
  tracks: [
    { title: "Midnight Dreams", duration: "5:32", plays: "2.5M" },
    { title: "Neon Lights", duration: "4:18", plays: "1.8M" },
    { title: "Future Sound", duration: "6:45", plays: "1.2M" },
  ],
};

const PublicPressKit = () => {
  // Contact and social data for new components
  const contacts = [
    { label: 'Booking', value: artistData.contact.booking, icon: Mail, href: `mailto:${artistData.contact.booking}` },
    { label: 'Press', value: artistData.contact.press, icon: Mail, href: `mailto:${artistData.contact.press}` },
    { label: 'Management', value: artistData.contact.management, icon: Mail, href: `mailto:${artistData.contact.management}` },
  ];

  const socials = [
    { label: 'Instagram', handle: '@jestfly', icon: Instagram, href: artistData.socials.instagram, color: '#E4405F' },
    { label: 'Twitter', handle: '@jestfly', icon: Twitter, href: artistData.socials.twitter, color: '#1DA1F2' },
    { label: 'YouTube', handle: 'Jestfly', icon: Youtube, href: artistData.socials.youtube, color: '#FF0000' },
    { label: 'Website', handle: 'jestfly.com', icon: Globe, href: artistData.socials.website, color: '#8B5CF6' },
  ];

  return (
    <div className="min-h-screen bg-[#030306]">
      <PublicHeader currentPage="presskit" />
      
      {/* 3D Hero */}
      <PressKitHero3D
        artist={artistData}
        onDownload={() => console.log('Download press kit')}
        onBook={() => window.location.href = createPageUrl("PublicBookings")}
      />

      {/* Bio Section */}
      <section className="py-24 bg-[#050509]">
        <div className="max-w-5xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-12">
            <SlideUp>
              <h2 className="text-2xl md:text-3xl font-bold text-white mb-6">Biography</h2>
              <div className="prose prose-invert max-w-none">
                <p className="text-gray-400 whitespace-pre-line leading-relaxed">
                  {artistData.bioLong}
                </p>
              </div>
            </SlideUp>

            <SlideUp delay={0.1}>
              <h2 className="text-2xl md:text-3xl font-bold text-white mb-6">Achievements</h2>
              <div className="space-y-3">
                {artistData.achievements.map((achievement, idx) => (
                  <motion.div 
                    key={idx} 
                    initial={{ opacity: 0, x: 20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    viewport={{ once: true }}
                    className="flex items-center gap-3 p-4 bg-white/[0.02] border border-white/5 rounded-xl hover:bg-white/[0.05] transition-colors"
                  >
                    <Award className="h-5 w-5 text-amber-400" />
                    <span className="text-white">{achievement}</span>
                  </motion.div>
                ))}
              </div>
            </SlideUp>
          </div>
        </div>
      </section>

      {/* 3D Track Previews */}
      <TrackPreview3D tracks={artistData.tracks} />

      {/* 3D Photo Gallery */}
      <PhotoGallery3D 
        photos={artistData.photos}
        onDownloadAll={() => console.log('Download all photos')}
      />

      {/* 3D Contact Section */}
      <ContactSection3D
        contacts={contacts}
        socials={socials}
        artistName={artistData.name}
      />

      <PublicFooter />
    </div>
  );
};

export default PublicPressKit;