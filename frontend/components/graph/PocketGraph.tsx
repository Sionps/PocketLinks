"use client";
import { useCallback, useMemo } from "react";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  NodeMouseHandler,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { LinkNode } from "./nodes/LinkNode";
import { TagNode } from "./nodes/TagNode";
import { useAppStore } from "@/lib/store";

const nodeTypes = { link: LinkNode, tag: TagNode };

const defaultEdgeOptions = {
  style: { stroke: "rgba(255,255,255,0.12)", strokeWidth: 1 },
  animated: false,
};

export function PocketGraph() {
  const { nodes, edges, onNodesChange, onEdgesChange, setSelectedNode, filter } = useAppStore();

  const filteredLinkIds = useMemo(() => {
    if (!filter) return null;
    return new Set(edges.filter((e) => e.target === filter).map((e) => e.source));
  }, [filter, edges]);

  const displayNodes = useMemo(
    () => filteredLinkIds ? nodes.filter((n) => n.type === "tag" || filteredLinkIds.has(n.id)) : nodes,
    [nodes, filteredLinkIds]
  );

  const displayEdges = useMemo(
    () => filteredLinkIds ? edges.filter((e) => filteredLinkIds.has(e.source)) : edges,
    [edges, filteredLinkIds]
  );

  const onNodeClick: NodeMouseHandler = useCallback(
    (_event, node) => { setSelectedNode(node); },
    [setSelectedNode]
  );

  const onPaneClick = useCallback(() => setSelectedNode(null), [setSelectedNode]);

  return (
    <div style={{ width: "100%", height: "100%", background: "#07070f" }}>
      <ReactFlow
        nodes={displayNodes}
        edges={displayEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        defaultEdgeOptions={defaultEdgeOptions}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        fitView
        fitViewOptions={{ padding: 0.12 }}
        minZoom={0.2}
        maxZoom={2}
        style={{ background: "transparent" }}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={28} size={1} color="rgba(255,255,255,0.06)" />
        <Controls
          style={{
            background: "rgba(14,14,26,0.9)",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 10,
            overflow: "hidden",
          }}
        />
        <MiniMap
          style={{
            background: "rgba(14,14,26,0.9)",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 10,
          }}
          maskColor="rgba(7,7,15,0.7)"
          nodeColor={(n) => n.type === "tag" ? "#f0a030" : "rgba(129,140,248,0.6)"}
        />
      </ReactFlow>
    </div>
  );
}
