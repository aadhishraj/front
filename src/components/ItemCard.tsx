'use client';

import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  MoreHorizontal, Trash2, Archive, ExternalLink,
  FileText, Play, MessageCircle, FileIcon,
  ImageIcon, Clock, ShoppingBag, User,
  Utensils, Briefcase, Globe, Star,
} from 'lucide-react';
import { Item, itemsApi } from '@/lib/api';
import {
  cn, formatRelativeDate, readingTimeLabel,
  ITEM_TYPE_COLORS, ITEM_TYPE_LABELS, truncate,
} from '@/lib/utils';
import { useState } from 'react';
import { apiClient } from '@/lib/api';

const TYPE_ICONS: Record<string, React.ReactNode> = {
  article:  <FileText className="w-3.5 h-3.5" />,
  youtube:  <Play className="w-3.5 h-3.5" />,
  tweet:    <MessageCircle className="w-3.5 h-3.5" />,
  pdf:      <FileIcon className="w-3.5 h-3.5" />,
  image:    <ImageIcon className="w-3.5 h-3.5" />,
  note:     <FileText className="w-3.5 h-3.5" />,
  product:  <ShoppingBag className="w-3.5 h-3.5" />,
  reel:     <Play className="w-3.5 h-3.5" />,
  profile:  <User className="w-3.5 h-3.5" />,
  recipe:   <Utensils className="w-3.5 h-3.5" />,
  job:      <Briefcase className="w-3.5 h-3.5" />,
  generic:  <Globe className="w-3.5 h-3.5" />,
};

interface ItemCardProps {
  item: Item;
  queryKey?: unknown[];
}

// ─── Product-specific card section ───────────────────────────────────────────
function ProductMeta({ item }: { item: Item }) {
  const [status, setStatus] = useState(item.product_status ?? 'saved');
  const queryClient = useQueryClient();

  const statusMutation = useMutation({
  mutationFn: (newStatus: string) =>
    apiClient.patch(`/api/items/${item.id}/product-status`, { status: newStatus }),
  onSuccess: (_, newStatus) => {
    setStatus(newStatus);
    toast.success('Status updated');
  },
  onError: () => toast.error('Failed to update status'),
  });

  return (
    <div className="mt-2 flex items-center gap-3 flex-wrap">
      {item.price && (
        <span className="text-base font-bold text-gray-900">
          {item.currency === 'INR' ? '₹' : item.currency ?? ''}
          {item.price}
        </span>
      )}
      {item.rating && (
        <span className="flex items-center gap-1 text-xs text-amber-600">
          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
          {item.rating}
          {item.review_count && (
            <span className="text-gray-400">
              ({item.review_count.toLocaleString()})
            </span>
          )}
        </span>
      )}
      {item.availability && (
        <span
          className={cn(
            'text-xs font-medium',
            item.availability.toLowerCase().includes('instock') ||
            item.availability.toLowerCase().includes('in stock')
              ? 'text-green-600'
              : 'text-red-500'
          )}
        >
          {item.availability.replace('InStock', 'In Stock')}
        </span>
      )}
      {/* Status selector */}
      <select
        value={status}
        onChange={(e) => statusMutation.mutate(e.target.value)}
        onClick={(e) => e.stopPropagation()}
        className="text-xs border border-gray-200 rounded-lg px-2 py-1
                   text-gray-600 bg-white cursor-pointer
                   focus:outline-none focus:ring-1 focus:ring-brand-400"
      >
        <option value="saved">Saved</option>
        <option value="want_to_buy">Want to buy</option>
        <option value="comparing">Comparing</option>
        <option value="bought">Bought</option>
      </select>
    </div>
  );
}

// ─── Job-specific card section ────────────────────────────────────────────────
function JobMeta({ item }: { item: Item }) {
  return (
    <div className="mt-1.5 flex flex-wrap gap-2">
      {item.job_company && (
        <span className="text-xs font-medium text-gray-700 bg-gray-100
                         px-2 py-0.5 rounded">
          {item.job_company}
        </span>
      )}
      {item.job_location && (
        <span className="text-xs text-gray-500">{item.job_location}</span>
      )}
      {item.job_salary && (
        <span className="text-xs text-green-700 font-medium">
          {item.job_salary}
        </span>
      )}
      {item.job_type && (
        <span className="text-xs bg-teal-50 text-teal-700 px-2 py-0.5 rounded">
          {item.job_type}
        </span>
      )}
    </div>
  );
}

// ─── Recipe-specific card section ────────────────────────────────────────────
function RecipeMeta({ item }: { item: Item }) {
  return (
    <div className="mt-1.5 flex items-center gap-3 text-xs text-gray-500">
      {item.cook_time && (
        <span className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {item.cook_time}
        </span>
      )}
      {item.servings && <span>Serves {item.servings}</span>}
      {item.ingredients && item.ingredients.length > 0 && (
        <span>{item.ingredients.length} ingredients</span>
      )}
    </div>
  );
}

