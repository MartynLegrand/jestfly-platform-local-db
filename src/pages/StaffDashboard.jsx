import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Users, FileText, AlertTriangle, CheckCircle, Clock,
  TrendingUp, MessageSquare, Flag, Shield, Activity
} from "lucide-react";
import { AuditService } from "@/components/services/AuditService";
import { NotificationService } from "@/components/services/NotificationService";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import StatCard from "@/components/ui/StatCard";
import { SlideUp } from "@/components/ui/FadeIn";
import { toast } from "sonner";

const pendingTasks = [
  { id: 1, type: "moderation", title: "Review flagged post", user: "user123", priority: "high", time: "5 min ago" },
  { id: 2, type: "support", title: "User verification request", user: "artist_luna", priority: "medium", time: "15 min ago" },
  { id: 3, type: "moderation", title: "Community guideline violation", user: "newuser456", priority: "high", time: "30 min ago" },
  { id: 4, type: "support", title: "JestCoin balance inquiry", user: "fan_mark", priority: "low", time: "1 hour ago" },
];

const recentActivity = [
  { id: 1, action: "Approved artist verification", user: "DJ Blaze", time: "2 hours ago", status: "success" },
  { id: 2, action: "Resolved support ticket", user: "fan_sarah", time: "3 hours ago", status: "success" },
  { id: 3, action: "Removed spam content", user: "spam_bot_123", time: "4 hours ago", status: "warning" },
  { id: 4, action: "Updated community post", user: "echo_music", time: "5 hours ago", status: "success" },
];

const StaffDashboard = () => {
  const [user, setUser] = useState(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
      } catch (e) {}
    };
    loadUser();
  }, []);

  // Fetch real pending demos for moderation
  const { data: pendingDemos = [] } = useQuery({
    queryKey: ['pending-demos'],
    queryFn: () => base44.entities.DemoSubmission.filter({ status: 'pending' }, '-created_date', 10),
  });

  // Fetch flagged posts for moderation
  const { data: flaggedPosts = [] } = useQuery({
    queryKey: ['flagged-posts'],
    queryFn: () => base44.entities.CommunityPost.filter({ is_pinned: false }, '-created_date', 5),
  });

  const handleTaskMutation = useMutation({
    mutationFn: async ({ entityType, entityId, action, userEmail }) => {
      if (entityType === 'DemoSubmission') {
        await base44.entities.DemoSubmission.update(entityId, { 
          status: action === 'resolved' ? 'reviewed' : 'rejected' 
        });
      }
      await AuditService.logModeration(action, user?.email, `${entityType} #${entityId} ${action}`);
      if (userEmail) {
        await NotificationService.notify(userEmail, {
          type: 'system',
          title: 'Atualização de Status',
          message: `Sua submissão foi ${action === 'resolved' ? 'revisada' : 'processada'}.`,
        });
      }
    },
    onSuccess: (_, { action }) => {
      queryClient.invalidateQueries(['pending-demos']);
      toast.success(`Task ${action} com sucesso!`);
    },
  });

  const handleTask = (taskId, action, entityType = 'task', userEmail = null) => {
    handleTaskMutation.mutate({ entityType, entityId: taskId, action, userEmail });
  };

  return (
    <PageShell
      title="Staff Dashboard"
      subtitle={`Welcome back, ${user?.full_name || 'Staff Member'}`}
    >
      {/* Stats */}
      <SectionBlock>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Pending Tasks"
            value="12"
            icon={Clock}
            change="-3 from yesterday"
            changeType="positive"
          />
          <StatCard
            title="Resolved Today"
            value="28"
            icon={CheckCircle}
            change="+5 from avg"
            changeType="positive"
          />
          <StatCard
            title="Flagged Content"
            value="4"
            icon={Flag}
            change="2 high priority"
            changeType="negative"
          />
          <StatCard
            title="Active Users"
            value="1.2K"
            icon={Users}
            change="+12% this week"
            changeType="positive"
          />
        </div>
      </SectionBlock>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Pending Tasks */}
        <div className="lg:col-span-2">
          <SectionBlock title="Pending Tasks" actions={
            <JButton variant="ghost" size="sm">View All</JButton>
          }>
            <div className="space-y-3">
              {pendingTasks.map((task, idx) => (
                <SlideUp key={task.id} delay={idx * 0.05}>
                  <JCard className="p-4">
                    <div className="flex items-center gap-4">
                      <div className={`p-2 rounded-lg ${
                        task.type === "moderation" ? "bg-amber-500/10" : "bg-blue-500/10"
                      }`}>
                        {task.type === "moderation" ? (
                          <Shield className={`h-5 w-5 ${task.priority === "high" ? "text-amber-400" : "text-amber-300"}`} />
                        ) : (
                          <MessageSquare className="h-5 w-5 text-blue-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-textPrimary">{task.title}</p>
                          <JBadge 
                            variant={task.priority === "high" ? "danger" : task.priority === "medium" ? "warning" : "secondary"}
                            size="sm"
                          >
                            {task.priority}
                          </JBadge>
                        </div>
                        <p className="text-sm text-textSecondary">@{task.user} • {task.time}</p>
                      </div>
                      <div className="flex gap-2">
                        <JButton 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleTask(task.id, "reviewed")}
                        >
                          Review
                        </JButton>
                        <JButton 
                          variant="success" 
                          size="sm"
                          onClick={() => handleTask(task.id, "resolved")}
                        >
                          <CheckCircle className="h-4 w-4" />
                        </JButton>
                      </div>
                    </div>
                  </JCard>
                </SlideUp>
              ))}
            </div>
          </SectionBlock>
        </div>

        {/* Recent Activity */}
        <div>
          <SectionBlock title="Recent Activity">
            <JCard>
              <div className="space-y-4">
                {recentActivity.map((activity, idx) => (
                  <div key={activity.id} className="flex items-start gap-3 pb-4 border-b border-borderSubtle last:border-0 last:pb-0">
                    <div className={`p-1.5 rounded-full ${
                      activity.status === "success" ? "bg-emerald-500/20" : "bg-amber-500/20"
                    }`}>
                      {activity.status === "success" ? (
                        <CheckCircle className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <AlertTriangle className="h-3 w-3 text-amber-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-textPrimary">{activity.action}</p>
                      <p className="text-xs text-textSecondary">@{activity.user} • {activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </JCard>
          </SectionBlock>

          {/* Quick Actions */}
          <SectionBlock title="Quick Actions">
            <div className="space-y-2">
              <JButton variant="outline" className="w-full justify-start">
                <Shield className="h-4 w-4 mr-2" />
                Moderation Queue
              </JButton>
              <JButton variant="outline" className="w-full justify-start">
                <MessageSquare className="h-4 w-4 mr-2" />
                Support Tickets
              </JButton>
              <JButton variant="outline" className="w-full justify-start">
                <Users className="h-4 w-4 mr-2" />
                User Management
              </JButton>
              <JButton variant="outline" className="w-full justify-start">
                <FileText className="h-4 w-4 mr-2" />
                Reports
              </JButton>
            </div>
          </SectionBlock>
        </div>
      </div>
    </PageShell>
  );
};

export default StaffDashboard;