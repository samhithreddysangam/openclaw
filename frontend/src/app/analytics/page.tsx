'use client';

import * as React from 'react';
import { BarChart3, TrendingUp, Users, MessageSquare, Image, ThumbsUp, AlertTriangle, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import api from '@/lib/api';
import { formatNumber } from '@/lib/utils';
import type { AnalyticsOverview, DailyAnalytics } from '@/types';

export default function AnalyticsPage() {
  const [overall, setOverall] = React.useState<AnalyticsOverview | null>(null);
  const [daily, setDaily] = React.useState<DailyAnalytics[]>([]);
  const [topCrops, setTopCrops] = React.useState<{ crop: string; count: number }[]>([]);
  const [topConditions, setTopConditions] = React.useState<{ condition_type: string; count: number }[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    loadAnalytics();
  }, []);

  async function loadAnalytics() {
    setLoading(true);
    try {
      const res = await api.getAnalytics(30);
      if (res.success && res.data) {
        setOverall(res.data.overall);
        setDaily(res.data.daily || []);
        setTopCrops(res.data.topCrops || []);
        setTopConditions(res.data.topConditions || []);
      }
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}><CardContent className="p-6"><div className="skeleton h-4 w-24 mb-2" /><div className="skeleton h-8 w-16" /></CardContent></Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Analytics</h1>
          <p className="text-muted-foreground">Comprehensive AI farming assistant metrics</p>
        </div>
        <Badge variant="outline" className="text-sm">
          <Calendar size={14} className="mr-1" /> Last 30 days
        </Badge>
      </div>

      {/* Main metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="hover-card border-l-4 border-l-primary">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-muted-foreground">Questions Answered</p>
              <MessageSquare size={16} className="text-primary" />
            </div>
            <p className="text-2xl font-bold">{formatNumber(overall?.questions_answered || 0)}</p>
          </CardContent>
        </Card>

        <Card className="hover-card border-l-4 border-l-blue-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-muted-foreground">Image Analyses</p>
              <Image size={16} className="text-blue-500" />
            </div>
            <p className="text-2xl font-bold">{formatNumber(overall?.image_analyses_completed || 0)}</p>
          </CardContent>
        </Card>

        <Card className="hover-card border-l-4 border-l-yellow-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-muted-foreground">Active Farmers</p>
              <Users size={16} className="text-yellow-500" />
            </div>
            <p className="text-2xl font-bold">{formatNumber(overall?.active_farmers || 0)}</p>
          </CardContent>
        </Card>

        <Card className="hover-card border-l-4 border-l-green-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-muted-foreground">Positive Feedback</p>
              <ThumbsUp size={16} className="text-green-500" />
            </div>
            <p className="text-2xl font-bold">{formatNumber(overall?.positive_feedback_count || 0)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Secondary metrics */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="hover-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-muted-foreground">Accuracy Score</p>
              <TrendingUp size={16} className="text-primary" />
            </div>
            <p className="text-3xl font-bold text-primary">
              {((overall?.accuracy_score || 0) * 100).toFixed(0)}%
            </p>
            <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-500"
                style={{ width: `${(overall?.accuracy_score || 0) * 100}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="hover-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-muted-foreground">Flagged Responses</p>
              <AlertTriangle size={16} className="text-red-500" />
            </div>
            <p className="text-3xl font-bold text-red-500">{formatNumber(overall?.flagged_responses || 0)}</p>
            <p className="text-xs text-muted-foreground mt-2">Requires review</p>
          </CardContent>
        </Card>

        <Card className="hover-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-muted-foreground">Total Users</p>
              <Users size={16} className="text-blue-500" />
            </div>
            <p className="text-3xl font-bold">{formatNumber(overall?.total_users || 0)}</p>
            <p className="text-xs text-muted-foreground mt-2">Registered farmers</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Daily Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Daily Activity Trend</CardTitle>
          </CardHeader>
          <CardContent>
            {daily.length > 0 ? (
              <div className="space-y-2">
                {daily.slice(-14).map((day) => {
                  const maxQuestions = Math.max(...daily.map(d => d.questions_answered), 1);
                  const percentage = (day.questions_answered / maxQuestions) * 100;
                  const date = new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                  return (
                    <div key={day.date} className="flex items-center gap-3">
                      <span className="w-16 text-xs text-muted-foreground">{date}</span>
                      <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-primary-400 to-primary-600" style={{ width: `${percentage}%` }} />
                      </div>
                      <span className="w-8 text-right text-xs font-medium">{day.questions_answered}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">No daily data available</p>
            )}
          </CardContent>
        </Card>

        {/* Top Crops */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Top Cultivated Crops</CardTitle>
          </CardHeader>
          <CardContent>
            {topCrops.length > 0 ? (
              <div className="space-y-3">
                {topCrops.map((crop, index) => {
                  const maxCount = Math.max(...topCrops.map(c => c.count), 1);
                  const percentage = (crop.count / maxCount) * 100;
                  return (
                    <div key={crop.crop} className="flex items-center gap-3">
                      <span className="w-6 text-sm text-muted-foreground">#{index + 1}</span>
                      <span className="w-24 text-sm font-medium">{crop.crop}</span>
                      <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-green-400 to-green-600"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-sm font-medium">{crop.count}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">No crop data available</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Conditions breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Diagnosis Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          {topConditions.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {topConditions.map((cond) => (
                <div key={cond.condition_type} className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">
                      {cond.condition_type === 'healthy' ? '🌿' :
                       cond.condition_type === 'disease' ? '🍂' :
                       cond.condition_type === 'pest_infestation' ? '🐛' :
                       cond.condition_type === 'nutrient_deficiency' ? '🧪' :
                       cond.condition_type === 'harvest' ? '🌾' : '❓'}
                    </span>
                    <span className="text-sm font-medium capitalize">
                      {cond.condition_type.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <Badge variant="secondary">{cond.count}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">No diagnosis data available</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
