'use client';

import { useQuery } from '@tanstack/react-query';
import { Archive, Loader2 } from 'lucide-react';
import { itemsApi } from '@/lib/api';
import { ItemCard } from '@/components/ItemCard';

export default function ArchivePage() {
  const queryKey = ['items', { archived: true }];

  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: () => itemsApi.list({ archived: true }),
    select: (res) => res.data.data,
  });

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="flex items-center gap-3 mb-6">
        <Archive className="w-6 h-6 text-gray-400" />
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Archive</h1>
          {data && (
            <p className="text-sm text-gray-400">{data.total} archived items</p>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
        </div>
      ) : data?.items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <Archive className="w-10 h-10 text-gray-200 mb-3" />
          <p className="text-gray-500 text-sm">No archived items yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {data?.items.map((item) => (
            <ItemCard key={item.id} item={item} queryKey={queryKey} />
          ))}
        </div>
      )}
    </div>
  );
}