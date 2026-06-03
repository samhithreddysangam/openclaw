'use client';

import * as React from 'react';
import { Image as ImageIcon, Search, ChevronLeft, ChevronRight, Camera, Wheat } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import api from '@/lib/api';
import { formatDate, getConditionLabel, getConditionIcon, getConfidenceColor, truncate } from '@/lib/utils';
import type { Diagnosis } from '@/types';

export default function ImagesPage() {
  const [diagnoses, setDiagnoses] = React.useState<Diagnosis[]>([]);
  const [stats, setStats] = React.useState<any>(null);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const limit = 20;

  React.useEffect(() => {
    loadData();
  }, [page]);

  async function loadData() {
    setLoading(true);
    try {
      const [statsRes, usersRes] = await Promise.all([
        api.getImageStats(),
        api.getUsers(1, 100),
      ]);

      if (statsRes.success && statsRes.data) {
        setStats(statsRes.data);
      }

      if (usersRes.success && usersRes.data) {
        // For demo, load diagnoses for first few users
        const allDiagnoses: Diagnosis[] = [];
        for (const user of usersRes.data.slice(0, 10)) {
          try {
            const historyRes = await api.getImageHistory(user.id, 1, 10);
            if (historyRes.success && historyRes.data) {
              allDiagnoses.push(...(historyRes.data as any[]));
              setTotal(prev => prev + (historyRes as any).total || 0);
            }
          } catch {}
        }
        setDiagnoses(allDiagnoses.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
      }
    } catch (error) {
      console.error('Failed to load image data:', error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Image Analysis</h1>
          <p className="text-muted-foreground">Plant disease detection and harvest recognition</p>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="hover-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <ImageIcon size={20} className="text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Analyses</p>
                <p className="text-lg font-bold">{stats?.total_analyses || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900">
                <Wheat size={20} className="text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Harvests Detected</p>
                <p className="text-lg font-bold">{stats?.harvest_detections || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100 dark:bg-red-900">
                <Camera size={20} className="text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Diseases</p>
                <p className="text-lg font-bold">{stats?.disease_detections || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900">
                <ImageIcon size={20} className="text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Avg Confidence</p>
                <p className="text-lg font-bold">{((stats?.avg_confidence || 0) * 100).toFixed(0)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Diagnoses table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Plant</TableHead>
                <TableHead>Condition</TableHead>
                <TableHead>Growth Stage</TableHead>
                <TableHead>Confidence</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Recommendations</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <div className="flex items-center justify-center gap-2 text-muted-foreground">
                      <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                      Loading...
                    </div>
                  </TableCell>
                </TableRow>
              ) : diagnoses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No image analyses yet
                  </TableCell>
                </TableRow>
              ) : (
                diagnoses.map((d) => (
                  <TableRow key={d.id} className="hover:bg-muted/50">
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{getConditionIcon(d.condition_type)}</span>
                        <span className="font-medium">{d.plant_type || 'Unknown Plant'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={
                        d.condition_type === 'healthy' ? 'success' :
                        d.condition_type === 'harvest' ? 'success' :
                        d.condition_type === 'disease' ? 'destructive' :
                        d.condition_type === 'pest_infestation' ? 'warning' : 'secondary'
                      } className="text-xs">
                        {d.condition_name || getConditionLabel(d.condition_type)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {d.growth_stage || '—'}
                    </TableCell>
                    <TableCell>
                      <span className={`text-sm font-medium ${getConfidenceColor(d.confidence_score)}`}>
                        {(d.confidence_score * 100).toFixed(0)}%
                      </span>
                    </TableCell>
                    <TableCell>
                      {d.is_harvest ? (
                        <Badge variant="success" className="text-xs">Harvest 🎉</Badge>
                      ) : (
                        <Badge variant="secondary" className="text-xs">Analysis</Badge>
                      )}
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <p className="text-sm text-muted-foreground truncate">
                        {d.recommendations || '—'}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(d.created_at)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
