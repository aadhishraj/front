'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { X, ExternalLink, Loader2 } from 'lucide-react';
import { graphApi, GraphNode } from '@/lib/api';
import {
  cn, formatRelativeDate,
  ITEM_TYPE_COLORS, ITEM_TYPE_LABELS,
} from '@/lib/utils';

const LABEL_BG: Record<string, string> = {
  Person:     'bg-purple-100 text-purple-800',
  Company:    'bg-teal-100 text-teal-800',
  Concept:    'bg-orange-100 text-orange-800',
  Place:      'bg-blue-100 text-blue-800',
  Technology: 'bg-amber-100 text-amber-800',
};

interface NodePanelProps {
  node: GraphNode;
  onClose: () => void;
}

export function NodePanel({ node, onClose }: NodePanelProps) {
  const { data, isLoading } = useQuery({
    queryKey: ['graph-node-items', node.id],
    queryFn: () => graphApi.getNodeItems(node.id),
    select: (res) => res.data.data,
  });

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-start justify-between p-5 border-b border-gray-100">
        <div className="flex-1 min-w-0">
          <span
            className={cn(
              'text-xs font-semibold px-2 py-0.5 rounded mb-2 inline-block',
              LABEL_BG[node.label] ?? 'bg-gray-100 text-gray-600'
            )}
          >
            {node.label}
          </span>
          <h2 className="text-lg font-bold text-gray-900 leading-tight">
            {node.name}
          </h2>
          <p className="text-sm text-gray-400 mt-0.5">
            Mentioned in {node.item_count} item
            {node.item_count !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 transition-colors ml-3 shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Items list */}
      <div className="flex-1 overflow-y-auto p-5">
        <h3 className="text-xs font-semibold text-gray-400 uppercase
                       tracking-wider mb-3">
          Items mentioning this entity
        </h3>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-brand-600" />
          </div>
        ) : data?.items.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-8">
            No items found
          </p>
        ) : (
          <div className="space-y-3">
            {data?.items.map((item) => (
              <Link
                key={item.id}
                href={`/item/${item.id}`}
                className="block p-3 rounded-xl border border-gray-100
                           hover:border-brand-200 hover:bg-brand-50
                           transition-all group"
              >
                <div className="flex items-start gap-3">
                  {/* Cover or type badge */}
                  <div className="shrink-0">
                    {item.cover_image_url ? (
                      <img
                        src={item.cover_image_url}
                        alt=""
                        className="w-10 h-10 rounded-lg object-cover bg-gray-100"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-10 h-10 bg-gray-100 rounded-lg
                                      flex items-center justify-center">
                        <span
                          className={cn(
                            'text-xs font-medium px-1 py-0.5 rounded',
                            ITEM_TYPE_COLORS[item.type]
                          )}
                        >
                          {ITEM_TYPE_LABELS[item.type]?.[0]}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900
                                  group-hover:text-brand-700 transition-colors
                                  line-clamp-2 leading-snug">
                      {item.title}
                    </p>
                    {item.summary && (
                      <p className="text-xs text-gray-400 mt-1 line-clamp-2">
                        {item.summary}
                      </p>
                    )}
                    <p className="text-xs text-gray-300 mt-1">
                      {formatRelativeDate(item.saved_at)}
                    </p>
                  </div>

                  {item.url && (
                    
                     <a href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="shrink-0 text-gray-300 hover:text-brand-500
                                 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}