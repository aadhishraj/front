'use client';

import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Search, GitBranch, ZoomIn, ZoomOut } from 'lucide-react';
import { graphApi, GraphNode } from '@/lib/api';
import { ForceGraph } from '@/components/ForceGraph';
import { NodePanel } from '@/components/NodePanel';
import { GraphLegend } from '@/components/GraphLegend';
import { useDebounce } from '@/hooks/useDebounce';

export default function GraphPage() {
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [activeLabel, setActiveLabel] = useState<string | null>(null);
  const debouncedSearch = useDebounce(searchInput, 350);

  const { data, isLoading } = useQuery({
    queryKey: ['graph', debouncedSearch, activeLabel],
    queryFn: () =>
      graphApi
        .getGraph({
          search: debouncedSearch || undefined,
          label: activeLabel || undefined,
        })
        .then((r) => r.data.data),
  });

  const { data: stats } = useQuery({
    queryKey: ['graph-stats'],
    queryFn: () => graphApi.getStats().then((r) => r.data.data),
  });

  const handleNodeClick = useCallback((node: GraphNode) => {
    setSelectedNode((prev) => (prev?.id === node.id ? null : node));
  }, []);

  const nodes = data?.nodes ?? [];
  const edges = data?.edges ?? [];
  const labelCounts = data?.labelCounts ?? [];

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Main graph area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <div className="bg-white border-b border-gray-100 px-6 py-3 flex
                        items-center gap-4 shrink-0">
          <div className="flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-brand-600" />
            <h1 className="font-semibold text-gray-900">Knowledge graph</h1>
          </div>

          {/* Stats pills */}
          {stats && (
            <div className="flex items-center gap-3 text-xs text-gray-400">
              <span className="bg-gray-100 px-2 py-1 rounded-full">
                {stats.nodeCount} entities
              </span>
              <span className="bg-gray-100 px-2 py-1 rounded-full">
                {stats.edgeCount} connections
              </span>
            </div>
          )}

          {/* Search */}
          <div className="relative ml-auto">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2
                               w-3.5 h-3.5 text-gray-400" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search entities…"
              className="input pl-8 py-1.5 text-sm w-52"
            />
          </div>
        </div>

        {/* Legend */}
        {labelCounts.length > 0 && (
          <div className="bg-white border-b border-gray-100 px-6 py-2 shrink-0">
            <GraphLegend
              items={labelCounts}
              activeLabel={activeLabel}
              onLabelClick={setActiveLabel}
            />
          </div>
        )}

        {/* Graph canvas */}
        <div className="flex-1 relative bg-gray-50 overflow-hidden">
          {isLoading ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
                <p className="text-sm text-gray-400">Building graph…</p>
              </div>
            </div>
          ) : (
            <ForceGraph
              nodes={nodes}
              edges={edges}
              onNodeClick={handleNodeClick}
              selectedNodeId={selectedNode?.id}
            />
          )}

          {/* Zoom hint */}
          {nodes.length > 0 && (
            <div className="absolute bottom-4 left-4 flex items-center gap-2
                            text-xs text-gray-400 bg-white/80 backdrop-blur-sm
                            px-3 py-1.5 rounded-full border border-gray-200">
              <ZoomIn className="w-3 h-3" />
              Scroll to zoom · Drag to pan · Click node to explore
            </div>
          )}

          {/* Node count badge */}
          {nodes.length > 0 && (
            <div className="absolute top-4 right-4 text-xs text-gray-400
                            bg-white/80 backdrop-blur-sm px-3 py-1.5
                            rounded-full border border-gray-200">
              Showing {nodes.length} nodes · {edges.length} edges
            </div>
          )}
        </div>
      </div>

      {/* Side panel — slides in when a node is selected */}
      {selectedNode && (
        <div className="w-80 border-l border-gray-100 bg-white shrink-0
                        overflow-hidden flex flex-col">
          <NodePanel
            node={selectedNode}
            onClose={() => setSelectedNode(null)}
          />
        </div>
      )}

      {/* Top entities sidebar when nothing selected */}
      {!selectedNode && stats?.topNodes && stats.topNodes.length > 0 && (
        <div className="w-64 border-l border-gray-100 bg-white shrink-0 p-4
                        overflow-y-auto">
          <h3 className="text-xs font-semibold text-gray-400 uppercase
                         tracking-wider mb-3">
            Most connected
          </h3>
          <div className="space-y-2">
            {stats.topNodes.map((node) => (
              <div
                key={node.name}
                className="flex items-center justify-between p-2.5 rounded-lg
                           hover:bg-gray-50 cursor-pointer transition-colors"
                onClick={() => {
                  const fullNode = nodes.find((n) => n.name === node.name);
                  if (fullNode) handleNodeClick(fullNode);
                }}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">
                    {node.name}
                  </p>
                  <p className="text-xs text-gray-400">{node.label}</p>
                </div>
                <span className="text-xs font-semibold text-brand-600 ml-2 shrink-0">
                  {node.item_count}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}