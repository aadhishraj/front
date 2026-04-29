'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  CheckCircle, Clock, SkipForward,
  Loader2, ChevronRight, Calendar, Sparkles,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { cn, formatRelativeDate, ITEM_TYPE_COLORS, ITEM_TYPE_LABELS } from '@/lib/utils';

interface DueItem {
  item_id: string;
  title: string;
  type: string;
  cover_image_url: string | null;
  summary: string | null;
  url: string | null;
  reading_time: number | null;
  next_resurface: string;
  interval_days: number;
  repetitions: number;
}

interface ResurfaceData {
  dueItems: DueItem[];
  stats: {
    dueToday: number;
    reviewedAllTime: number;
    totalQueued: number;
  };
  upcoming: Array<{ date: string; count: number }>;
}

const QUALITY_BUTTONS = [
  { quality: 1, label: 'Forgot',    color: 'bg-red-100 text-red-700 hover:bg-red-200',    emoji: '😔' },
  { quality: 2, label: 'Hard',      color: 'bg-orange-100 text-orange-700 hover:bg-orange-200', emoji: '😐' },
  { quality: 3, label: 'OK',        color: 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200', emoji: '🙂' },
  { quality: 4, label: 'Good',      color: 'bg-green-100 text-green-700 hover:bg-green-200',    emoji: '😊' },
  { quality: 5, label: 'Perfect',   color: 'bg-brand-100 text-brand-700 hover:bg-brand-200',   emoji: '🎯' },
];

export default function ReviewPage() {
  const queryClient = useQueryClient();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ['resurface'],
    queryFn: () =>
      apiClient
        .get<{ success: boolean; data: ResurfaceData }>('/api/resurface')
        .then((r) => r.data.data),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ itemId, quality }: { itemId: string; quality: number }) =>
      apiClient.post(`/api/resurface/${itemId}/review`, { quality }),
    onSuccess: (_, { quality }) => {
      setReviewedCount((c) => c + 1);
      const nextIndex = currentIndex + 1;
      if (data && nextIndex >= data.dueItems.length) {
        setSessionComplete(true);
      } else {
        setCurrentIndex(nextIndex);
        setShowAnswer(false);
      }
    },
    onError: () => toast.error('Failed to submit review'),
  });

  const snoozeMutation = useMutation({
    mutationFn: (itemId: string) =>
      apiClient.post(`/api/resurface/${itemId}/snooze`),
    onSuccess: () => {
      toast.success('Snoozed until tomorrow');
      const nextIndex = currentIndex + 1;
      if (data && nextIndex >= data.dueItems.length) {
        setSessionComplete(true);
      } else {
        setCurrentIndex(nextIndex);
        setShowAnswer(false);
      }
    },
  });

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
      </div>
    );
  }

  const dueItems = data?.dueItems ?? [];
  const stats = data?.stats;
  const currentItem = dueItems[currentIndex];

  // ── Session complete screen ───────────────────────────────────────────────
  if (sessionComplete || dueItems.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-12">
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center
                          justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {dueItems.length === 0
              ? "You're all caught up!"
              : `Session complete!`}
          </h1>
          <p className="text-gray-500">
            {dueItems.length === 0
              ? 'No items due for review right now.'
              : `You reviewed ${reviewedCount} item${reviewedCount !== 1 ? 's' : ''} today.`}
          </p>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-3 gap-4 mb-8">
            {[
              { label: 'Due today',       value: stats.dueToday },
              { label: 'Total queued',    value: stats.totalQueued },
              { label: 'Reviewed total',  value: stats.reviewedAllTime },
            ].map((s) => (
              <div key={s.label} className="card p-4 text-center">
                <div className="text-2xl font-bold text-brand-600">{s.value}</div>
                <div className="text-xs text-gray-400 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Upcoming */}
        {data?.upcoming && data.upcoming.length > 0 && (
          <div className="card p-5 mb-6">
            <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-brand-600" />
              Coming up
            </h3>
            <div className="space-y-2">
              {data.upcoming.map((day) => (
                <div
                  key={day.date}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="text-gray-600">
                    {new Date(day.date).toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                  <span className="font-medium text-brand-600">
                    {day.count} item{Number(day.count) !== 1 ? 's' : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-center">
          <Link href="/" className="btn-primary flex items-center gap-2">
            Back to library
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  // ── Active review card ────────────────────────────────────────────────────
  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-brand-600" />
          <h1 className="font-semibold text-gray-900">Daily review</h1>
        </div>
        <div className="text-sm text-gray-400">
          {currentIndex + 1} / {dueItems.length}
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-gray-100 rounded-full mb-8 overflow-hidden">
        <div
          className="h-full bg-brand-600 rounded-full transition-all duration-500"
          style={{ width: `${(currentIndex / dueItems.length) * 100}%` }}
        />
      </div>

      {/* Review card */}
      {currentItem && (
        <div className="card p-6 mb-6">
          {/* Item type + meta */}
          <div className="flex items-center gap-2 mb-4">
            <span
              className={cn(
                'text-xs px-2 py-0.5 rounded font-medium',
                ITEM_TYPE_COLORS[currentItem.type]
              )}
            >
              {ITEM_TYPE_LABELS[currentItem.type]}
            </span>
            <span className="text-xs text-gray-400">
              {currentItem.repetitions === 0
                ? 'First review'
                : `Reviewed ${currentItem.repetitions}×`}
            </span>
          </div>

          {/* Cover image */}
          {currentItem.cover_image_url && (
            <img
              src={currentItem.cover_image_url}
              alt=""
              className="w-full h-32 object-cover rounded-lg mb-4 bg-gray-100"
            />
          )}

          {/* Title */}
          <h2 className="text-xl font-semibold text-gray-900 mb-3 leading-snug">
            {currentItem.title}
          </h2>

          {/* Show answer button */}
          {!showAnswer ? (
            <div className="text-center py-4">
              <p className="text-sm text-gray-400 mb-4">
                Try to recall what this was about, then reveal the summary.
              </p>
              <button
                onClick={() => setShowAnswer(true)}
                className="btn-primary"
              >
                Reveal summary
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary */}
              {currentItem.summary && (
                <div className="bg-brand-50 border border-brand-100 rounded-lg p-4">
                  <p className="text-sm text-gray-700 leading-relaxed">
                    {currentItem.summary}
                  </p>
                </div>
              )}

              {/* Links */}
              <div className="flex gap-3">
                <Link
                  href={`/item/${currentItem.item_id}`}
                  className="btn-secondary text-xs flex items-center gap-1.5"
                >
                  Read full item
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
                {currentItem.url && (
                  
                   <a href={currentItem.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ghost text-xs"
                  >
                    Original source
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Rating buttons — only show after revealing */}
      {showAnswer && currentItem && (
        <div>
          <p className="text-sm font-medium text-gray-600 mb-3 text-center">
            How well did you remember this?
          </p>
          <div className="grid grid-cols-5 gap-2 mb-4">
            {QUALITY_BUTTONS.map(({ quality, label, color, emoji }) => (
              <button
                key={quality}
                onClick={() =>
                  reviewMutation.mutate({
                    itemId: currentItem.item_id,
                    quality,
                  })
                }
                disabled={reviewMutation.isPending}
                className={cn(
                  'flex flex-col items-center gap-1 py-3 px-2 rounded-xl',
                  'font-medium text-xs transition-all',
                  color,
                  reviewMutation.isPending && 'opacity-50 cursor-not-allowed'
                )}
              >
                <span className="text-lg">{emoji}</span>
                {label}
              </button>
            ))}
          </div>

          {/* Snooze option */}
          <div className="text-center">
            <button
              onClick={() => snoozeMutation.mutate(currentItem.item_id)}
              disabled={snoozeMutation.isPending}
              className="btn-ghost text-xs flex items-center gap-1.5 mx-auto"
            >
              <SkipForward className="w-3.5 h-3.5" />
              Snooze until tomorrow
            </button>
          </div>
        </div>
      )}
    </div>
  );
}