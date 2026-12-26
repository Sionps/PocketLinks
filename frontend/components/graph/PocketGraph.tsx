"use client";
import { useEffect, useMemo } from "react";
import {
  Background,
  BackgroundVariant,
  Handle,
  MiniMap,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  useStore,
  type Edge,
  type Node,
  type NodeChange,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Maximize, Minus, Plus, Workflow } from "lucide-react";
import { LinkCard } from "@/components/LinkCard";
import { CARD, hubSize, type Positions } from "@/lib/layout";
import { matches, PLATFORMS, tagColor } from "@/lib/link";
import { useAppStore } from "@/lib/store";
import type { ApiLink } from "@/lib/types";

type LinkNode = Node<{ link: ApiLink; active: boolean; dim: boolean }, "link">;
type TagNode = Node<{ name: string; count: number; color: string; active: boolean; dim: boolean }, "tag">;

const SIDES = Object.values(Position);
const Handles = ({ type }: { type: "source" | "target" }) =>
  SIDES.map((side) => <Handle key={side} id={side} type={type} position={side} isConnectable={false} />);

// Clicks bubble up to onNodeClick, so the buttons work with mouse and keyboard alike.
const nodeTypes = {
  link: ({ data }: NodeProps<LinkNode>) => (
    <>
      <LinkCard {...data} />
      <Handles type="source" />
    </>
  ),
  tag: ({ data }: NodeProps<TagNode>) => (
    <>
      <button
        type="button"
        aria-pressed={data.active}
        className={`hub${data.active ? " is-active" : ""}${data.dim ? " is-dim" : ""}`}
        style={{ "--c": data.color } as React.CSSProperties}
      >
        <span className="clip">#{data.name}</span>
        <span className="muted">{data.count}</span>
      </button>
      <Handles type="target" />
    </>
  ),
};

const motionMs = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 350);

function Graph() {
  const { tags, links, positions, selectedId, freshId, filter, query, select, toggleFilter, moveNodes, tidy } = useAppStore();
  const flow = useReactFlow();
  const width = useStore((s) => s.width);
  const focusId = selectedId ?? freshId;

  const { nodes, edges } = useMemo(() => {
    const shown = new Set(links.filter((l) => matches(l, filter, query)).map((l) => l.id));
    const filtering = !!filter || !!query.trim();
    const nodes: (LinkNode | TagNode)[] = [];
    const edges: Edge[] = [];

    tags.forEach((tag, i) => {
      const d = hubSize(tag.name);
      const members = links.filter((l) => l.tags.some((t) => t.id === tag.id));
      const active = filter === tag.id;
      const color = tagColor(i);
      nodes.push({
        id: tag.id, type: "tag", position: positions[tag.id],
        // React Flow drops the edges of a node that arrives without `measured`.
        width: d, height: d, measured: { width: d, height: d },
        data: { name: tag.name, count: members.length, color, active, dim: filter ? !active : filtering && !members.some((l) => shown.has(l.id)) },
      });

      for (const link of members) {
        const dx = positions[link.id].x + CARD.w / 2 - (positions[tag.id].x + d / 2);
        const dy = positions[link.id].y + CARD.h / 2 - (positions[tag.id].y + d / 2);
        const sideways = Math.abs(dx) > (CARD.w + d) / 2;
        const [sourceHandle, targetHandle] = sideways
          ? dx > 0 ? ["left", "right"] : ["right", "left"]
          : dy > 0 ? ["top", "bottom"] : ["bottom", "top"];
        const lit = shown.has(link.id) && (!filter || active);
        const hot = link.id === focusId || active;
        edges.push({
          id: `${link.id}-${tag.id}`, source: link.id, target: tag.id, sourceHandle, targetHandle, focusable: false,
          style: { stroke: color, strokeWidth: hot ? 3.5 : 2, strokeOpacity: !lit ? 0.12 : hot ? 1 : 0.65 },
        });
      }
    });

    for (const link of links) {
      nodes.push({
        id: link.id, type: "link", position: positions[link.id],
        width: CARD.w, height: CARD.h, measured: { width: CARD.w, height: CARD.h },
        data: { link, active: link.id === focusId, dim: !shown.has(link.id) },
      });
    }
    return { nodes, edges };
  }, [tags, links, positions, filter, query, focusId]);

  // Bring the open or just-saved link into view, again when the reading panel changes the width.
  useEffect(() => {
    const p = focusId && useAppStore.getState().positions[focusId];
    if (p && width) flow.setCenter(p.x + CARD.w / 2, p.y + CARD.h / 2 + 40, { zoom: Math.max(0.85, flow.getZoom()), duration: motionMs() });
  }, [focusId, width, flow]);

  const onNodesChange = (changes: NodeChange[]) => {
    const moved: Positions = {};
    let done = false;
    for (const c of changes) {
      if (c.type !== "position" || !c.position) continue;
      moved[c.id] = c.position;
      done ||= !c.dragging;
    }
    if (Object.keys(moved).length) moveNodes(moved, done);
  };

  const fit = () => flow.fitView({ ...FIT, duration: motionMs() });

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      onNodesChange={onNodesChange}
      onNodeClick={(_, node) => (node.type === "tag" ? toggleFilter(node.id) : select(node.id))}
      nodesConnectable={false}
      nodesFocusable={false}
      nodeDragThreshold={4}
      deleteKeyCode={null}
      fitView
      fitViewOptions={FIT}
      minZoom={0.2}
      maxZoom={2}
      proOptions={{ hideAttribution: true }}
    >
      <Background id="lines" variant={BackgroundVariant.Lines} gap={32} lineWidth={1} color="var(--grid-line)" />
      <Background id="dots" variant={BackgroundVariant.Dots} gap={32} size={2} offset={-15} color="var(--grid-dot)" /* offset puts each dot on a line crossing */ />
      <Panel position="bottom-left" className="controls">
        <button type="button" aria-label="Zoom in" title="Zoom in" onClick={() => flow.zoomIn()}><Plus size={18} /></button>
        <button type="button" aria-label="Zoom out" title="Zoom out" onClick={() => flow.zoomOut()}><Minus size={18} /></button>
        <button type="button" aria-label="Fit everything on screen" title="Fit everything on screen" onClick={fit}><Maximize size={18} /></button>
        <button type="button" aria-label="Tidy up nodes" title="Tidy up nodes" onClick={() => { tidy(); requestAnimationFrame(fit); }}><Workflow size={18} /></button>
      </Panel>
      {!selectedId && width >= 1000 && (
        <>
          <MiniMap
            pannable
            className="minimap"
            bgColor="var(--card)"
            maskColor="rgb(var(--bg-rgb) / 0.6)"
            nodeColor={(n) => (n.type === "tag" ? (n as TagNode).data.color : PLATFORMS[(n as LinkNode).data.link.platform].color)}
          />
          <Panel position="bottom-right" className="totals">{links.length} links, {tags.length} tags</Panel>
        </>
      )}
    </ReactFlow>
  );
}

// Extra room at the bottom keeps nodes clear of the save bar.
const FIT = { padding: { top: "32px", left: "32px", right: "32px", bottom: "110px" }, maxZoom: 1 } as const;

export function PocketGraph() {
  return (
    <div className="canvas">
      <ReactFlowProvider><Graph /></ReactFlowProvider>
    </div>
  );
}
