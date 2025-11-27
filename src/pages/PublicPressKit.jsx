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
  return (
    <div className="min-h-screen bg-background">
      <PublicHeader currentPage="presskit" />
      
      {/* Hero */}
      <section className="relative py-24 overflow-hidden">
        <BackgroundRippleEffect color="rgba(79, 70, 229, 0.08)" count={3} />
        
        <div className="relative z-10 max-w-5xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <SlideUp>
              <JBadge variant="info" className="mb-4">
                <FileText className="h-3 w-3 mr-1" />
                Press Kit
              </JBadge>
              <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold text-textPrimary mb-4">
                {artistData.name}
              </h1>
              <p className="text-xl text-primary mb-6">
                {artistData.tagline}
              </p>
              <p className="text-textSecondary mb-8">
                {artistData.bioShort}
              </p>
              
              <div className="flex flex-wrap gap-2 mb-8">
                {artistData.genres.map((genre) => (
                  <JBadge key={genre} variant="outline">
                    {genre}
                  </JBadge>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <JButton glow className="w-full sm:w-auto">
                  <Download className="h-4 w-4 mr-2" />
                  Download Press Kit
                </JButton>
                <Link to={createPageUrl("PublicBookings")} className="w-full sm:w-auto">
                  <JButton variant="outline" className="w-full">
                    <Calendar className="h-4 w-4 mr-2" />
                    Book Now
                  </JButton>
                </Link>
              </div>
            </SlideUp>

            <SlideUp delay={0.2}>
              <div className="relative">
                <div className="absolute inset-0 bg-primary/20 rounded-3xl blur-3xl" />
                <img 
                  src={artistData.photos[0]}
                  alt={artistData.name}
                  className="relative w-full rounded-3xl border border-borderSubtle shadow-card"
                />
              </div>
            </SlideUp>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 bg-backgroundAlt">
        <div className="max-w-5xl mx-auto px-6">
          <div className="grid grid-cols-3 gap-6">
            {[
              { label: 'Followers', value: artistData.stats.followers, icon: Users },
              { label: 'Monthly Listeners', value: artistData.stats.monthlyListeners, icon: Music },
              { label: 'Releases', value: artistData.stats.releases, icon: Sparkles },
            ].map((stat, idx) => {
              const Icon = stat.icon;
              return (
                <SlideUp key={stat.label} delay={idx * 0.1}>
                  <div className="text-center">
                    <Icon className="h-6 w-6 text-primary mx-auto mb-2" />
                    <p className="text-2xl md:text-3xl font-bold text-textPrimary">
                      {stat.value}
                    </p>
                    <p className="text-sm text-textSecondary">
                      {stat.label}
                    </p>
                  </div>
                </SlideUp>
              );
            })}
          </div>
        </div>
      </section>

      {/* Track Previews */}
      <section className="py-16">
        <div className="max-w-5xl mx-auto px-6">
          <SlideUp>
            <h2 className="text-2xl font-bold text-textPrimary mb-8">
              Track Previews
            </h2>
          </SlideUp>
          
          <div className="space-y-4">
            {artistData.tracks.map((track, idx) => (
              <SlideUp key={track.title} delay={idx * 0.1}>
                <JCard className="p-4">
                  <div className="flex items-center gap-4">
                    <button className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center hover:bg-primary/30 transition-colors">
                      <Play className="h-5 w-5 text-primary ml-1" />
                    </button>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-textPrimary">{track.title}</h3>
                      <p className="text-sm text-textSecondary">{track.duration}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-textSecondary">{track.plays} plays</p>
                    </div>
                  </div>
                </JCard>
              </SlideUp>
            ))}
          </div>
        </div>
      </section>

      {/* Bio */}
      <section className="py-16 bg-backgroundAlt">
        <div className="max-w-5xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-12">
            <SlideUp>
              <h2 className="text-2xl font-bold text-textPrimary mb-6">Biography</h2>
              <div className="prose prose-invert max-w-none">
                <p className="text-textSecondary whitespace-pre-line">
                  {artistData.bioLong}
                </p>
              </div>
            </SlideUp>

            <SlideUp delay={0.1}>
              <h2 className="text-2xl font-bold text-textPrimary mb-6">Achievements</h2>
              <div className="space-y-3">
                {artistData.achievements.map((achievement, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3 bg-surface rounded-lg">
                    <Award className="h-5 w-5 text-amber-400" />
                    <span className="text-textPrimary">{achievement}</span>
                  </div>
                ))}
              </div>
            </SlideUp>
          </div>
        </div>
      </section>

      {/* Photo Gallery */}
      <section className="py-16">
        <div className="max-w-5xl mx-auto px-6">
          <SlideUp>
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-bold text-textPrimary">Press Photos</h2>
              <JButton variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Download All
              </JButton>
            </div>
          </SlideUp>
          
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {artistData.photos.map((photo, idx) => (
              <SlideUp key={idx} delay={idx * 0.1}>
                <motion.div 
                  whileHover={{ scale: 1.02 }}
                  className="aspect-square rounded-xl overflow-hidden cursor-pointer group relative"
                >
                  <img 
                    src={photo}
                    alt={`Press photo ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Download className="h-6 w-6 text-white" />
                  </div>
                </motion.div>
              </SlideUp>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="py-16 bg-backgroundAlt">
        <div className="max-w-5xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-12">
            <SlideUp>
              <h2 className="text-2xl font-bold text-textPrimary mb-6">Contact</h2>
              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 bg-surface rounded-lg">
                  <Mail className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm text-textSecondary">Booking</p>
                    <a href={`mailto:${artistData.contact.booking}`} className="text-textPrimary hover:text-primary">
                      {artistData.contact.booking}
                    </a>
                  </div>
                </div>
                <div className="flex items-center gap-4 p-4 bg-surface rounded-lg">
                  <Mail className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm text-textSecondary">Press</p>
                    <a href={`mailto:${artistData.contact.press}`} className="text-textPrimary hover:text-primary">
                      {artistData.contact.press}
                    </a>
                  </div>
                </div>
                <div className="flex items-center gap-4 p-4 bg-surface rounded-lg">
                  <Mail className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm text-textSecondary">Management</p>
                    <a href={`mailto:${artistData.contact.management}`} className="text-textPrimary hover:text-primary">
                      {artistData.contact.management}
                    </a>
                  </div>
                </div>
              </div>
            </SlideUp>

            <SlideUp delay={0.1}>
              <h2 className="text-2xl font-bold text-textPrimary mb-6">Social Media</h2>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { icon: Instagram, label: 'Instagram', href: artistData.socials.instagram },
                  { icon: Twitter, label: 'Twitter', href: artistData.socials.twitter },
                  { icon: Music, label: 'Spotify', href: artistData.socials.spotify },
                  { icon: Youtube, label: 'YouTube', href: artistData.socials.youtube },
                ].map((social) => {
                  const Icon = social.icon;
                  return (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-4 bg-surface rounded-lg hover:bg-surface/80 transition-colors group"
                    >
                      <Icon className="h-5 w-5 text-textSecondary group-hover:text-primary transition-colors" />
                      <span className="text-textPrimary">{social.label}</span>
                      <ArrowRight className="h-4 w-4 text-textSecondary ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                    </a>
                  );
                })}
              </div>
            </SlideUp>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <SlideUp>
            <h2 className="text-2xl font-bold text-textPrimary mb-4">
              Ready to Book Jestfly?
            </h2>
            <p className="text-textSecondary mb-8">
              For booking inquiries, collaborations, or press requests.
            </p>
            <Link to={createPageUrl("PublicBookings")}>
              <JButton glow size="lg">
                <Calendar className="h-5 w-5 mr-2" />
                Submit Booking Request
              </JButton>
            </Link>
          </SlideUp>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
};

export default PublicPressKit;