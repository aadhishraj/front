'use client';

import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Loader2, SearchX } from 'lucide-react';
import { searchApi } from '@/lib/api';
import { ItemCard } from '@/components/ItemCard';
import { useDebounce } from '@/hooks/useDebounce';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'hybrid' | 'fulltext' | 'semantic'>('hybrid');
  const debouncedQuery = useDebounce(query, 400);

  const queryKey = ['search', debouncedQuery, mode];

  const { data, isLoading, isFetching } = useQuery({
    queryKey,
    queryFn: () => searchApi.search({ q: debouncedQuery, mode }),
    enabled: debouncedQuery.length >= 2,
    select: (res) => res.data.data,
  });

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-semibold text-gray-900 mb-6">Search</h1>

      {/* Search input */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="input pl-10 py-3 text-base"
          placeholder="Search your knowledge base…"
          autoFocus
        />
        {isFetching && debouncedQuery.length >= 2 && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-gray-400" />
        )}
      </div>

      {/* Mode selector */}
      <div className="flex gap-2 mb-6">
        {(
          [
            { label: 'Hybrid',     value: 'hybrid' as const },
            { label: 'Full-text',  value: 'fulltext' as const },
            { label: 'Semantic',   value: 'semantic' as const },
          ]
        ).map((m) => (
          <button
            key={m.value}
            onClick={() => setMode(m.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              mode === m.value
                ? 'bg-brand-600 text-white'
                : 'bg-white text-gray-500 border border-gray-200 hover:border-gray-300'
            }`}
          >
            {m.label}
          </button>
        ))}

        {data && (
          <span className="ml-auto text-xs text-gray-400 self-center">
            {data.total} results · {data.took}ms
          </span>
        )}
      </div>

      {/* Results */}
      {debouncedQuery.length < 2 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <Search className="w-10 h-10 text-gray-200 mb-3" />
          <p className="text-gray-400 text-sm">
            Type at least 2 characters to search
          </p>
        </div>
      ) : isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
        </div>
      ) : data?.results.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <SearchX className="w-10 h-10 text-gray-200 mb-3" />
          <p className="text-gray-700 font-medium mb-1">No results found</p>
          <p className="text-gray-400 text-sm">
            Try different keywords or switch to a different search mode
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {data?.results.map((item) => (
            <ItemCard key={item.id} item={item} queryKey={queryKey} />
          ))}
        </div>
      )}
    </div>
  );
}