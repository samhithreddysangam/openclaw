'use client';

import * as React from 'react';
import { Shield, AlertTriangle, ChevronLeft, ChevronRight, CheckCircle, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import api from '@/lib/api';
import { formatDate, truncate } from '@/lib/utils';
import type { SafetyFlag } from '@/types';

export default function SafetyPage() {
  const [flags, setFlags] = React.useState<SafetyFlag[]>([]);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const limit = 20;

  React.useEffect(() => {
    loadFlags();
  }, [page]);

  async function loadFlags() {
    setLoading(true);
    try {
      const res = await api.getSafetyFlags(page, limit);
      if (res.success && res.data) {
        setFlags(res.data as any);
        setTotal(res.total);
      }
    } catch (error) {
      console.error('Failed to load safety flags:', error);
    } finally {
      setLoading(false);
    }
  }

  const totalPages = Math.ceil(total / limit);

  const severityColors: Record<string, string> = {
    high: 'destructive',
    medium: 'warning',
    low: 'secondary',
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Safety Logs</h1>
          <p className="text-muted-foreground">{total} flagged responses requiring review</p>
        </div>
        <Badge variant="destructive" className="text-sm px-3 py-1">
          <Shield size={14} className="mr-1" /> Safety Monitor Active
        </Badge>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="hover-card border-l-4 border-l-red-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle size={20} className="text-red-500" />
              <div>
                <p className="text-xs text-muted-foreground">High Severity</p>
                <p className="text-lg font-bold text-red-500">
                  {flags.filter(f => f.severity === 'high').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover-card border-l-4 border-l-yellow-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle size={20} className="text-yellow-500" />
              <div>
                <p className="text-xs text-muted-foreground">Medium Severity</p>
                <p className="text-lg font-bold text-yellow-500">
                  {flags.filter(f => f.severity === 'medium').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover-card border-l-4 border-l-blue-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle size={20} className="text-blue-500" />
              <div>
                <p className="text-xs text-muted-foreground">Low Severity</p>
                <p className="text-lg font-bold text-blue-500">
                  {flags.filter(f => f.severity === 'low').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover-card border-l-4 border-l-green-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <CheckCircle size={20} className="text-green-500" />
              <div>
                <p className="text-xs text-muted-foreground">Reviewed</p>
                <p className="text-lg font-bold text-green-500">
                  {flags.filter(f => f.reviewed).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Flags Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Original Message</TableHead>
                <TableHead>AI Response</TableHead>
                <TableHead>Status</TableHead>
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
              ) : flags.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <Shield size={32} className="opacity-50" />
                      <p>No safety flags detected</p>
                      <p className="text-xs">Your safety system is working well!</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                flags.map((flag) => (
                  <TableRow key={flag.id} className="hover:bg-muted/50">
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{flag.user_name || 'Unknown'}</span>
                        <span className="text-xs text-muted-foreground">{truncate(flag.whatsapp_id || '', 15)}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs font-mono">
                        {flag.flag_type?.replace(/_/g, ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={(severityColors[flag.severity] || 'secondary') as any} className="text-xs uppercase">
                        {flag.severity}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <p className="text-sm truncate text-muted-foreground">{flag.original_message}</p>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <p className="text-sm truncate text-muted-foreground">{flag.ai_response}</p>
                    </TableCell>
                    <TableCell>
                      {flag.reviewed ? (
                        <Badge variant="success" className="text-xs flex items-center gap-1">
                          <CheckCircle size={10} /> Reviewed
                        </Badge>
                      ) : (
                        <Badge variant="warning" className="text-xs flex items-center gap-1">
                          <XCircle size={10} /> Pending
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(flag.created_at)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Pagination */}
      {total > limit && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {((page - 1) * limit) + 1}-{Math.min(page * limit, total)} of {total}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
              <ChevronLeft size={16} />
            </Button>
            <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
            <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
              <ChevronRight size={16} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
