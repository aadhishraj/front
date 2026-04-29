'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  BookOpen, Search, Inbox, Archive, Plus,
  Folder, LogOut, ChevronDown, Loader2, X, Sparkles, GitBranch,
} from 'lucide-react';
import { collectionsApi, authApi, Collection, apiClient } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { cn } from '@/lib/utils';

interface NewCollectionFormProps {
  onClose: () => void;
}

function NewCollectionForm({ onClose }: NewCollectionFormProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState('#6366f1');
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => collectionsApi.create({ name, color }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      toast.success('Collection created');
      onClose();
    },
    onError: () => toast.error('Failed to create collection'),
  });

  const colors = [
    '#6366f1', '#8b5cf6', '#ec4899', '#ef4444',
    '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6',
  ];

  return (
    <div className="mx-3 mb-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-gray-600">New collection</span>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <X className="w-3 h-3" />
        </button>
      </div>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Collection name"
        className="input text-xs py-1.5 mb-2"
        autoFocus
        onKeyDown={(e) => e.key === 'Enter' && name.trim() && mutation.mutate()}
      />
      <div className="flex gap-1.5 mb-2">
        {colors.map((c) => (
          <button
            key={c}
            onClick={() => setColor(c)}
            className={cn(
              'w-4 h-4 rounded-full transition-transform',
              color === c && 'scale-125 ring-2 ring-offset-1 ring-gray-400'
            )}
            style={{ backgroundColor: c }}
          />
        ))}
      </div>
      <button
        onClick={() => mutation.mutate()}
        disabled={!name.trim() || mutation.isPending}
        className="btn-primary w-full text-xs py-1.5"
      >
        {mutation.isPending ? (
          <Loader2 className="w-3 h-3 animate-spin mx-auto" />
        ) : (
          'Create'
        )}
      </button>
    </div>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, clearAuth } = useAuthStore();
  const queryClient = useQueryClient();
  const [showNewCollection, setShowNewCollection] = useState(false);

  const { data: collectionsData } = useQuery({
    queryKey: ['collections'],
    queryFn: () => collectionsApi.list(),
    select: (res) => res.data.data.collections,
  });
  const { data: resurfaceData } = useQuery({
  queryKey: ['resurface-count'],
  queryFn: () =>
    apiClient
      .get<{ success: boolean; data: { stats: { dueToday: number } } }>(
        '/api/resurface'
      )
      .then((r) => r.data.data.stats.dueToday),
  refetchInterval: 5 * 60 * 1000,
});

  const collections = collectionsData ?? [];
  const rootCollections = collections.filter((c) => !c.parent_id);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch { /* ignore */ }
    clearAuth();
    queryClient.clear();
    router.push('/login');
  };

  const navItem = (
    href: string,
    icon: React.ReactNode,
    label: string,
    badge?: number
  ) => {
    const active = pathname === href;
    return (
      <Link
        href={href}
        className={cn(
          'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors',
          active
            ? 'bg-brand-50 text-brand-700 font-medium'
            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
        )}
      >
        {icon}
        <span className="flex-1">{label}</span>
        {badge !== undefined && badge > 0 && (
          <span className="bg-brand-100 text-brand-700 text-xs px-1.5 py-0.5 rounded-full">
            {badge}
          </span>
        )}
      </Link>
    );
  };

  return (
    <aside className="w-60 h-screen bg-white border-r border-gray-100 flex flex-col shrink-0">
      {/* Logo */}
      <div className="px-4 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-brand-600 rounded-lg flex items-center justify-center">
            <BookOpen className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-gray-900 text-sm">KnowledgeApp</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
        {navItem('/', <Inbox className="w-4 h-4" />, 'All items')}
        {navItem('/search', <Search className="w-4 h-4" />, 'Search')}
        {navItem('/review', <Sparkles className="w-4 h-4" />, 'Review', resurfaceData)}
        {navItem('/graph', <GitBranch className="w-4 h-4" />, 'Graph')}
        {navItem('/archive', <Archive className="w-4 h-4" />, 'Archive')}
        
        {/* Collections header */}
        <div className="pt-4 pb-1 px-3 flex items-center justify-between">
          <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
            Collections
          </span>
          <button
            onClick={() => setShowNewCollection(!showNewCollection)}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {showNewCollection && (
          <NewCollectionForm onClose={() => setShowNewCollection(false)} />
        )}

        {rootCollections.map((collection) => (
          <CollectionItem
            key={collection.id}
            collection={collection}
            allCollections={collections}
            pathname={pathname}
          />
        ))}
      </nav>

      {/* User */}
      <div className="px-3 py-3 border-t border-gray-100">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-brand-100 rounded-full flex items-center justify-center shrink-0">
            <span className="text-xs font-semibold text-brand-700">
              {user?.name?.[0]?.toUpperCase() ?? 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-gray-900 truncate">{user?.name}</p>
            <p className="text-xs text-gray-400 truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}

function CollectionItem({
  collection,
  allCollections,
  pathname,
}: {
  collection: Collection;
  allCollections: Collection[];
  pathname: string;
}) {
  const [open, setOpen] = useState(false);
  const children = allCollections.filter((c) => c.parent_id === collection.id);
  const hasChildren = children.length > 0;
  const href = `/collection/${collection.id}`;
  const active = pathname === href;

  return (
    <div>
      <div
        className={cn(
          'flex items-center gap-2 px-3 py-2 rounded-lg text-sm cursor-pointer transition-colors group',
          active
            ? 'bg-brand-50 text-brand-700 font-medium'
            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
        )}
      >
        {hasChildren && (
          <button onClick={() => setOpen(!open)} className="shrink-0">
            <ChevronDown
              className={cn(
                'w-3 h-3 transition-transform',
                !open && '-rotate-90'
              )}
            />
          </button>
        )}
        {!hasChildren && <div className="w-3" />}
        <Link href={href} className="flex items-center gap-2 flex-1 min-w-0">
          <div
            className="w-3 h-3 rounded-sm shrink-0"
            style={{ backgroundColor: collection.color }}
          />
          <span className="truncate">{collection.name}</span>
        </Link>
      </div>
      {open && hasChildren && (
        <div className="ml-4 border-l border-gray-100 pl-2 mt-0.5 space-y-0.5">
          {children.map((child) => (
            <CollectionItem
              key={child.id}
              collection={child}
              allCollections={allCollections}
              pathname={pathname}
            />
          ))}
        </div>
      )}
    </div>
  );
}