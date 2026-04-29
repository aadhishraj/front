'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { X, Link as LinkIcon, FileText, Loader2 } from 'lucide-react';
import { itemsApi } from '@/lib/api';

interface AddItemModalProps {
  onClose: () => void;
  collectionId?: string;
}

export function AddItemModal({ onClose, collectionId }: AddItemModalProps) {
  const [tab, setTab] = useState<'url' | 'note'>('url');
  const [url, setUrl] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const queryClient = useQueryClient();

  const mutation = useMutation({
  mutationFn: () => {
    if (tab === 'url') {
      return itemsApi.create({
        url,
        type: 'article', // backend auto-detects the real type from URL
        collectionId,
      });
    }
    return itemsApi.create({
      type: 'note',
      title: noteTitle || 'Untitled Note',
      note: noteContent,
      collectionId,
    });
  },
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['items'] });
    toast.success(tab === 'url' ? 'Saving…' : 'Note saved!');
    onClose();
  },
  onError: (err: unknown) => {
    const msg =
      (err as { response?: { data?: { error?: string } } })
        ?.response?.data?.error ?? 'Failed to save';
    toast.error(msg);
  },
});

  const canSubmit =
    tab === 'url' ? url.trim().length > 0 : noteContent.trim().length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Save to library</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 px-6 pt-4">
          {(
            [
              { id: 'url', label: 'URL', icon: <LinkIcon className="w-4 h-4" /> },
              { id: 'note', label: 'Note', icon: <FileText className="w-4 h-4" /> },
            ] as const
          ).map(({ id, label, icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === id
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="px-6 py-4">
          {tab === 'url' ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                URL
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="input"
                placeholder="https://example.com/article"
                autoFocus
                onKeyDown={(e) =>
                  e.key === 'Enter' && canSubmit && mutation.mutate()
                }
              />
              <p className="text-xs text-gray-400 mt-1.5">
               Paste any URL — articles, YouTube, Amazon products, Instagram reels,
               LinkedIn profiles, recipes, jobs and more are auto-detected.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Title
                </label>
                <input
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  className="input"
                  placeholder="Note title (optional)"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Content
                </label>
                <textarea
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  className="input resize-none"
                  rows={6}
                  placeholder="Start writing your note…"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 pb-5 flex justify-end gap-2">
          <button onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button
            onClick={() => mutation.mutate()}
            disabled={!canSubmit || mutation.isPending}
            className="btn-primary"
          >
            {mutation.isPending ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving…
              </span>
            ) : (
              'Save'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}