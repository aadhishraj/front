'use client';

import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  ArrowLeft, ExternalLink, Clock, User,
  Globe, Loader2, Tag, BookOpen, Play,
} from 'lucide-react';
import { itemsApi, highlightsApi } from '@/lib/api';
import {
  formatDate, readingTimeLabel,
  ITEM_TYPE_LABELS, ITEM_TYPE_COLORS, cn,
} from '@/lib/utils';
import { useState } from 'react';

export default function ItemPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [highlightNote, setHighlightNote] = useState('');
  const [pendingHighlight, setPendingHighlight] = useState<{
    text: string;
    start: number;
    end: number;
  } | null>(null);

  const { data: itemData, isLoading } = useQuery({
    queryKey: ['item', id],
    queryFn: () => itemsApi.get(id),
    select: (res) => res.data.data.item,
  });

  const { data: highlights } = useQuery({
    queryKey: ['highlights', id],
    queryFn: () => highlightsApi.list(id),
    enabled: !!id,
    select: (res) => res.data.data.highlights,
  });

  const addHighlightMutation = useMutation({
    mutationFn: () =>
      highlightsApi.create(id, {
        text: pendingHighlight!.text,
        note: highlightNote || undefined,
        color: 'yellow',
        startOffset: pendingHighlight!.start,
        endOffset: pendingHighlight!.end,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['highlights', id] });
      toast.success('Highlight saved');
      setPendingHighlight(null);
      setHighlightNote('');
    },
  });

  const deleteHighlightMutation = useMutation({
    mutationFn: (highlightId: string) =>
      highlightsApi.delete(id, highlightId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['highlights', id] });
      toast.success('Highlight removed');
    },
  });

  const handleTextSelection = () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;

    const text = selection.toString().trim();
    if (text.length < 3) return;

    const range = selection.getRangeAt(0);
    setPendingHighlight({
      text,
      start: range.startOffset,
      end: range.endOffset,
    });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
      </div>
    );
  }

  if (!itemData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <p className="text-gray-500">Item not found</p>
        <button onClick={() => router.back()} className="btn-ghost mt-2">
          Go back
        </button>
      </div>
    );
  }

  const item = itemData;

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      {/* Back button */}
      <button
        onClick={() => router.back()}
        className="btn-ghost flex items-center gap-1.5 mb-6 -ml-2"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      {/* Article header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <span
            className={cn(
              'text-xs px-2 py-0.5 rounded font-medium',
              ITEM_TYPE_COLORS[item.type]
            )}
          >
            {ITEM_TYPE_LABELS[item.type]}
          </span>
          <span
            className={cn(
              'text-xs px-2 py-0.5 rounded',
              item.status === 'ready'
                ? 'bg-green-50 text-green-700'
                : item.status === 'failed'
                ? 'bg-red-50 text-red-600'
                : 'bg-yellow-50 text-yellow-700'
            )}
          >
            {item.status}
          </span>
        </div>

        <h1 className="text-2xl font-bold text-gray-900 leading-snug mb-3">
          {item.title}
        </h1>

        {/* Meta */}
        <div className="flex flex-wrap gap-4 text-sm text-gray-500">
          {item.author && (
            <span className="flex items-center gap-1.5">
              <User className="w-4 h-4" />
              {item.author}
            </span>
          )}
          {item.site_name && (
            <span className="flex items-center gap-1.5">
              <Globe className="w-4 h-4" />
              {item.site_name}
            </span>
          )}
          {item.reading_time && (
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              {readingTimeLabel(item.reading_time)}
            </span>
          )}
          <span>{formatDate(item.saved_at)}</span>
          {item.url && (
            
              <a href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-brand-600 hover:underline"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Original
            </a>
          )}
        </div>
      </div>

      {/* Cover image */}
      {item.cover_image_url && (
        <img
          src={item.cover_image_url}
          alt={item.title}
          className="w-full h-48 object-cover rounded-xl mb-6 bg-gray-100"
        />
      )}

      {/* Summary */}
      {item.summary && (
        <div className="bg-brand-50 border border-brand-100 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-2 mb-2">
            <BookOpen className="w-4 h-4 text-brand-600" />
            <span className="text-sm font-medium text-brand-700">AI Summary</span>
          </div>
          <p className="text-sm text-gray-700 leading-relaxed">{item.summary}</p>
        </div>
      )}

      {/* Tags */}
      {item.tags && item.tags.length > 0 && (
        <div className="flex items-center gap-2 mb-6 flex-wrap">
          <Tag className="w-4 h-4 text-gray-400" />
          {item.tags.map((tag) => (
            <span
              key={tag.id}
              className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full"
            >
              {tag.name}
            </span>
          ))}
        </div>
      )}

      {/* YouTube embed */}
      {item.type === 'youtube' && item.youtube_id && (
        <div className="aspect-video mb-6 rounded-xl overflow-hidden">
          <iframe
            src={`https://www.youtube.com/embed/${item.youtube_id}`}
            className="w-full h-full"
            allowFullScreen
            title={item.title}
          />
        </div>
      )}

      {/* Main content */}
      {item.text_content && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Tag className="w-4 h-4 text-gray-400" />
            <span className="text-xs text-gray-400">
              Select text to highlight
            </span>
          </div>
          <div
            className="prose prose-sm max-w-none text-gray-800 leading-relaxed
                       selection:bg-yellow-200 cursor-text"
            onMouseUp={handleTextSelection}
          >
            {item.text_content.split('\n').map((paragraph, i) =>
              paragraph.trim() ? (
                <p key={i} className="mb-3">
                  {paragraph}
                </p>
              ) : null
            )}
          </div>
        </div>
      )}

      {/* Pending highlight popup */}
      {pendingHighlight && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50
                        bg-white rounded-xl shadow-2xl border border-gray-200
                        p-4 w-80">
          <p className="text-sm font-medium text-gray-900 mb-2">Save highlight</p>
          <p className="text-xs text-gray-500 bg-yellow-50 rounded px-2 py-1 mb-3 line-clamp-2">
            "{pendingHighlight.text}"
          </p>
          <input
            value={highlightNote}
            onChange={(e) => setHighlightNote(e.target.value)}
            className="input text-sm mb-3"
            placeholder="Add a note (optional)"
          />
          <div className="flex gap-2">
            <button
              onClick={() => setPendingHighlight(null)}
              className="btn-secondary flex-1 text-xs"
            >
              Cancel
            </button>
            <button
              onClick={() => addHighlightMutation.mutate()}
              disabled={addHighlightMutation.isPending}
              className="btn-primary flex-1 text-xs"
            >
              Save
            </button>
          </div>
        </div>
      )}

      {/* Highlights panel */}
      {highlights && highlights.length > 0 && (
        <div className="mt-10 pt-8 border-t border-gray-100">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Play className="w-4 h-4 text-yellow-500" />
            Highlights ({highlights.length})
          </h3>
          <div className="space-y-3">
            {highlights.map((h) => (
              <div
                key={h.id}
                className="bg-yellow-50 border-l-4 border-yellow-400 pl-3 py-2 pr-3 rounded-r-lg group"
              >
                <p className="text-sm text-gray-800">{h.text}</p>
                {h.note && (
                  <p className="text-xs text-gray-500 mt-1 italic">{h.note}</p>
                )}
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs text-gray-400">
                    {formatDate(h.created_at)}
                  </span>
                  <button
                    onClick={() => deleteHighlightMutation.mutate(h.id)}
                    className="text-xs text-red-400 hover:text-red-600 opacity-0
                               group-hover:opacity-100 transition-opacity"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}