'use client';

import { useEffect, useRef, useCallback } from 'react';
import * as d3 from 'd3';
import { GraphNode, GraphEdge } from '@/lib/api';

interface ForceGraphProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  onNodeClick: (node: GraphNode) => void;
  selectedNodeId?: string | null;
}

// Color map for node labels
const LABEL_COLORS: Record<string, string> = {
  Person:     '#7F77DD',
  Company:    '#1D9E75',
  Concept:    '#D85A30',
  Place:      '#378ADD',
  Technology: '#BA7517',
};

const DEFAULT_COLOR = '#888780';

function getLabelColor(label: string): string {
  return LABEL_COLORS[label] ?? DEFAULT_COLOR;
}

export function ForceGraph({
  nodes,
  edges,
  onNodeClick,
  selectedNodeId,
}: ForceGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const simulationRef = useRef<
  d3.Simulation<d3.SimulationNodeDatum & GraphNode, undefined> | null
  >(null);

  const renderGraph = useCallback(() => {
    if (!svgRef.current || nodes.length === 0) return;

    const container = svgRef.current.parentElement;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight || 600;

    // Clear previous render
    d3.select(svgRef.current).selectAll('*').remove();

    const svg = d3
      .select(svgRef.current)
      .attr('width', width)
      .attr('height', height);

    // ── Zoom + pan ────────────────────────────────────────────────────────
    const g = svg.append('g');

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.2, 4])
      .on('zoom', (event: d3.D3ZoomEvent<SVGSVGElement, unknown>) => {
        g.attr('transform', event.transform.toString());
      });

    svg.call(zoom);

    // ── Arrow marker for edges ────────────────────────────────────────────
    svg
      .append('defs')
      .append('marker')
      .attr('id', 'arrowhead')
      .attr('viewBox', '0 0 10 10')
      .attr('refX', 20)
      .attr('refY', 5)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto-start-reverse')
      .append('path')
      .attr('d', 'M 0 0 L 10 5 L 0 10 z')
      .attr('fill', '#d1d5db');

    // ── Simulation data ───────────────────────────────────────────────────
    type SimNode = d3.SimulationNodeDatum & GraphNode;
    type SimLink = d3.SimulationLinkDatum<SimNode> & GraphEdge;

    const simNodes: SimNode[] = nodes.map((n) => ({ ...n }));
    const nodeById = new Map(simNodes.map((n) => [n.id, n]));

    const simLinks: SimLink[] = edges
      .filter((e) => nodeById.has(e.from_node) && nodeById.has(e.to_node))
      .map((e) => ({
        ...e,
        source: nodeById.get(e.from_node)!,
        target: nodeById.get(e.to_node)!,
      }));

    // ── Force simulation ──────────────────────────────────────────────────
    const simulation = d3
      .forceSimulation<SimNode>(simNodes)
      .force(
        'link',
        d3
          .forceLink<SimNode, SimLink>(simLinks)
          .id((d) => d.id)
          .distance(120)
      )
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide<SimNode>().radius((d) =>
        Math.max(20, 8 + d.item_count * 3)
      ));

    simulationRef.current = simulation;

    // ── Draw edges ────────────────────────────────────────────────────────
    const link = g
      .append('g')
      .selectAll<SVGLineElement, SimLink>('line')
      .data(simLinks)
      .join('line')
      .attr('stroke', '#e5e7eb')
      .attr('stroke-width', (d) => Math.sqrt(d.weight ?? 1))
      .attr('marker-end', 'url(#arrowhead)');

    // ── Edge labels ───────────────────────────────────────────────────────
    const edgeLabel = g
      .append('g')
      .selectAll<SVGTextElement, SimLink>('text')
      .data(simLinks.filter((_, i) => i < 30)) // limit labels
      .join('text')
      .attr('font-size', '9px')
      .attr('fill', '#9ca3af')
      .attr('text-anchor', 'middle')
      .text((d) =>
        d.relation.replace(/_/g, ' ').toLowerCase().substring(0, 15)
      );

    // ── Draw nodes ────────────────────────────────────────────────────────
    const node = g
      .append('g')
      .selectAll<SVGGElement, SimNode>('g')
      .data(simNodes)
      .join('g')
      .attr('cursor', 'pointer')
      .call(
        d3
          .drag<SVGGElement, SimNode>()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on('drag', (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
          })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          })
      )
      .on('click', (_event, d) => {
        onNodeClick(d);
      });

    // Node circle — size based on item_count
    node
      .append('circle')
      .attr('r', (d) => Math.max(14, 8 + d.item_count * 3))
      .attr('fill', (d) => getLabelColor(d.label))
      .attr('fill-opacity', (d) =>
        selectedNodeId === d.id ? 1 : 0.85
      )
      .attr('stroke', (d) =>
        selectedNodeId === d.id ? '#1a1a2e' : 'white'
      )
      .attr('stroke-width', (d) =>
        selectedNodeId === d.id ? 3 : 2
      );

    // Node label
    node
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', (d) => Math.max(14, 8 + d.item_count * 3) + 14)
      .attr('font-size', '11px')
      .attr('font-weight', '500')
      .attr('fill', '#374151')
      .text((d) =>
        d.name.length > 18 ? d.name.substring(0, 16) + '…' : d.name
      );

    // Item count badge
    node
      .filter((d) => d.item_count > 0)
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '0.35em')
      .attr('font-size', '10px')
      .attr('font-weight', '600')
      .attr('fill', 'white')
      .text((d) => d.item_count);

    // ── Tooltip on hover ──────────────────────────────────────────────────
    node
      .append('title')
      .text(
        (d) =>
          `${d.name} (${d.label})\n${d.item_count} item${d.item_count !== 1 ? 's' : ''}`
      );

    // ── Tick function ─────────────────────────────────────────────────────
    simulation.on('tick', () => {
      link
        .attr('x1', (d) => (d.source as SimNode).x ?? 0)
        .attr('y1', (d) => (d.source as SimNode).y ?? 0)
        .attr('x2', (d) => (d.target as SimNode).x ?? 0)
        .attr('y2', (d) => (d.target as SimNode).y ?? 0);

      edgeLabel
        .attr(
          'x',
          (d) =>
            (((d.source as SimNode).x ?? 0) +
              ((d.target as SimNode).x ?? 0)) /
            2
        )
        .attr(
          'y',
          (d) =>
            (((d.source as SimNode).y ?? 0) +
              ((d.target as SimNode).y ?? 0)) /
            2
        );

      node.attr(
        'transform',
        (d) => `translate(${d.x ?? 0}, ${d.y ?? 0})`
      );
    });

    // Initial zoom to fit
    const initialScale = Math.min(
      1,
      width / (nodes.length * 40),
      height / (nodes.length * 30)
    );
    svg.call(
      zoom.transform,
      d3.zoomIdentity
        .translate(width / 2, height / 2)
        .scale(Math.max(0.3, Math.min(1, initialScale)))
        .translate(-width / 2, -height / 2)
    );
  }, [nodes, edges, onNodeClick, selectedNodeId]);

  useEffect(() => {
    renderGraph();
    return () => {
      simulationRef.current?.stop();
    };
  }, [renderGraph]);

  // Re-render on window resize
  useEffect(() => {
    const handleResize = () => renderGraph();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [renderGraph]);

  if (nodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8">
        <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-gray-300" viewBox="0 0 24 24" fill="none"
               stroke="currentColor" strokeWidth="1.5">
            <circle cx="12" cy="12" r="3"/>
            <circle cx="4" cy="6" r="2"/>
            <circle cx="20" cy="6" r="2"/>
            <circle cx="4" cy="18" r="2"/>
            <circle cx="20" cy="18" r="2"/>
            <line x1="6" y1="7" x2="10" y2="10"/>
            <line x1="18" y1="7" x2="14" y2="10"/>
            <line x1="6" y1="17" x2="10" y2="14"/>
            <line x1="18" y1="17" x2="14" y2="14"/>
          </svg>
        </div>
        <p className="text-gray-500 font-medium mb-1">No graph data yet</p>
        <p className="text-gray-400 text-sm max-w-xs">
          Save articles and enable AI processing to automatically extract
          entities and build your knowledge graph.
        </p>
      </div>
    );
  }

  return (
    <svg
      ref={svgRef}
      className="w-full h-full"
      style={{ background: 'transparent' }}
    />
  );
}