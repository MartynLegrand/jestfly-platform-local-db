import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Mail, Phone, MapPin, Instagram, Twitter, 
  Youtube, ExternalLink, Copy, Check, Globe
} from 'lucide-react';
import { cn } from '@/lib/utils';
import JButton from '@/components/ui/JButton';
import { toast } from 'sonner';

const ContactCard = ({ contact, index }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(contact.value);
    setCopied(true);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      viewport={{ once: true }}
      whileHover={{ y: -5, scale: 1.02 }}
      className="group relative"
    >
      <div className="absolute -inset-1 bg-gradient-to-r from-purple-500/20 to-blue-500/20 rounded-2xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity" />
      
      <div className="relative p-5 rounded-xl bg-white/[0.02] border border-white/5 hover:border-white/10 transition-all">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center shrink-0">
            <contact.icon className="h-5 w-5 text-purple-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-gray-500 mb-1">{contact.label}</p>
            <a 
              href={contact.href}
              className="text-white font-medium hover:text-purple-400 transition-colors break-all"
            >
              {contact.value}
            </a>
          </div>
          <button
            onClick={handleCopy}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-400" />
            ) : (
              <Copy className="h-4 w-4 text-gray-400" />
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
};

const SocialCard = ({ social, index }) => (
  <motion.a
    href={social.href}
    target="_blank"
    rel="noopener noreferrer"
    initial={{ opacity: 0, scale: 0.8 }}
    whileInView={{ opacity: 1, scale: 1 }}
    transition={{ delay: index * 0.1 }}
    viewport={{ once: true }}
    whileHover={{ y: -5, scale: 1.05 }}
    className="group relative"
  >
    <div 
      className="absolute -inset-1 rounded-2xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity"
      style={{ background: `linear-gradient(135deg, ${social.color}40, transparent)` }}
    />
    
    <div className="relative p-6 rounded-xl bg-white/[0.02] border border-white/5 hover:border-white/10 transition-all text-center">
      <div 
        className="w-14 h-14 rounded-xl mx-auto mb-3 flex items-center justify-center transition-all group-hover:scale-110"
        style={{ backgroundColor: `${social.color}20` }}
      >
        <social.icon className="h-7 w-7" style={{ color: social.color }} />
      </div>
      <p className="font-medium text-white mb-1">{social.label}</p>
      <p className="text-sm text-gray-500">{social.handle}</p>
      <ExternalLink className="h-4 w-4 text-gray-500 mx-auto mt-2 opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  </motion.a>
);

export default function ContactSection3D({
  contacts = [],
  socials = [],
  artistName = 'Artist',
}) {
  const defaultContacts = [
    { label: 'Booking', value: 'booking@artist.com', icon: Mail, href: 'mailto:booking@artist.com' },
    { label: 'Press', value: 'press@artist.com', icon: Mail, href: 'mailto:press@artist.com' },
    { label: 'Management', value: 'mgmt@artist.com', icon: Mail, href: 'mailto:mgmt@artist.com' },
  ];

  const defaultSocials = [
    { label: 'Instagram', handle: '@artist', icon: Instagram, href: '#', color: '#E4405F' },
    { label: 'Twitter', handle: '@artist', icon: Twitter, href: '#', color: '#1DA1F2' },
    { label: 'YouTube', handle: 'Artist', icon: Youtube, href: '#', color: '#FF0000' },
    { label: 'Website', handle: 'artist.com', icon: Globe, href: '#', color: '#8B5CF6' },
  ];

  const displayContacts = contacts.length > 0 ? contacts : defaultContacts;
  const displaySocials = socials.length > 0 ? socials : defaultSocials;

  return (
    <section className="relative py-24 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-purple-500/5 to-transparent" />
      
      {/* Floating orbs */}
      <motion.div
        animate={{ y: [0, -20, 0], x: [0, 10, 0] }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute top-1/4 left-1/4 w-64 h-64 bg-purple-500/10 rounded-full blur-[80px]"
      />
      <motion.div
        animate={{ y: [0, 20, 0], x: [0, -10, 0] }}
        transition={{ duration: 12, repeat: Infinity }}
        className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-blue-500/10 rounded-full blur-[60px]"
      />

      <div className="relative z-10 max-w-5xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-12">
          {/* Contact Info */}
          <div>
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="mb-8"
            >
              <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">Get in Touch</h2>
              <p className="text-gray-400">
                For inquiries, collaborations, or booking requests
              </p>
            </motion.div>

            <div className="space-y-4">
              {displayContacts.map((contact, idx) => (
                <ContactCard key={contact.label} contact={contact} index={idx} />
              ))}
            </div>
          </div>

          {/* Social Media */}
          <div>
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="mb-8"
            >
              <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">Follow {artistName}</h2>
              <p className="text-gray-400">
                Stay updated with the latest news and releases
              </p>
            </motion.div>

            <div className="grid grid-cols-2 gap-4">
              {displaySocials.map((social, idx) => (
                <SocialCard key={social.label} social={social} index={idx} />
              ))}
            </div>
          </div>
        </div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-16 text-center"
        >
          <div className="inline-block p-8 rounded-2xl bg-gradient-to-br from-purple-500/10 to-blue-500/10 border border-white/5">
            <h3 className="text-xl font-bold text-white mb-2">Ready to Book {artistName}?</h3>
            <p className="text-gray-400 mb-6">
              Available for performances, collaborations, and more
            </p>
            <JButton glow size="lg">
              Submit Booking Request
            </JButton>
          </div>
        </motion.div>
      </div>
    </section>
  );
}