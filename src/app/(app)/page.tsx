'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Loader2, Inbox } from 'lucide-react';
import { itemsApi } from '@/lib/api';
import { ItemCard } from '@/components/ItemCard';
import { AddItemModal } from '@/components/AddItemModal';

const FILTERS = [
  { label: 'All',      value: undefined },
  { label: 'Articles', value: 'article' },
  { label: 'Videos',   value: 'youtube' },
  { label: 'Products', value: 'product' },
  { label: 'Notes',    value: 'note' },
  { label: 'PDFs',     value: 'pdf' },
  { label: 'Reels',    value: 'reel' },
  { label: 'Profiles', value: 'profile' },
  { label: 'Jobs',     value: 'job' },
  { label: 'Recipes',  value: 'recipe' },
];

export default function DashboardPage() {
  const [typeFilter, setTypeFilter] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(false);

  const queryKey = ['items', { typeFilter, page }];

  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: () => itemsApi.list({ type: typeFilter, page, limit: 20 }),
    select: (res) => res.data.data,
  });

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">All items</h1>
          {data && (
            <p className="text-sm text-gray-400 mt-0.5">{data.total} saved items</p>
          )}
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add item
        </button>
      </div>

      {/* Type filters */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.label}
            onClick={() => { setTypeFilter(f.value); setPage(1); }}
            className={`shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              typeFilter === f.value
                ? 'bg-brand-600 text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
        </div>
      ) : data?.items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
            <Inbox className="w-7 h-7 text-gray-400" />
          </div>
          <h3 className="font-medium text-gray-700 mb-1">Nothing saved yet</h3>
          <p className="text-sm text-gray-400 mb-4">
            Save articles, videos, notes and more to build your knowledge base.
          </p>
          <button
            onClick={() => setShowAdd(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Save your first item
          </button>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {data?.items.map((item) => (
              <ItemCard key={item.id} item={item} queryKey={queryKey} />
            ))}
          </div>
          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="btn-secondary disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-gray-500">
                Page {page} of {data.totalPages}
              </span>
              <button
                disabled={page >= data.totalPages}
                onClick={() => setPage(page + 1)}
                className="btn-secondary disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {showAdd && <AddItemModal onClose={() => setShowAdd(false)} />}
    </div>
  );
}