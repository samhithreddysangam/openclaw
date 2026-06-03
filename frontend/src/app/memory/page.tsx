'use client';

import * as React from 'react';
import { Database, Search, Users, HardDrive, Plus, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import api from '@/lib/api';
import { formatDate } from '@/lib/utils';
import type { MemoryStats } from '@/types';

export default function MemoryPage() {
  const [stats, setStats] = React.useState<MemoryStats | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    loadMemoryStats();
  }, []);

  async function loadMemoryStats() {
    setLoading(true);
    try {
      const res = await api.getMemoryStats();
      if (res.success && res.data) {
        setStats(res.data);
      }
    } catch (error) {
      console.error('Failed to load memory stats:', error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Memory Database</h1>
          <p className="text-muted-foreground">ChromaDB vector storage for farming memories</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="hover-card bg-gradient-to-br from-primary-500 to-primary-700 text-white">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-3">
              <HardDrive size={24} />
              <h3 className="font-semibold">Total Memories</h3>
            </div>
            <p className="text-3xl font-bold">{loading ? '...' : (stats?.totalMemories || 0)}</p>
            <p className="text-primary-100 text-sm mt-1">Vector embeddings stored</p>
          </CardContent>
        </Card>

        <Card className="hover-card bg-gradient-to-br from-blue-500 to-blue-700 text-white">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-3">
              <Users size={24} />
              <h3 className="font-semibold">Unique Farmers</h3>
            </div>
            <p className="text-3xl font-bold">{loading ? '...' : (stats?.uniqueUsers || 0)}</p>
            <p className="text-blue-100 text-sm mt-1">Farmers with stored memories</p>
          </CardContent>
        </Card>

        <Card className="hover-card bg-gradient-to-br from-purple-500 to-purple-700 text-white">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-3">
              <Database size={24} />
              <h3 className="font-semibold">Collection</h3>
            </div>
            <p className="text-xl font-bold">agrifriend_memories</p>
            <p className="text-purple-100 text-sm mt-1">ChromaDB collection</p>
          </CardContent>
        </Card>
      </div>

      {/* RAG Info */}
      <Card>
        <CardHeader>
          <CardTitle>About RAG Memory System</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="p-4 rounded-lg bg-muted/50">
              <h4 className="font-semibold mb-2">How It Works</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  Farmer conversations are converted to vector embeddings
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  Embeddings stored in ChromaDB for fast similarity search
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  Before answering, AgriFriend searches relevant past context
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  Memory includes crops, diseases, treatments, and harvests
                </li>
              </ul>
            </div>

            <div className="p-4 rounded-lg bg-muted/50">
              <h4 className="font-semibold mb-2">Data Stored</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-green-500 mt-1">✓</span>
                  Crop cultivation history
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-500 mt-1">✓</span>
                  Previous disease diagnoses
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-500 mt-1">✓</span>
                  Treatments and recommendations
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-500 mt-1">✓</span>
                  Harvest outcomes and successes
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-500 mt-1">✓</span>
                  Image analysis results
                </li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
