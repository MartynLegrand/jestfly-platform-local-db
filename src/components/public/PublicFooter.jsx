import React from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Sparkles, Twitter, Instagram, Youtube, Music } from "lucide-react";

const footerLinks = {
  platform: [
    { label: 'Store', path: 'PublicStore' },
    { label: 'Community', path: 'PublicCommunity' },
    { label: 'Airdrops', path: 'PublicAirdrop' },
    { label: 'NFT Marketplace', path: 'NFTMarketplace' },
  ],
  artists: [
    { label: 'Book Jestfly', path: 'PublicBookings' },
    { label: 'Press Kit', path: 'PublicPressKit' },
    { label: 'Become a Creator', path: 'Landing' },
    { label: 'Submit Demo', path: 'FanDemoSubmission' },
  ],
  company: [
    { label: 'About', path: 'About' },
    { label: 'Roadmap', path: 'Landing' },
    { label: 'Privacy', path: 'Landing' },
    { label: 'Terms', path: 'Landing' },
  ],
};

const socialLinks = [
  { icon: Twitter, href: '#', label: 'Twitter' },
  { icon: Instagram, href: '#', label: 'Instagram' },
  { icon: Youtube, href: '#', label: 'YouTube' },
  { icon: Music, href: '#', label: 'Spotify' },
];

const PublicFooter = () => {
  return (
    <footer className="bg-backgroundAlt border-t border-borderSubtle">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-12">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Link to={createPageUrl("Landing")} className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <span className="font-semibold text-textPrimary text-xl">
                Jestfly
              </span>
            </Link>
            <p className="text-textSecondary text-sm mb-6 max-w-xs">
              The future of artist-fan connection. Create, connect, and get rewarded.
            </p>
            <div className="flex items-center gap-4">
              {socialLinks.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 rounded-full bg-surface flex items-center justify-center text-textSecondary hover:text-primary hover:bg-primary/10 transition-colors"
                    aria-label={social.label}
                  >
                    <Icon className="h-5 w-5" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Links */}
          <div>
            <h3 className="text-sm font-semibold text-textPrimary mb-4">
              Platform
            </h3>
            <ul className="space-y-3">
              {footerLinks.platform.map((link) => (
                <li key={link.label}>
                  <Link
                    to={createPageUrl(link.path)}
                    className="text-sm text-textSecondary hover:text-textPrimary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-textPrimary mb-4">
              For Artists
            </h3>
            <ul className="space-y-3">
              {footerLinks.artists.map((link) => (
                <li key={link.label}>
                  <Link
                    to={createPageUrl(link.path)}
                    className="text-sm text-textSecondary hover:text-textPrimary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-textPrimary mb-4">
              Company
            </h3>
            <ul className="space-y-3">
              {footerLinks.company.map((link) => (
                <li key={link.label}>
                  <Link
                    to={createPageUrl(link.path)}
                    className="text-sm text-textSecondary hover:text-textPrimary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-12 pt-8 border-t border-borderSubtle flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-textSecondary text-center md:text-left">
            © {new Date().getFullYear()} Jestfly. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 md:gap-6 text-sm text-textSecondary">
            <a href="#" className="hover:text-textPrimary transition-colors">
              Privacy Policy
            </a>
            <a href="#" className="hover:text-textPrimary transition-colors">
              Terms of Service
            </a>
            <a href="#" className="hover:text-textPrimary transition-colors">
              Cookie Policy
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default PublicFooter;