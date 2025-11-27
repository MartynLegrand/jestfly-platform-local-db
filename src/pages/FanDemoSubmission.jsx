import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { 
  Upload, Music, FileAudio, Link, Send, CheckCircle,
  AlertCircle, Info, Loader2
} from "lucide-react";
import { XPService } from "@/components/services/XPService";
import { NotificationService } from "@/components/services/NotificationService";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JTextarea from "@/components/ui/JTextarea";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import { toast } from "sonner";

const FanDemoSubmission = () => {
  const [formData, setFormData] = useState({
    artist_name: "",
    track_title: "",
    genre: "",
    description: "",
    streaming_link: "",
    social_link: "",
    email: ""
  });
  const [file, setFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleFileChange = async (e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.size > 50 * 1024 * 1024) {
        toast.error("File size must be under 50MB");
        return;
      }
      setFile(selectedFile);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.artist_name || !formData.track_title || !formData.email) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (!file && !formData.streaming_link) {
      toast.error("Please upload a file or provide a streaming link");
      return;
    }

    setIsSubmitting(true);
    
    try {
      let fileUrl = null;
      
      // Upload file if provided
      if (file) {
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        fileUrl = file_url;
      }
      
      // Create demo submission in Base44
      const demo = await base44.entities.DemoSubmission.create({
        artist_name: formData.artist_name,
        track_title: formData.track_title,
        genre: formData.genre,
        description: formData.description,
        file_url: fileUrl,
        streaming_link: formData.streaming_link,
        social_link: formData.social_link,
        email: formData.email,
        status: 'pending'
      });

      // Post to activity feed and award XP
      const user = await base44.auth.me().catch(() => null);
      if (user) {
        const profiles = await base44.entities.Profile.filter({ created_by: user.email }).catch(() => []);
        const profile = profiles[0];
        
        await base44.entities.ActivityFeed.create({
          activity_type: 'demo_submission',
          user_id: user.email,
          user_name: formData.artist_name,
          user_avatar: profile?.avatar_url,
          user_persona: profile?.persona_type || 'fan',
          title: formData.track_title,
          content: `Nova demo submetida: "${formData.track_title}" - ${formData.genre || 'Music'}`,
          media_url: fileUrl || null,
          media_type: fileUrl ? 'audio' : null,
          external_url: formData.streaming_link || null,
          reference_id: demo.id,
          reference_type: 'DemoSubmission',
          metadata: {
            genre: formData.genre,
            artist_name: formData.artist_name
          }
        });
        
        // Award XP for demo submission
        await XPService.awardXP(user.email, 'submit_demo');
        
        // Notify staff about new demo
        await NotificationService.notify('staff', {
          type: 'system',
          title: 'Nova Demo Recebida',
          message: `${formData.artist_name} enviou: "${formData.track_title}"`,
          priority: 'medium'
        });
      }
      
      setSubmitted(true);
      toast.success("Demo submitted successfully!");
    } catch (error) {
      toast.error("Failed to submit demo. Please try again.");
      console.error(error);
    }
    
    setIsSubmitting(false);
  };

  if (submitted) {
    return (
      <PageShell title="Demo Submission" subtitle="Share your music with Jestfly Records">
        <div className="max-w-xl mx-auto text-center py-16">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6"
          >
            <CheckCircle className="h-10 w-10 text-emerald-400" />
          </motion.div>
          <h2 className="text-2xl font-bold text-textPrimary mb-2">Demo Received!</h2>
          <p className="text-textSecondary mb-6">
            Thank you for your submission. Our A&R team will review your demo and get back to you within 2-4 weeks if we're interested.
          </p>
          <JButton onClick={() => { setSubmitted(false); setFormData({ artist_name: "", track_title: "", genre: "", description: "", streaming_link: "", social_link: "", email: "" }); setFile(null); }}>
            Submit Another Demo
          </JButton>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Demo Submission"
      subtitle="Share your music with Jestfly Records"
    >
      <div className="max-w-2xl mx-auto">
        {/* Info Banner */}
        <SlideUp>
          <JCard className="mb-6 bg-primary/10 border-primary/20">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="text-sm text-textPrimary font-medium">Submission Guidelines</p>
                <ul className="text-sm text-textSecondary mt-1 space-y-1">
                  <li>• Upload high-quality audio (MP3, WAV, FLAC - max 50MB)</li>
                  <li>• Or provide a streaming link (SoundCloud, Spotify, etc.)</li>
                  <li>• Include your contact info and social links</li>
                  <li>• Response time: 2-4 weeks if we're interested</li>
                </ul>
              </div>
            </div>
          </JCard>
        </SlideUp>

        {/* Submission Form */}
        <SlideUp delay={0.1}>
          <JCard>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Artist Info */}
              <div className="grid md:grid-cols-2 gap-4">
                <JInput
                  label="Artist/Producer Name *"
                  placeholder="Your stage name"
                  value={formData.artist_name}
                  onChange={(e) => setFormData({ ...formData, artist_name: e.target.value })}
                />
                <JInput
                  label="Track Title *"
                  placeholder="Name of your track"
                  value={formData.track_title}
                  onChange={(e) => setFormData({ ...formData, track_title: e.target.value })}
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <JInput
                  label="Genre"
                  placeholder="e.g., House, Techno, Hip-Hop"
                  value={formData.genre}
                  onChange={(e) => setFormData({ ...formData, genre: e.target.value })}
                />
                <JInput
                  label="Email *"
                  type="email"
                  placeholder="your@email.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <JTextarea
                label="About Your Track"
                placeholder="Tell us about your track, inspiration, etc."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
              />

              {/* File Upload */}
              <div>
                <label className="text-sm font-medium text-textPrimary block mb-2">
                  Upload Demo
                </label>
                <div 
                  className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                    file ? "border-emerald-500/50 bg-emerald-500/5" : "border-borderSubtle hover:border-primary/30"
                  }`}
                >
                  <input
                    type="file"
                    accept=".mp3,.wav,.flac,.aiff"
                    onChange={handleFileChange}
                    className="hidden"
                    id="demo-upload"
                  />
                  <label htmlFor="demo-upload" className="cursor-pointer">
                    {file ? (
                      <div className="flex items-center justify-center gap-3">
                        <FileAudio className="h-8 w-8 text-emerald-400" />
                        <div className="text-left">
                          <p className="text-textPrimary font-medium">{file.name}</p>
                          <p className="text-xs text-textSecondary">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <Upload className="h-10 w-10 text-textSecondary mx-auto mb-3" />
                        <p className="text-textPrimary font-medium">Drop your demo here</p>
                        <p className="text-sm text-textSecondary mt-1">MP3, WAV, FLAC up to 50MB</p>
                      </>
                    )}
                  </label>
                </div>
              </div>

              {/* Or Streaming Link */}
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-borderSubtle" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-surface px-4 text-sm text-textSecondary">or provide a link</span>
                </div>
              </div>

              <JInput
                label="Streaming Link"
                placeholder="https://soundcloud.com/... or https://open.spotify.com/..."
                icon={Link}
                value={formData.streaming_link}
                onChange={(e) => setFormData({ ...formData, streaming_link: e.target.value })}
              />

              <JInput
                label="Social Media Link"
                placeholder="Instagram, Twitter, or your website"
                icon={Link}
                value={formData.social_link}
                onChange={(e) => setFormData({ ...formData, social_link: e.target.value })}
              />

              {/* Submit */}
              <JButton 
                type="submit" 
                className="w-full" 
                disabled={isSubmitting}
                glow
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Submit Demo
                  </>
                )}
              </JButton>
            </form>
          </JCard>
        </SlideUp>
      </div>
    </PageShell>
  );
};

export default FanDemoSubmission;