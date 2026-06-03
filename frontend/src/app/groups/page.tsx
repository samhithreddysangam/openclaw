'use client';

import * as React from 'react';
import { Users, MessageSquare, Search, Sprout } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import api from '@/lib/api';
import { formatDate, truncate } from '@/lib/utils';
import type { Group } from '@/types';

export default function GroupsPage() {
  const [groups, setGroups] = React.useState<any[]>([]);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState('');

  React.useEffect(() => {
    loadGroups();
  }, []);

  async function loadGroups() {
    setLoading(true);
    try {
      const res = await api.getGroups();
      if (res.success && res.data) {
        const groupsData = Array.isArray(res.data) ? res.data : [];
        setGroups(groupsData);
        setTotal(groupsData.length);
      }
    } catch (error) {
      console.error('Failed to load groups:', error);
    } finally {
      setLoading(false);
    }
  }

  const filteredGroups = groups.filter(g =>
    !search || g.group_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">WhatsApp Groups</h1>
          <p className="text-muted-foreground">{total} active farming groups</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search groups..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 w-64"
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          [...Array(6)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="skeleton h-4 w-32 mb-2" />
                <div className="skeleton h-3 w-24 mb-1" />
                <div className="skeleton h-3 w-20" />
              </CardContent>
            </Card>
          ))
        ) : filteredGroups.length === 0 ? (
          <div className="col-span-full text-center py-12 text-muted-foreground">
            <Sprout size={48} className="mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">No groups yet</p>
            <p className="text-sm">Groups will appear once the WhatsApp bot is connected and active in farming communities</p>
          </div>
        ) : (
          filteredGroups.map((group) => (
            <Card key={group.id || group.group_jid} className="hover-card">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Users size={22} />
                    </div>
                    <div>
                      <h3 className="font-semibold">{truncate(group.group_name, 25)}</h3>
                      <p className="text-xs text-muted-foreground">
                        ID: {truncate(group.group_jid || group.group_id || 'N/A', 20)}
                      </p>
                    </div>
                  </div>
                  <Badge variant={group.active ? 'success' : 'secondary'} className="text-xs">
                    {group.active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MessageSquare size={14} />
                    {group.total_conversations || 0} conversations
                  </span>
                  <span className="flex items-center gap-1">
                    <Users size={14} />
                    {group.member_count || '—'} members
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {group.updated_at ? `Last active: ${formatDate(group.updated_at)}` : `Created: ${formatDate(group.created_at)}`}
                </p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
