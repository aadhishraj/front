import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(date));
}

export function formatRelativeDate(date: string | Date): string {
  const now = new Date();
  const d = new Date(date);
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  return `${Math.floor(diffDays / 365)} years ago`;
}

export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength).trimEnd() + '…';
}

export function readingTimeLabel(minutes: number | null): string {
  if (!minutes) return '';
  if (minutes < 1) return '< 1 min read';
  return `${minutes} min read`;
}

export const ITEM_TYPE_LABELS: Record<string, string> = {
  article:  'Article',
  youtube:  'Video',
  tweet:    'Tweet',
  pdf:      'PDF',
  image:    'Image',
  note:     'Note',
  product:  'Product',
  reel:     'Reel',
  profile:  'Profile',
  recipe:   'Recipe',
  job:      'Job',
  generic:  'Saved',
};

export const ITEM_TYPE_COLORS: Record<string, string> = {
  article:  'bg-blue-100 text-blue-800',
  youtube:  'bg-red-100 text-red-800',
  tweet:    'bg-sky-100 text-sky-800',
  pdf:      'bg-orange-100 text-orange-800',
  image:    'bg-green-100 text-green-800',
  note:     'bg-purple-100 text-purple-800',
  product:  'bg-pink-100 text-pink-800',
  reel:     'bg-rose-100 text-rose-800',
  profile:  'bg-indigo-100 text-indigo-800',
  recipe:   'bg-lime-100 text-lime-800',
  job:      'bg-teal-100 text-teal-800',
  generic:  'bg-gray-100 text-gray-700',
};