'use client';

import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Loader2, Folder } from 'lucide-react';
import { itemsApi, collectionsApi } from '@/lib/api';
import { ItemCard } from '@/components/ItemCard';
import { AddItemModal } from '@/components/AddItemModal';

export default function CollectionPage() {
  const { id } = useParams<{ id: string }>();
  const [showAdd, setShowAdd] = useState(false);

  const { data: collections } = useQuery({
    queryKey: ['collections'],
    queryFn: () => collectionsApi.list(),
    select: (res) => res.data.data.collections,
  });

  const collection = collections?.find((c) => c.id === id);

  const queryKey = ['items', { collectionId: id }];

  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: () => itemsApi.list({ collectionId: id }),
    select: (res) => res.data.data,
  });

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: collection?.color ?? '#6366f1' }}
          >
            <Folder className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              {collection?.name ?? 'Collection'}
            </h1>
            {data && (
              <p className="text-sm text-gray-400">{data.total} items</p>
            )}
          </div>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add item
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
        </div>
      ) : data?.items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <Folder className="w-10 h-10 text-gray-200 mb-3" />
          <p className="text-gray-500 text-sm">This collection is empty</p>
          <button
            onClick={() => setShowAdd(true)}
            className="btn-primary mt-4 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add first item
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {data?.items.map((item) => (
            <ItemCard key={item.id} item={item} queryKey={queryKey} />
          ))}
        </div>
      )}

      {showAdd && (
        <AddItemModal
          onClose={() => setShowAdd(false)}
          collectionId={id}
        />
      )}
    </div>
  );
}