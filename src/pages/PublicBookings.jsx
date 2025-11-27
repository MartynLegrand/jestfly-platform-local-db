import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Calendar, Mail, Phone, User, Building2, MessageSquare,
  Send, CheckCircle, Sparkles, Music, Mic, Users, Briefcase
} from "lucide-react";
import { AuditService } from "@/components/services/AuditService";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JBadge from "@/components/ui/JBadge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SlideUp } from "@/components/ui/FadeIn";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import { toast } from "sonner";

const bookingTypes = [
  { id: 'show_date', label: 'Show / Performance', icon: Music, description: 'Book for a live performance or DJ set' },
  { id: 'meeting', label: 'Meeting / Call', icon: Users, description: 'Schedule a video call or in-person meeting' },
  { id: 'collaboration', label: 'Collaboration', icon: Sparkles, description: 'Propose a musical or creative collaboration' },
  { id: 'interview', label: 'Interview / Press', icon: Mic, description: 'Request an interview for media or podcast' },
  { id: 'brand_partnership', label: 'Brand Partnership', icon: Briefcase, description: 'Discuss brand deals or sponsorships' },
];

const budgetRanges = [
  { id: 'to_discuss', label: 'To discuss' },
  { id: 'under_5k', label: 'Under $5,000' },
  { id: '5k_10k', label: '$5,000 - $10,000' },
  { id: '10k_25k', label: '$10,000 - $25,000' },
  { id: '25k_50k', label: '$25,000 - $50,000' },
  { id: '50k_100k', label: '$50,000 - $100,000' },
  { id: 'over_100k', label: 'Over $100,000' },
];

