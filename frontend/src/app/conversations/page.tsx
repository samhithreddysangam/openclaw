'use client';

import * as React from 'react';
import { MessageSquare, Search, ChevronLeft, ChevronRight, Flag, CheckCircle, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import api from '@/lib/api';
import { formatDate, truncate, getConfidenceColor } from '@/lib/utils';
import type { Conversation } from '@/types';

export default function ConversationsPage() {
  const [conversations, setConversations] = React.useState<Conversation[]>([]);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const limit = 50;

  React.useEffect(() => {
    loadConversations();
  }, [page]);

  async function loadConversations() {
    setLoading(true);
    try {
      const res = await api.getConversations(page, limit);
      if (res.success && res.data) {
        setConversations(res.data);
        setTotal(res.total);
      }
    } catch (error) {
      console.error('Failed to load conversations:', error);
    } finally {
      setLoading(false);
    }
  }

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Conversations</h1>
          <p className="text-muted-foreground">{total} total farming conversations</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="success" className="text-xs">Farming Related</Badge>
          <Badge variant="warning" className="text-xs">Flagged</Badge>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Group</TableHead>
                <TableHead>Message</TableHead>
                <TableHead>Response</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Confidence</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    <div className="flex items-center justify-center gap-2 text-muted-foreground">
                      <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                      Loading...
                    </div>
                  </TableCell>
                </TableRow>
              ) : conversations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    No conversations found
                  </TableCell>
                </TableRow>
              ) : (
                conversations.map((conv) => (
                  <TableRow key={conv.id} className="hover:bg-muted/50">
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-sm">{conv.user_name || 'Unknown'}</span>
                        <span className="text-xs text-muted-foreground">{truncate(conv.whatsapp_id || '', 15)}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {conv.group_name ? truncate(conv.group_name, 20) : '—'}
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <p className="text-sm truncate">{conv.message}</p>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <p className="text-sm text-muted-foreground truncate">{conv.response}</p>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={conv.is_farming_related ? 'success' : 'secondary'}
                        className="text-xs"
                      >
                        {conv.is_farming_related ? 'Farming' : 'Other'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className={`text-sm font-medium ${getConfidenceColor(conv.confidence_score)}`}>
                        {(conv.confidence_score * 100).toFixed(0)}%
                      </span>
                    </TableCell>
                    <TableCell>
                      {conv.flagged ? (
                        <Badge variant="destructive" className="text-xs flex items-center gap-1">
                          <Flag size={10} /> Flagged
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs flex items-center gap-1">
                          <CheckCircle size={10} /> Normal
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(conv.created_at)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Showing {((page - 1) * limit) + 1}-{Math.min(page * limit, total)} of {total}
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            <ChevronLeft size={16} />
          </Button>
          <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>
    </div>
  );
}
