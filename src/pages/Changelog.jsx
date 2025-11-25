import React from 'react';
import { motion } from "framer-motion";
import { Sparkles, Zap, Bug, Star, Wrench } from "lucide-react";
import JBadge from "@/components/ui/JBadge";
import JCard from "@/components/ui/JCard";
import { SlideUp } from "@/components/ui/FadeIn";

const releases = [
  {
    version: "2.4.0",
    date: "November 25, 2025",
    title: "Complete Planner Overhaul",
    type: "major",
    description: "Massive update with templates, validation, auto-save, keyboard shortcuts, onboarding tutorial, execution history, and enhanced AI analysis.",
    changes: [
      "Flow Templates: 6 pre-built workflows for quick start",
      "Auto-Save: Automatic saving every 30s with visual indicator",
      "Node Validation: Required fields check with error badges",
      "Keyboard Shortcuts: Full keyboard navigation (press ? to see)",
      "Onboarding Tutorial: Interactive guide for new users",
      "Execution History: View and replay past executions",
      "Flow Context: Data passing between nodes with variables",
      "Enhanced AI: Optimization score, risk areas, complexity analysis",
      "Duplicate nodes with Ctrl+D",
      "Better error handling during execution"
    ]
  },
  {
    version: "2.3.0",
    date: "November 25, 2025",
    title: "AI Integration & Advanced Features",
    type: "major",
    description: "Major update bringing AI-powered flow generation, API integrations, advanced execution visualization, export options, and real-time collaboration tools.",
    changes: [
      "AI Assistant: Generate flows from text descriptions",
      "AI Suggestions: Smart next-step recommendations",
      "AI Insights: Flow analysis and summaries",
      "Webhook nodes with custom auth (Bearer, API Key)",
      "API Call nodes to consume external APIs",
      "Execution Mode with real-time path highlighting",
      "Export flows as PNG, SVG, or JSON",
      "Collaboration chat for team communication"
    ]
  },
  {
    version: "2.2.0",
    date: "November 25, 2025",
    title: "Obsidian-Style Notes System",
    type: "feature",
    description: "Completely redesigned notes experience inspired by Obsidian, with unified sidebar, markdown editor, and enhanced file management.",
    changes: [
      "Unified Canvas & Notes sidebar panel",
      "Drag-and-drop file/folder organization",
      "Collapsible folder tree structure",
      "Customizable folder and note colors",
      "Full Markdown editor with preview",
      "Internal note linking with [[syntax]]"
    ]
  },
  {
    version: "2.1.0",
    date: "December 15, 2024",
    title: "JestFlow Planner Launch",
    type: "feature",
    description: "Introducing JestFlow, our new visual planner for artists. Create workflows, organize releases, and collaborate with your team.",
    changes: [
      "New drag-and-drop flow canvas",
      "Node-based workflow builder",
      "Real-time collaboration",
      "Integration with JestNotes"
    ]
  },
  {
    version: "2.0.5",
    date: "December 10, 2024",
    title: "Performance Improvements",
    type: "improvement",
    description: "Major performance optimizations across the platform for a smoother experience.",
    changes: [
      "50% faster page loads",
      "Optimized image loading",
      "Reduced memory usage",
      "Better mobile responsiveness"
    ]
  },
  {
    version: "2.0.4",
    date: "December 5, 2024",
    title: "Bug Fixes",
    type: "fix",
    description: "Addressed several community-reported issues and improved stability.",
    changes: [
      "Fixed notification delivery delays",
      "Resolved wallet connection issues",
      "Fixed community feed sorting",
      "Corrected JestCoin balance display"
    ]
  },
  {
    version: "2.0.0",
    date: "November 28, 2024",
    title: "Jestfly 2.0 Release",
    type: "major",
    description: "A complete redesign of the Jestfly platform with new features, improved UI, and better performance.",
    changes: [
      "All-new JestUI design system",
      "Enhanced artist dashboards",
      "New airdrop campaign tools",
      "Improved NFT marketplace",
      "Better booking management"
    ]
  },
  {
    version: "1.9.2",
    date: "November 15, 2024",
    title: "Community Features Update",
    type: "feature",
    description: "New community engagement features to help artists connect with their fans.",
    changes: [
      "Post reactions and emoji support",
      "Improved comment threading",
      "Artist verification badges",
      "Community polls"
    ]
  }
];

const typeConfig = {
  feature: { icon: Sparkles, color: "text-primary", badge: "default" },
  improvement: { icon: Zap, color: "text-emerald-400", badge: "success" },
  fix: { icon: Bug, color: "text-amber-400", badge: "warning" },
  major: { icon: Star, color: "text-purple-400", badge: "info" },
};

const Changelog = () => {
  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="max-w-4xl mx-auto px-6">
        {/* Header */}
        <SlideUp>
          <div className="text-center mb-16">
            <JBadge className="mb-4">
              <Wrench className="h-3 w-3 mr-1" />
              Updates
            </JBadge>
            <h1 className="text-4xl md:text-5xl font-bold text-textPrimary mb-4">
              Changelog
            </h1>
            <p className="text-lg text-textSecondary max-w-2xl mx-auto">
              Stay up to date with the latest features, improvements, and fixes 
              we're shipping to make Jestfly better for you.
            </p>
          </div>
        </SlideUp>

        {/* Timeline */}
        <div className="relative">
          {/* Vertical line */}
          <div className="absolute left-0 md:left-1/2 top-0 bottom-0 w-px bg-borderSubtle transform md:-translate-x-1/2" />

          <div className="space-y-12">
            {releases.map((release, idx) => {
              const config = typeConfig[release.type];
              const Icon = config.icon;
              const isLeft = idx % 2 === 0;

              return (
                <SlideUp key={release.version} delay={idx * 0.1}>
                  <div className={`relative flex items-start ${isLeft ? 'md:flex-row' : 'md:flex-row-reverse'}`}>
                    {/* Timeline dot */}
                    <div className="absolute left-0 md:left-1/2 w-10 h-10 bg-surface border border-borderSubtle rounded-full flex items-center justify-center transform -translate-x-1/2 z-10">
                      <Icon className={`h-5 w-5 ${config.color}`} />
                    </div>

                    {/* Content */}
                    <div className={`ml-12 md:ml-0 ${isLeft ? 'md:pr-16 md:w-1/2' : 'md:pl-16 md:w-1/2'}`}>
                      <JCard hover={false}>
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <JBadge variant={config.badge} size="sm" className="mb-2">
                              v{release.version}
                            </JBadge>
                            <h3 className="text-lg font-semibold text-textPrimary">
                              {release.title}
                            </h3>
                          </div>
                          <span className="text-sm text-textSecondary">{release.date}</span>
                        </div>
                        <p className="text-textSecondary text-sm mb-4">
                          {release.description}
                        </p>
                        <ul className="space-y-2">
                          {release.changes.map((change, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-textSecondary">
                              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                              {change}
                            </li>
                          ))}
                        </ul>
                      </JCard>
                    </div>
                  </div>
                </SlideUp>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Changelog;