const PublicBookings = () => {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    requester_name: '',
    requester_email: '',
    requester_phone: '',
    company_or_project: '',
    booking_type: 'show_date',
    message_details: '',
    budget_range: 'to_discuss',
    event_location: '',
    expected_audience: '',
  });

  const submitMutation = useMutation({
    mutationFn: async (data) => {
      // Create booking request
      const booking = await base44.entities.BookingRequest.create({
        ...data,
        artist_requested: 'jestfly', // Default to main artist
        artist_name: 'Jestfly',
        status: 'pending_review',
        expected_audience: data.expected_audience ? parseInt(data.expected_audience) : null,
      });

      // Create notification for admin
      await base44.entities.Notification.create({
        user_id: 'admin',
        type: 'booking',
        title: 'New Booking Request',
        message: `${data.requester_name} (${data.company_or_project || 'Individual'}) - ${bookingTypes.find(t => t.id === data.booking_type)?.label}`,
        reference_id: booking.id,
        priority: 'high',
      });

      // Send confirmation email
      await base44.integrations.Core.SendEmail({
        to: data.requester_email,
        subject: 'Booking Request Received - Jestfly',
        body: `
Hello ${data.requester_name},

Thank you for your booking request! We have received your inquiry and will get back to you shortly.

Request Details:
- Type: ${bookingTypes.find(t => t.id === data.booking_type)?.label}
- Budget Range: ${budgetRanges.find(b => b.id === data.budget_range)?.label}
${data.event_location ? `- Location: ${data.event_location}` : ''}

Our team will review your request and contact you within 24-48 hours.

Best regards,
Jestfly Team
        `
      });

      // Audit log
      await AuditService.log('public_booking_request', {
        entity_type: 'BookingRequest',
        entity_id: booking.id,
        booking_type: data.booking_type,
        requester_email: data.requester_email,
      });

      return booking;
    },
    onSuccess: () => {
      setSubmitted(true);
      toast.success('Booking request submitted!');
    },
    onError: (err) => {
      toast.error('Failed to submit. Please try again.');
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!form.requester_name || !form.requester_email || !form.requester_phone) {
      toast.error('Please fill in all required fields');
      return;
    }

    submitMutation.mutate(form);
  };

  const updateForm = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader currentPage="bookings" />
      
      <main className="max-w-4xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          {submitted ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-20"
            >
              <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="h-10 w-10 text-emerald-400" />
              </div>
              <h1 className="text-3xl font-bold text-textPrimary mb-4">
                Request Received!
              </h1>
              <p className="text-textSecondary max-w-md mx-auto mb-8">
                Thank you for your interest. We'll review your request and get back to you within 24-48 hours.
              </p>
              <JBadge variant="success" size="lg">
                <Mail className="h-4 w-4 mr-2" />
                Confirmation sent to {form.requester_email}
              </JBadge>
            </motion.div>
          ) : (
            <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {/* Hero */}
              <div className="text-center mb-12">
                <SlideUp>
                  <JBadge variant="warning" className="mb-4">
                    <Calendar className="h-3 w-3 mr-1" />
                    Bookings
                  </JBadge>
                  <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-textPrimary mb-4">
                    Book Jestfly
                  </h1>
                  <p className="text-textSecondary max-w-2xl mx-auto">
                    Request a performance, collaboration, interview, or meeting. 
                    We'll get back to you within 24-48 hours.
                  </p>
                </SlideUp>
              </div>

              {/* Booking Type Selection */}
              <SlideUp delay={0.1}>
                <div className="mb-8">
                  <label className="block text-sm font-medium text-textPrimary mb-3">
                    What type of booking?
                  </label>
                  <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {bookingTypes.map((type) => {
                      const Icon = type.icon;
                      const isSelected = form.booking_type === type.id;
                      return (
                        <button
                          key={type.id}
                          type="button"
                          onClick={() => updateForm('booking_type', type.id)}
                          className={`p-4 rounded-xl border text-left transition-all ${
                            isSelected 
                              ? 'bg-primary/10 border-primary/50' 
                              : 'bg-surface border-borderSubtle hover:border-primary/30'
                          }`}
                        >
                          <Icon className={`h-5 w-5 mb-2 ${isSelected ? 'text-primary' : 'text-textSecondary'}`} />
                          <p className={`font-medium ${isSelected ? 'text-primary' : 'text-textPrimary'}`}>
                            {type.label}
                          </p>
                          <p className="text-xs text-textSecondary mt-1">
                            {type.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </SlideUp>

              {/* Form */}
              <SlideUp delay={0.2}>
                <JCard className="p-6 md:p-8">
                  <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Contact Info */}
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-textPrimary mb-2">
                          Full Name *
                        </label>
                        <JInput
                          icon={User}
                          placeholder="Your full name"
                          value={form.requester_name}
                          onChange={(e) => updateForm('requester_name', e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-textPrimary mb-2">
                          Company / Project
                        </label>
                        <JInput
                          icon={Building2}
                          placeholder="Company or project name"
                          value={form.company_or_project}
                          onChange={(e) => updateForm('company_or_project', e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-textPrimary mb-2">
                          Email *
                        </label>
                        <JInput
                          icon={Mail}
                          type="email"
                          placeholder="your@email.com"
                          value={form.requester_email}
                          onChange={(e) => updateForm('requester_email', e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-textPrimary mb-2">
                          Phone *
                        </label>
                        <JInput
                          icon={Phone}
                          type="tel"
                          placeholder="+1 (555) 000-0000"
                          value={form.requester_phone}
                          onChange={(e) => updateForm('requester_phone', e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    {/* Event Details */}
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-textPrimary mb-2">
                          Budget Range
                        </label>
                        <Select 
                          value={form.budget_range} 
                          onValueChange={(v) => updateForm('budget_range', v)}
                        >
                          <SelectTrigger className="bg-surface border-borderSubtle">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-surface border-borderSubtle">
                            {budgetRanges.map(range => (
                              <SelectItem key={range.id} value={range.id}>
                                {range.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-textPrimary mb-2">
                          Event Location
                        </label>
                        <JInput
                          placeholder="City, Venue, or Online"
                          value={form.event_location}
                          onChange={(e) => updateForm('event_location', e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Message */}
                    <div>
                      <label className="block text-sm font-medium text-textPrimary mb-2">
                        Tell us more about your request
                      </label>
                      <Textarea
                        placeholder="Describe your event, preferred dates, special requirements..."
                        className="min-h-[120px] bg-surface border-borderSubtle text-textPrimary"
                        value={form.message_details}
                        onChange={(e) => updateForm('message_details', e.target.value)}
                      />
                    </div>

                    {/* Submit */}
                    <div className="flex justify-end pt-4">
                      <JButton 
                        type="submit" 
                        glow 
                        size="lg"
                        disabled={submitMutation.isPending}
                      >
                        {submitMutation.isPending ? (
                          'Sending...'
                        ) : (
                          <>
                            <Send className="h-4 w-4 mr-2" />
                            Submit Request
                          </>
                        )}
                      </JButton>
                    </div>
                  </form>
                </JCard>
              </SlideUp>

              {/* Info */}
              <SlideUp delay={0.3}>
                <div className="mt-8 text-center text-sm text-textSecondary">
                  <p>
                    By submitting, you agree to be contacted regarding your booking request.
                  </p>
                  <p className="mt-2">
                    For urgent inquiries, email <a href="mailto:bookings@jestfly.com" className="text-primary hover:underline">bookings@jestfly.com</a>
                  </p>
                </div>
              </SlideUp>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <PublicFooter />
    </div>
  );
};

export default PublicBookings;