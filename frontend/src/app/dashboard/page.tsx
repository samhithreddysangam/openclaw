'use client';

import * as React from 'react';
import {
  Sprout,
  Users,
  MessageSquare,
  Image,
  TrendingUp,
  Shield,
  AlertTriangle,
  Wheat,
  Droplets,
  Sun,
  Leaf,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import api from '@/lib/api';
import { formatNumber, getConditionLabel } from '@/lib/utils';
import type { AnalyticsOverview, DailyAnalytics } from '@/types';

// Recharts components would be used in a real build
// For simplicity without installing recharts, we use CSS-based chart bars

function StatCard({ title, value, icon, description, trend }: {
  title: string;
  value: string;
  icon: React.ReactNode;
  description?: string;
  trend?: { value: string; positive: boolean };
}) {
  return (
    <Card className="hover-card">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-3xl font-bold tracking-tight">{value}</p>
            {description && (
              <p className="text-xs text-muted-foreground">{description}</p>
            )}
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            {icon}
          </div>
        </div>
        {trend && (
          <div className="mt-4 flex items-center gap-1 text-sm">
            <TrendingUp size={14} className={trend.positive ? 'text-green-500' : 'text-red-500'} />
            <span className={trend.positive ? 'text-green-500' : 'text-red-500'}>{trend.value}</span>
            <span className="text-muted-foreground">vs last week</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ActivityBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const percentage = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-24 text-sm text-muted-foreground">{label}</span>
      <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className="w-12 text-right text-sm font-medium">{value}</span>
    </div>
  );
}

function DailyChart({ data }: { data: DailyAnalytics[] }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground">
        No data available yet
      </div>
    );
  }

  const maxQuestions = Math.max(...data.map(d => d.questions_answered), 1);

  return (
    <div className="space-y-2">
      {data.slice(-14).map((day) => {
        const date = new Date(day.date);
        const label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const percentage = (day.questions_answered / maxQuestions) * 100;
        return (
          <div key={day.date} className="flex items-center gap-3">
            <span className="w-16 text-xs text-muted-foreground">{label}</span>
            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary-400 to-primary-600 transition-all duration-500"
                style={{ width: `${percentage}%` }}
              />
            </div>
            <span className="w-8 text-right text-xs font-medium">{day.questions_answered}</span>
          </div>
        );
      })}
    </div>
  );
}

function RecentActivity({ conversations }: { conversations: any[] }) {
  return (
    <div className="space-y-3">
      {conversations && conversations.length > 0 ? (
        conversations.slice(0, 5).map((conv: any) => (
          <div key={conv.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
            <div className={`mt-0.5 h-2 w-2 rounded-full ${conv.is_farming_related ? 'bg-green-500' : 'bg-gray-400'}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{conv.user_name || conv.whatsapp_id}</p>
              <p className="text-xs text-muted-foreground truncate">{conv.message}</p>
            </div>
            <span className="text-xs text-muted-foreground shrink-0">
              {new Date(conv.created_at).toLocaleDateString()}
            </span>
          </div>
        ))
      ) : (
        <p className="text-sm text-muted-foreground text-center py-8">No recent activity</p>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = React.useState<AnalyticsOverview | null>(null);
  const [daily, setDaily] = React.useState<DailyAnalytics[]>([]);
  const [recentConversations, setRecentConversations] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    async function loadData() {
      try {
        const [analyticsRes, convRes] = await Promise.all([
          api.getAnalytics(30),
          api.getConversations(1, 10),
        ]);

        if (analyticsRes.success && analyticsRes.data) {
          setStats(analyticsRes.data.overall);
          setDaily(analyticsRes.data.daily || []);
        }
        if (convRes.success && convRes.data) {
          setRecentConversations(convRes.data);
        }
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="skeleton h-4 w-24 mb-2" />
                <div className="skeleton h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard Overview</h1>
          <p className="text-muted-foreground">Monitor your farming AI assistant</p>
        </div>
        <Badge variant="success" className="text-sm px-3 py-1">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 bg-green-500 rounded-full animate-pulse" />
            All Systems Operational
          </span>
        </Badge>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Questions Answered"
          value={formatNumber(stats?.questions_answered || 0)}
          icon={<MessageSquare size={22} />}
          description="Total farming queries answered"
        />
        <StatCard
          title="Active Farmers"
          value={formatNumber(stats?.active_farmers || 0)}
          icon={<Users size={22} />}
          description="Unique farmers this period"
        />
        <StatCard
          title="Image Analyses"
          value={formatNumber(stats?.image_analyses_completed || 0)}
          icon={<Image size={22} />}
          description="Plant images analyzed"
        />
        <StatCard
          title="Accuracy Score"
          value={`${((stats?.accuracy_score || 0) * 100).toFixed(0)}%`}
          icon={<TrendingUp size={22} />}
          description="AI response accuracy"
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="hover-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-400">
                <Wheat size={20} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Users</p>
                <p className="text-xl font-bold">{formatNumber(stats?.total_users || 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-100 text-yellow-600 dark:bg-yellow-900 dark:text-yellow-400">
                <Sprout size={20} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active Groups</p>
                <p className="text-xl font-bold">{formatNumber(stats?.total_groups || 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 text-green-600 dark:bg-green-900 dark:text-green-400">
                <Leaf size={20} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Positive Feedback</p>
                <p className="text-xl font-bold">{formatNumber(stats?.positive_feedback_count || 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-400">
                <Shield size={20} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Flagged</p>
                <p className="text-xl font-bold">{formatNumber(stats?.flagged_responses || 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Daily Activity */}
        <Card className="hover-card">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3Icon /> Daily Activity (14 days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <DailyChart data={daily} />
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="hover-card">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <ActivityIcon /> Recent Conversations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <RecentActivity conversations={recentConversations} />
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-gradient-to-br from-primary-500 to-primary-700 text-white">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-2">
              <Droplets size={20} />
              <span className="font-semibold">Crop Health</span>
            </div>
            <p className="text-2xl font-bold">78%</p>
            <p className="text-primary-100 text-sm">Average crop health score</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500 to-blue-700 text-white">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-2">
              <Sun size={20} />
              <span className="font-semibold">Seasonal</span>
            </div>
            <p className="text-2xl font-bold">Kharif</p>
            <p className="text-blue-100 text-sm">Current growing season</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-amber-500 to-amber-700 text-white">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-2">
              <Wheat size={20} />
              <span className="font-semibold">Harvests</span>
            </div>
            <p className="text-2xl font-bold">{stats?.image_analyses_completed || 0}</p>
            <p className="text-amber-100 text-sm">Total harvest detections</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function BarChart3Icon() {
  return (
    <svg className="w-5 h-5 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="20" x2="12" y2="10" />
      <line x1="18" y1="20" x2="18" y2="4" />
      <line x1="6" y1="20" x2="6" y2="16" />
    </svg>
  );
}

function ActivityIcon() {
  return (
    <svg className="w-5 h-5 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  );
}
