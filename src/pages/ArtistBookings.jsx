import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Calendar, Clock, User, Check, X, Mail, 
  Video, MessageCircle, Filter
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import StatCard from "@/components/ui/StatCard";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { SlideUp } from "@/components/ui/FadeIn";

const mockBookings = [
  {
    id: 1,
    title: "Music Consultation",
    requester_name: "Alex Morrison",
    requester_email: "alex@example.com",
    booking_type: "consultation",
    date: "2024-12-20",
    time_slot: "14:00",
    duration_minutes: 60,
    status: "pending",
    notes: "Looking for feedback on my new EP"
  },
  {
    id: 2,
    title: "Collaboration Discussion",
    requester_name: "Sarah Kim",
    requester_email: "sarah@example.com",
    booking_type: "collaboration",
    date: "2024-12-22",
    time_slot: "16:00",
    duration_minutes: 45,
    status: "pending",
    notes: "Interested in a remix collaboration"
  },
  {
    id: 3,
    title: "Live Performance",
    requester_name: "Event Corp",
    requester_email: "events@corp.com",
    booking_type: "performance",
    date: "2024-12-25",
    time_slot: "20:00",
    duration_minutes: 120,
    status: "accepted",
    price: 500,
    notes: "Virtual NYE party performance"
  },
  {
    id: 4,
    title: "Interview Session",
    requester_name: "Music Blog",
    requester_email: "press@musicblog.com",
    booking_type: "interview",
    date: "2024-12-18",
    time_slot: "11:00",
    duration_minutes: 30,
    status: "completed",
    notes: "Article feature interview"
  },
];

const bookingTypeConfig = {
  consultation: { label: "Consultation", color: "text-blue-400", bg: "bg-blue-400/10" },
  collaboration: { label: "Collaboration", color: "text-purple-400", bg: "bg-purple-400/10" },
  performance: { label: "Performance", color: "text-emerald-400", bg: "bg-emerald-400/10" },
  interview: { label: "Interview", color: "text-amber-400", bg: "bg-amber-400/10" },
};

const statusConfig = {
  pending: { label: "Pending", variant: "warning" },
  accepted: { label: "Accepted", variant: "success" },
  rejected: { label: "Rejected", variant: "danger" },
  completed: { label: "Completed", variant: "secondary" },
  cancelled: { label: "Cancelled", variant: "secondary" },
};

const ArtistBookings = () => {
  const [filter, setFilter] = useState("pending");
  const queryClient = useQueryClient();

  const { data: bookings = mockBookings } = useQuery({
    queryKey: ['artist-bookings'],
    queryFn: () => base44.entities.Booking.list('-created_date', 50),
  });

  const updateBooking = useMutation({
    mutationFn: ({ id, status }) => base44.entities.Booking.update(id, { status }),
    onSuccess: () => queryClient.invalidateQueries(['artist-bookings']),
  });

  const displayBookings = (bookings.length > 0 ? bookings : mockBookings)
    .filter(b => filter === "all" || b.status === filter);

  const stats = {
    pending: mockBookings.filter(b => b.status === 'pending').length,
    accepted: mockBookings.filter(b => b.status === 'accepted').length,
    completed: mockBookings.filter(b => b.status === 'completed').length,
    totalEarnings: 2450
  };

  const handleAccept = (id) => updateBooking.mutate({ id, status: 'accepted' });
  const handleReject = (id) => updateBooking.mutate({ id, status: 'rejected' });

  return (
    <PageShell
      title="Bookings"
      subtitle="Manage booking requests and calendar"
    >
      {/* Stats */}
      <SectionBlock>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <SlideUp delay={0}>
            <StatCard title="Pending Requests" value={stats.pending} icon={Clock} />
          </SlideUp>
          <SlideUp delay={0.05}>
            <StatCard title="Upcoming" value={stats.accepted} icon={Calendar} />
          </SlideUp>
          <SlideUp delay={0.1}>
            <StatCard title="Completed" value={stats.completed} icon={Check} />
          </SlideUp>
          <SlideUp delay={0.15}>
            <StatCard 
              title="Total Earnings" 
              value={`${stats.totalEarnings} JC`} 
              icon={User}
            />
          </SlideUp>
        </div>
      </SectionBlock>

      {/* Tabs */}
      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList className="bg-surface border border-borderSubtle mb-6">
          <TabsTrigger value="pending" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            Pending ({stats.pending})
          </TabsTrigger>
          <TabsTrigger value="accepted" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            Upcoming
          </TabsTrigger>
          <TabsTrigger value="completed" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            Completed
          </TabsTrigger>
          <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            All
          </TabsTrigger>
        </TabsList>

        <div className="space-y-4">
          {displayBookings.map((booking, idx) => {
            const typeConfig = bookingTypeConfig[booking.booking_type] || bookingTypeConfig.consultation;
            const status = statusConfig[booking.status];

            return (
              <SlideUp key={booking.id} delay={idx * 0.05}>
                <JCard>
                  <div className="flex flex-col md:flex-row md:items-center gap-4">
                    {/* Info */}
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <JAvatar fallback={booking.requester_name} size="default" />
                        <div>
                          <h3 className="font-semibold text-textPrimary">{booking.title}</h3>
                          <p className="text-sm text-textSecondary">{booking.requester_name}</p>
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-3 mt-3">
                        <JBadge variant="outline" size="sm" className={typeConfig.bg}>
                          <span className={typeConfig.color}>{typeConfig.label}</span>
                        </JBadge>
                        <JBadge variant={status.variant} size="sm">
                          {status.label}
                        </JBadge>
                        <span className="text-sm text-textSecondary flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {booking.date}
                        </span>
                        <span className="text-sm text-textSecondary flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {booking.time_slot} ({booking.duration_minutes}min)
                        </span>
                        {booking.price && (
                          <span className="text-sm font-medium text-primary">
                            {booking.price} JC
                          </span>
                        )}
                      </div>

                      {booking.notes && (
                        <p className="text-sm text-textSecondary mt-3 italic">
                          "{booking.notes}"
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      {booking.status === 'pending' && (
                        <>
                          <JButton 
                            variant="success" 
                            size="sm"
                            onClick={() => handleAccept(booking.id)}
                          >
                            <Check className="h-4 w-4 mr-1" />
                            Accept
                          </JButton>
                          <JButton 
                            variant="danger" 
                            size="sm"
                            onClick={() => handleReject(booking.id)}
                          >
                            <X className="h-4 w-4 mr-1" />
                            Decline
                          </JButton>
                        </>
                      )}
                      {booking.status === 'accepted' && (
                        <>
                          <JButton variant="outline" size="sm">
                            <Video className="h-4 w-4 mr-1" />
                            Join
                          </JButton>
                          <JButton variant="ghost" size="sm">
                            <MessageCircle className="h-4 w-4" />
                          </JButton>
                        </>
                      )}
                      <JButton variant="ghost" size="sm">
                        <Mail className="h-4 w-4" />
                      </JButton>
                    </div>
                  </div>
                </JCard>
              </SlideUp>
            );
          })}

          {displayBookings.length === 0 && (
            <div className="text-center py-16">
              <Calendar className="h-12 w-12 text-textSecondary mx-auto mb-4" />
              <p className="text-textSecondary">No bookings found</p>
            </div>
          )}
        </div>
      </Tabs>
    </PageShell>
  );
};

export default ArtistBookings;