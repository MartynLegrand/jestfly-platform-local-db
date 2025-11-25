import React from 'react';
import { motion } from "framer-motion";
import { Sparkles, Heart, Globe, Zap, Users, Shield, Target, Eye } from "lucide-react";
import JBadge from "@/components/ui/JBadge";
import JCard from "@/components/ui/JCard";
import DottedGlowBackground from "@/components/ui/DottedGlowBackground";
import { SlideUp, SlideInLeft, SlideInRight } from "@/components/ui/FadeIn";

const About = () => {
  return (
    <div className="min-h-screen pt-24 pb-16">
      {/* Hero */}
      <section className="max-w-4xl mx-auto px-6 text-center mb-24">
        <SlideUp>
          <JBadge className="mb-4">
            <Heart className="h-3 w-3 mr-1" />
            Our Story
          </JBadge>
          <h1 className="text-4xl md:text-5xl font-bold text-textPrimary mb-6">
            Redefining the Artist-Fan Relationship
          </h1>
          <p className="text-lg text-textSecondary max-w-2xl mx-auto">
            Jestfly was born from a simple belief: artists and fans deserve a better 
            way to connect, create, and share value together.
          </p>
        </SlideUp>
      </section>

      {/* Mission & Vision */}
      <DottedGlowBackground className="py-20 mb-24">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-12">
            <SlideInLeft>
              <JCard variant="glass" className="h-full">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center">
                    <Target className="h-6 w-6 text-primary" />
                  </div>
                  <h2 className="text-2xl font-bold text-textPrimary">Our Mission</h2>
                </div>
                <p className="text-textSecondary leading-relaxed">
                  To empower independent artists with the tools they need to build sustainable 
                  careers while creating meaningful connections with their fans. We believe in 
                  a future where artists can thrive on their own terms, supported by a community 
                  that values their work.
                </p>
              </JCard>
            </SlideInLeft>

            <SlideInRight>
              <JCard variant="glass" className="h-full">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-emerald-500/20 rounded-xl flex items-center justify-center">
                    <Eye className="h-6 w-6 text-emerald-400" />
                  </div>
                  <h2 className="text-2xl font-bold text-textPrimary">Our Vision</h2>
                </div>
                <p className="text-textSecondary leading-relaxed">
                  A world where every artist has direct access to their audience, where fans 
                  are rewarded for their loyalty, and where the value created flows back to 
                  those who create it. Jestfly is building the infrastructure for this new 
                  creative economy.
                </p>
              </JCard>
            </SlideInRight>
          </div>
        </div>
      </DottedGlowBackground>

      {/* Values */}
      <section className="max-w-6xl mx-auto px-6 mb-24">
        <div className="text-center mb-12">
          <SlideUp>
            <h2 className="text-3xl font-bold text-textPrimary mb-4">Our Values</h2>
            <p className="text-textSecondary max-w-xl mx-auto">
              The principles that guide everything we build
            </p>
          </SlideUp>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              icon: Users,
              title: "Community First",
              description: "We build for our community. Every feature, every decision, every line of code is designed to serve JestCreators and JestFlyers.",
              color: "text-primary",
              bg: "bg-primary/20"
            },
            {
              icon: Shield,
              title: "Trust & Transparency",
              description: "We believe in open communication, fair practices, and building trust through action. Your data and your value belong to you.",
              color: "text-emerald-400",
              bg: "bg-emerald-500/20"
            },
            {
              icon: Zap,
              title: "Innovation",
              description: "We're not afraid to challenge the status quo. From JestCoins to JestTokens, we're constantly pushing boundaries.",
              color: "text-amber-400",
              bg: "bg-amber-500/20"
            }
          ].map((value, idx) => (
            <SlideUp key={value.title} delay={idx * 0.1}>
              <JCard className="h-full text-center">
                <div className={`w-14 h-14 ${value.bg} rounded-2xl flex items-center justify-center mx-auto mb-4`}>
                  <value.icon className={`h-7 w-7 ${value.color}`} />
                </div>
                <h3 className="text-lg font-semibold text-textPrimary mb-2">{value.title}</h3>
                <p className="text-sm text-textSecondary">{value.description}</p>
              </JCard>
            </SlideUp>
          ))}
        </div>
      </section>

      {/* JestCoin & JestTokens */}
      <section className="bg-backgroundAlt py-20 mb-24">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <SlideUp>
              <JBadge variant="info" className="mb-4">
                <Sparkles className="h-3 w-3 mr-1" />
                Platform Currency
              </JBadge>
              <h2 className="text-3xl font-bold text-textPrimary mb-4">
                The Jestfly Economy
              </h2>
            </SlideUp>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <SlideInLeft>
              <JCard variant="elevated">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-amber-400 to-amber-600 rounded-xl flex items-center justify-center">
                    <span className="text-lg font-bold text-white">JC</span>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-textPrimary">JestCoin</h3>
                    <p className="text-sm text-textSecondary">Platform Currency</p>
                  </div>
                </div>
                <p className="text-textSecondary mb-4">
                  JestCoin is the native currency of the Jestfly ecosystem. Earn JestCoins 
                  through engagement, spend them on exclusive content, or support your 
                  favorite artists directly.
                </p>
                <ul className="space-y-2 text-sm text-textSecondary">
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    Earn through daily activities
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    Tip and support artists
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    Purchase exclusive content
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    Participate in auctions
                  </li>
                </ul>
              </JCard>
            </SlideInLeft>

            <SlideInRight>
              <JCard variant="elevated">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-pink-600 rounded-xl flex items-center justify-center">
                    <Sparkles className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-textPrimary">JestTokens</h3>
                    <p className="text-sm text-textSecondary">NFT Collectibles</p>
                  </div>
                </div>
                <p className="text-textSecondary mb-4">
                  JestTokens are unique digital collectibles created by artists. Each token 
                  is a piece of art that can unlock special experiences, access, and rewards.
                </p>
                <ul className="space-y-2 text-sm text-textSecondary">
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                    Unique artwork from artists
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                    Unlock exclusive perks
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                    Trade on the marketplace
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                    Limited edition releases
                  </li>
                </ul>
              </JCard>
            </SlideInRight>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="max-w-6xl mx-auto px-6">
        <SlideUp>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { value: "10K+", label: "JestFlyers" },
              { value: "500+", label: "JestCreators" },
              { value: "50K+", label: "JestTokens Minted" },
              { value: "$2M+", label: "Creator Earnings" },
            ].map((stat) => (
              <div key={stat.label} className="text-center p-6 bg-surface rounded-xl border border-borderSubtle">
                <p className="text-3xl md:text-4xl font-bold text-textPrimary mb-1">
                  {stat.value}
                </p>
                <p className="text-sm text-textSecondary">{stat.label}</p>
              </div>
            ))}
          </div>
        </SlideUp>
      </section>
    </div>
  );
};

export default About;