// ─── Profile-specific card section ────────────────────────────────────────────
function ProfileMeta({ item }: { item: Item }) {
  const stats = item.profile_stats ?? {};
  return (
    <div className="mt-1.5">
      {item.profile_bio && (
        <p className="text-xs text-gray-500 line-clamp-1">{item.profile_bio}</p>
      )}
      {Object.keys(stats).length > 0 && (
        <div className="flex gap-3 mt-1">
          {Object.entries(stats).map(([key, val]) => (
            <span key={key} className="text-xs text-gray-500">
              <span className="font-medium text-gray-700">{val}</span>{' '}
              {key}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Reel-specific card section ───────────────────────────────────────────────
function ReelMeta({ item }: { item: Item }) {
  return (
    <div className="mt-1">
      {item.reel_author && (
        <p className="text-xs font-medium text-gray-700">@{item.reel_author}</p>
      )}
      {item.reel_caption && (
        <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">
          {item.reel_caption}
        </p>
      )}
    </div>
  );
}

// ─── Main card ────────────────────────────────────────────────────────────────
export function ItemCard({ item, queryKey }: ItemCardProps) {
  const queryClient = useQueryClient();
  const [menuOpen, setMenuOpen] = useState(false);

  const invalidate = () => {
    if (queryKey) queryClient.invalidateQueries({ queryKey });
  };

  const archiveMutation = useMutation({
    mutationFn: () => itemsApi.archive(item.id, !item.is_archived),
    onSuccess: () => {
      toast.success(item.is_archived ? 'Restored' : 'Archived');
      invalidate();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => itemsApi.delete(item.id),
    onSuccess: () => {
      toast.success('Deleted');
      invalidate();
    },
  });

  return (
    <div
      className={cn(
        'card p-4 hover:border-gray-200 hover:shadow-md transition-all group relative',
        item.status === 'pending' || item.status === 'processing'
          ? 'opacity-70'
          : ''
      )}
    >
      <div className="flex items-start gap-3">
        {/* Cover image or icon */}
        <div className="shrink-0">
          {item.cover_image_url ? (
            <img
              src={item.cover_image_url}
              alt=""
              className="w-14 h-14 rounded-lg object-cover bg-gray-100"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          ) : (
            <div
              className={cn(
                'w-14 h-14 rounded-lg flex items-center justify-center',
                'bg-gray-100 text-gray-400'
              )}
            >
              {TYPE_ICONS[item.type]}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Type badge + status */}
          <div className="flex items-center gap-2 mb-1">
            <span
              className={cn(
                'text-xs px-1.5 py-0.5 rounded font-medium',
                ITEM_TYPE_COLORS[item.type]
              )}
            >
              {ITEM_TYPE_LABELS[item.type]}
            </span>
            {item.site_name && (
              <span className="text-xs text-gray-400">{item.site_name}</span>
            )}
            {item.status !== 'ready' && (
              <span className="text-xs text-gray-400 italic">
                {item.status === 'failed' ? 'Failed' : 'Processing…'}
              </span>
            )}
          </div>

          {/* Title */}
          <Link
            href={`/item/${item.id}`}
            className="block font-medium text-gray-900 hover:text-brand-700
                       text-sm leading-snug mb-1 line-clamp-2"
          >
            {item.title}
          </Link>

          {/* Type-specific metadata */}
          {item.type === 'product' && <ProductMeta item={item} />}
          {item.type === 'job'     && <JobMeta item={item} />}
          {item.type === 'recipe'  && <RecipeMeta item={item} />}
          {item.type === 'profile' && <ProfileMeta item={item} />}
          {item.type === 'reel'    && <ReelMeta item={item} />}

          {/* Summary for articles/generic */}
          {['article', 'note', 'generic'].includes(item.type) &&
            item.summary && (
              <p className="text-xs text-gray-500 line-clamp-2 mb-1">
                {item.summary}
              </p>
            )}

          {/* Bottom meta row */}
          <div className="flex items-center gap-3 text-xs text-gray-400 mt-1.5">
            {item.author && (
              <span>{truncate(item.author, 25)}</span>
            )}
            {item.reading_time && item.type === 'article' && (
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {readingTimeLabel(item.reading_time)}
              </span>
            )}
            <span className="ml-auto shrink-0">
              {formatRelativeDate(item.saved_at)}
            </span>
          </div>

          {/* Tags */}
          {item.tags && item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {item.tags.slice(0, 5).map((tag) => (
                <span
                  key={tag.id}
                  className="text-xs bg-gray-100 text-gray-600
                             px-1.5 py-0.5 rounded"
                >
                  {tag.name}
                </span>
              ))}
              {item.tags.length > 5 && (
                <span className="text-xs text-gray-400">
                  +{item.tags.length - 5}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Actions menu */}
        <div className="relative shrink-0">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="opacity-0 group-hover:opacity-100 p-1 rounded
                       text-gray-400 hover:text-gray-600 hover:bg-gray-100
                       transition-all"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-7 z-20 bg-white border
                              border-gray-200 rounded-lg shadow-lg py-1 w-44">
                {item.url && (
                  
                   <a href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-3 py-2 text-sm
                               text-gray-700 hover:bg-gray-50"
                    onClick={() => setMenuOpen(false)}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open original
                  </a>
                )}
                <button
                  onClick={() => {
                    archiveMutation.mutate();
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2
                             text-sm text-gray-700 hover:bg-gray-50"
                >
                  <Archive className="w-3.5 h-3.5" />
                  {item.is_archived ? 'Restore' : 'Archive'}
                </button>
                <hr className="my-1 border-gray-100" />
                <button
                  onClick={() => {
                    if (confirm('Delete this item?')) {
                      deleteMutation.mutate();
                      setMenuOpen(false);
                    }
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2
                             text-sm text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}