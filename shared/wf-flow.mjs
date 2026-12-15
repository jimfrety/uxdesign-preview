import React, { useEffect, useMemo, useCallback, useRef } from 'https://esm.sh/react@18.3.1';
import { createRoot } from 'https://esm.sh/react-dom@18.3.1/client';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  MarkerType,
  useNodesState,
  useEdgesState,
  Panel,
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
} from 'https://esm.sh/@xyflow/react@12?deps=react@18.3.1,react-dom@18.3.1';

const h = React.createElement;

function StartNode({ data, selected }) {
  return h(
    'div',
    {
      className: `px-5 py-2 rounded-full bg-[#0B66C3] text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 cursor-pointer transition-all ${
        selected ? 'ring-2 ring-offset-2 ring-[#0B66C3]' : ''
      }`,
    },
    h('span', { className: 'material-symbols-outlined', style: { fontSize: 16 } }, 'play_circle'),
    h('span', null, data.label || 'Workflow start'),
    h(Handle, {
      type: 'source',
      position: Position.Bottom,
      id: 'success',
      style: { background: '#15803D', width: 9, height: 9, border: '2px solid #fff' },
    })
  );
}

function EndNode() {
  return h(
    'div',
    {
      className:
        'px-5 py-2 rounded-full bg-[#E6F4EA] text-[#137333] border border-[#15803D]/40 text-xs font-semibold shadow-sm flex items-center gap-1.5',
    },
    h(Handle, {
      type: 'target',
      position: Position.Top,
      id: 'in',
      style: { background: '#15803D', width: 9, height: 9, border: '2px solid #fff' },
    }),
    h('span', { className: 'material-symbols-outlined', style: { fontSize: 16 } }, 'flag'),
    h('span', null, 'Workflow complete')
  );
}

function TaskNode({ data, selected }) {
  const isSys = data.nodeType === 'system';
  const accent = isSys ? '#0F766E' : '#0B66C3';
  const badgeBg = isSys ? 'bg-[#CCFBF1] text-[#0F766E]' : 'bg-[#E8F1FB] text-[#0B66C3]';

  return h(
    'div',
    {
      className: `w-[280px] rounded-md bg-white border transition-all cursor-pointer select-none ${
        selected
          ? 'border-[#0B66C3] ring-2 ring-[#0B66C3]/30 shadow-md'
          : 'border-[#D5DBE3] hover:border-[#0B66C3]/60 shadow-sm'
      }`,
    },
    // Incoming normal target handle (top)
    h(Handle, {
      type: 'target',
      position: Position.Top,
      id: 'in',
      style: { background: '#64748B', width: 9, height: 9, border: '2px solid #fff' },
    }),
    // Incoming reject loop-back target handle (right)
    h(Handle, {
      type: 'target',
      position: Position.Right,
      id: 'reject-in',
      style: { background: '#DC2626', width: 9, height: 9, border: '2px solid #fff', top: '36%' },
    }),
    // Header bar
    h(
      'div',
      {
        className: 'px-3 py-1.5 border-b border-[#E5E9F0] flex items-center justify-between gap-2 rounded-t-md',
        style: { background: isSys ? '#F0FDFA' : '#F8FAFC' },
      },
      h(
        'span',
        { className: `inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold ${badgeBg}` },
        h('span', { className: 'material-symbols-outlined', style: { fontSize: 13 } }, isSys ? 'settings' : 'person'),
        isSys ? 'System task' : 'Human task'
      ),
      h('span', { className: 'text-[11px] text-[#64748B] font-mono' }, `Step ${data.stepNo}`)
    ),
    // Body
    h(
      'div',
      { className: 'px-3 py-2.5' },
      h('div', { className: 'text-[13px] font-semibold text-[#1E293B] leading-snug' }, data.name),
      h(
        'div',
        { className: 'mt-1 text-[11px] text-[#475569] flex items-center justify-between gap-2' },
        h('span', { className: 'truncate' }, data.subtitle),
        data.slaDays
          ? h('span', { className: 'shrink-0 text-[#64748B]' }, `${data.slaDays}d SLA`)
          : null
      ),
      // Path footer legend inside card
      h(
        'div',
        { className: 'mt-2 pt-1.5 border-t border-[#F1F5F9] flex items-center justify-between text-[10px] font-medium' },
        h(
          'span',
          { className: 'inline-flex items-center gap-1 text-[#15803D]' },
          h('span', { className: 'w-1.5 h-1.5 rounded-full bg-[#15803D]' }),
          'Success'
        ),
        h(
          'span',
          { className: 'inline-flex items-center gap-1 text-[#DC2626]' },
          h('span', { className: 'w-1.5 h-1.5 rounded-full bg-[#DC2626]' }),
          'Failure / Reject'
        )
      )
    ),
    // Outgoing success source handle (bottom-left/center)
    h(Handle, {
      type: 'source',
      position: Position.Bottom,
      id: 'success',
      style: { background: '#15803D', width: 10, height: 10, border: '2px solid #fff', left: '30%' },
      title: 'Drag to connect Success path',
    }),
    // Outgoing failure/reject source handle (bottom-right)
    h(Handle, {
      type: 'source',
      position: Position.Bottom,
      id: 'reject',
      style: { background: '#DC2626', width: 10, height: 10, border: '2px solid #fff', left: '75%' },
      title: 'Drag to connect Failure / Reject path',
    })
  );
}

function SuccessEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  selected,
}) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });
  const stroke = selected ? '#0B66C3' : '#15803D';
  const width = selected ? 3.5 : 2;

  return h(
    React.Fragment,
    null,
    h(BaseEdge, {
      id,
      path: edgePath,
      markerEnd,
      interactionWidth: 24,
      style: {
        stroke,
        strokeWidth: width,
        filter: selected ? 'drop-shadow(0 0 3px rgba(11,102,195,0.65))' : undefined,
      },
    }),
    h(
      EdgeLabelRenderer,
      null,
      h(
        'div',
        {
          style: {
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: 'none',
            zIndex: selected ? 1100 : 20,
          },
          className: selected
            ? 'px-2 py-0.5 rounded text-[10px] font-bold text-white bg-[#0B66C3] border-2 border-[#084A91] shadow-md whitespace-nowrap ring-2 ring-[#0B66C3]/35'
            : 'px-2 py-0.5 rounded text-[10px] font-semibold text-[#15803D] bg-[#F0FDF4] border border-[#BBF7D0] shadow-sm whitespace-nowrap',
        },
        selected ? 'Success · selected' : 'Success'
      )
    )
  );
}

function RejectEdge({ id, sourceX, sourceY, targetX, targetY, data, markerEnd, selected }) {
  const laneOffset = 90 + (data?.laneIdx || 0) * 60;
  const laneX = Math.max(sourceX, targetX) + laneOffset;
  const dropY = sourceY + 18;
  const r = 10;
  const goingUp = targetY < dropY;
  const dy = goingUp ? -r : r;

  const edgePath = [
    `M ${sourceX} ${sourceY}`,
    `L ${sourceX} ${dropY - r}`,
    `Q ${sourceX} ${dropY} ${sourceX + r} ${dropY}`,
    `L ${laneX - r} ${dropY}`,
    `Q ${laneX} ${dropY} ${laneX} ${dropY + dy}`,
    `L ${laneX} ${targetY - dy}`,
    `Q ${laneX} ${targetY} ${laneX - r} ${targetY}`,
    `L ${targetX} ${targetY}`,
  ].join(' ');

  const labelX = laneX;
  const labelY = (dropY + targetY) / 2;
  const stroke = selected ? '#9F1239' : '#DC2626';
  const width = selected ? 3.5 : 2;

  return h(
    React.Fragment,
    null,
    h(BaseEdge, {
      id,
      path: edgePath,
      markerEnd: selected
        ? { type: MarkerType.ArrowClosed, color: '#9F1239', width: 20, height: 20 }
        : markerEnd,
      interactionWidth: 24,
      style: {
        stroke,
        strokeWidth: width,
        strokeDasharray: '6 4',
        filter: selected ? 'drop-shadow(0 0 3px rgba(159,18,57,0.7))' : undefined,
      },
    }),
    h(
      EdgeLabelRenderer,
      null,
      h(
        'div',
        {
          style: {
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: 'none',
            zIndex: selected ? 1100 : 1000,
          },
          className: selected
            ? 'px-2 py-0.5 rounded text-[10px] font-bold text-white bg-[#9F1239] border-2 border-[#7F1D1D] shadow-md whitespace-nowrap ring-2 ring-[#DC2626]/40'
            : 'px-2 py-0.5 rounded text-[10px] font-semibold text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] shadow-sm whitespace-nowrap',
        },
        selected ? 'Reject / Failure · selected' : 'Reject / Failure'
      )
    )
  );
}

const nodeTypes = {
  startNode: StartNode,
  taskNode: TaskNode,
  endNode: EndNode,
};

const edgeTypes = {
  successEdge: SuccessEdge,
  rejectEdge: RejectEdge,
};

function buildGraph(tpl, selectedNodeId, selectedEdgeId, posMap, actionLabels) {
  const nodes = [];
  const edges = [];
  const baseX = 240;
  let y = 30;
  let stepNo = 0;
  let rejectLane = 0;

  tpl.nodes.forEach((n, idx) => {
    const saved = posMap[n.id];
    if (n.type === 'start') {
      nodes.push({
        id: n.id,
        type: 'startNode',
        position: saved || { x: baseX + 55, y },
        selected: n.id === selectedNodeId,
        data: { label: n.name || 'Workflow start' },
      });
      y += 90;
      const firstStep = tpl.nodes[idx + 1];
      if (firstStep) {
        const eid = `e-start-${firstStep.id}`;
        edges.push({
          id: eid,
          source: n.id,
          sourceHandle: 'success',
          target: firstStep.id,
          targetHandle: 'in',
          type: 'successEdge',
          selectable: true,
          selected: eid === selectedEdgeId,
          deletable: false,
          zIndex: eid === selectedEdgeId ? 40 : 10,
          markerEnd: { type: MarkerType.ArrowClosed, color: eid === selectedEdgeId ? '#0B66C3' : '#15803D', width: 18, height: 18 },
        });
      }
      return;
    }

    stepNo += 1;
    const isSys = n.type === 'system';
    const subtitle = isSys
      ? actionLabels[n.action] || n.action || 'Automated action'
      : (n.assignees && n.assignees.length ? n.assignees.join(', ') : 'Unassigned');

    nodes.push({
      id: n.id,
      type: 'taskNode',
      position: saved || { x: baseX, y },
      selected: n.id === selectedNodeId,
      data: {
        nodeType: n.type,
        stepNo,
        name: n.name,
        subtitle,
        slaDays: !isSys ? n.slaDays : null,
      },
    });
    y += 165;

    // Success path (onComplete -> target node or end)
    const successTarget = n.onComplete && tpl.nodes.some((x) => x.id === n.onComplete) ? n.onComplete : 'wf-end';
    const okId = `e-ok-${n.id}-${successTarget}`;
    edges.push({
      id: okId,
      source: n.id,
      sourceHandle: 'success',
      target: successTarget,
      targetHandle: 'in',
      type: 'successEdge',
      selectable: true,
      selected: okId === selectedEdgeId,
      deletable: true,
      zIndex: okId === selectedEdgeId ? 40 : 15,
      data: { kind: 'success', sourceId: n.id },
      markerEnd: { type: MarkerType.ArrowClosed, color: okId === selectedEdgeId ? '#0B66C3' : '#15803D', width: 18, height: 18 },
    });

    // Failure / Reject path (onReject -> earlier or alternate step)
    if (n.onReject && tpl.nodes.some((x) => x.id === n.onReject)) {
      const rejId = `e-rej-${n.id}-${n.onReject}`;
      edges.push({
        id: rejId,
        source: n.id,
        sourceHandle: 'reject',
        target: n.onReject,
        targetHandle: 'reject-in',
        type: 'rejectEdge',
        selectable: true,
        selected: rejId === selectedEdgeId,
        deletable: true,
        zIndex: rejId === selectedEdgeId ? 45 : 25,
        animated: rejId !== selectedEdgeId,
        data: { kind: 'reject', sourceId: n.id, laneIdx: rejectLane++ },
        markerEnd: { type: MarkerType.ArrowClosed, color: rejId === selectedEdgeId ? '#9F1239' : '#DC2626', width: 18, height: 18 },
      });
    }
  });

  nodes.push({
    id: 'wf-end',
    type: 'endNode',
    position: posMap['wf-end'] || { x: baseX + 52, y },
    data: {},
  });

  return { nodes, edges };
}

function WorkflowFlowApp({ tpl, selectedNodeId, focusNodeId, posMap, actionLabels, onSelectNode, onConnectEdge, onDeleteEdge, onNodeDragStop, onFocusHandled }) {
  const rfRef = useRef(null);
  const [selectedEdgeId, setSelectedEdgeId] = React.useState(null);
  const graph = useMemo(
    () => buildGraph(tpl, selectedNodeId, selectedEdgeId, posMap, actionLabels),
    [tpl, selectedNodeId, selectedEdgeId, posMap, actionLabels]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(graph.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(graph.edges);

  useEffect(() => {
    setNodes(graph.nodes);
    setEdges(graph.edges);
  }, [graph, setNodes, setEdges]);

  useEffect(() => {
    if (!focusNodeId || !rfRef.current) return;
    const target = graph.nodes.find((n) => n.id === focusNodeId);
    if (!target) return;
    const zoom = Math.max(rfRef.current.getZoom ? rfRef.current.getZoom() : 0.9, 0.88);
    setTimeout(() => {
      rfRef.current?.setCenter(target.position.x + 140, target.position.y + 65, { zoom, duration: 350 });
      if (onFocusHandled) onFocusHandled();
    }, 40);
  }, [focusNodeId, graph.nodes, onFocusHandled]);

  const handleNodeClick = useCallback(
    (_, node) => {
      setSelectedEdgeId(null);
      if (node.id !== 'wf-end' && onSelectNode) onSelectNode(node.id);
    },
    [onSelectNode]
  );

  const handleEdgeClick = useCallback((_, edge) => {
    setSelectedEdgeId(edge.id);
  }, []);

  const handlePaneClick = useCallback(() => {
    setSelectedEdgeId(null);
  }, []);

  const handleConnect = useCallback(
    (params) => {
      setSelectedEdgeId(null);
      if (onConnectEdge) onConnectEdge(params);
    },
    [onConnectEdge]
  );

  const handleEdgesDelete = useCallback(
    (deleted) => {
      deleted.forEach((edge) => {
        if (edge.deletable === false) return;
        if (onDeleteEdge) onDeleteEdge(edge);
      });
      setSelectedEdgeId(null);
    },
    [onDeleteEdge]
  );

  const handleDragStop = useCallback(
    (_, node) => {
      if (onNodeDragStop) onNodeDragStop(node.id, node.position);
    },
    [onNodeDragStop]
  );

  const handleInit = useCallback(
    (instance) => {
      rfRef.current = instance;
      if (focusNodeId) {
        setTimeout(() => {
          instance.fitView({ nodes: [{ id: focusNodeId }], padding: 0.6, maxZoom: 0.95, duration: 250 });
          if (onFocusHandled) onFocusHandled();
        }, 120);
        return;
      }
      // Frame the start node + first 4 steps at a comfortable zoomed-in view
      const initialNodes = graph.nodes.slice(0, 5).map((n) => ({ id: n.id }));
      setTimeout(() => {
        instance.fitView({ nodes: initialNodes, padding: 0.18, maxZoom: 0.95, duration: 0 });
      }, 60);
    },
    [graph.nodes, focusNodeId, onFocusHandled]
  );

  return h(
    ReactFlow,
    {
      nodes,
      edges,
      nodeTypes,
      edgeTypes,
      onInit: handleInit,
      onNodesChange,
      onEdgesChange,
      onNodeClick: handleNodeClick,
      onEdgeClick: handleEdgeClick,
      onPaneClick: handlePaneClick,
      onConnect: handleConnect,
      onEdgesDelete: handleEdgesDelete,
      onNodeDragStop: handleDragStop,
      edgesFocusable: true,
      elementsSelectable: true,
      deleteKeyCode: ['Backspace', 'Delete'],
      minZoom: 0.4,
      maxZoom: 1.5,
      proOptions: { hideAttribution: true },
    },
    h(Background, { gap: 18, size: 1, color: '#CBD5E1' }),
    h(Controls, { position: 'bottom-left', showInteractive: false }),
    h(MiniMap, {
      position: 'bottom-right',
      pannable: true,
      zoomable: true,
      nodeColor: (n) => {
        if (n.type === 'startNode') return '#0B66C3';
        if (n.type === 'endNode') return '#15803D';
        return n.data?.nodeType === 'system' ? '#0F766E' : '#3B82F6';
      },
      style: { border: '1px solid #E2E8F0', borderRadius: 6 },
    }),
    h(
      Panel,
      {
        position: 'top-left',
        className: 'bg-white/95 backdrop-blur border border-[#E2E8F0] rounded-md px-3 py-1.5 shadow-sm flex items-center gap-4 text-[11px] text-[#475569]',
      },
      h(
        'span',
        { className: 'inline-flex items-center gap-1.5 font-medium text-[#15803D]' },
        h('span', { className: 'inline-block w-5 h-0.5 bg-[#15803D]' }),
        'Success path'
      ),
      h(
        'span',
        { className: 'inline-flex items-center gap-1.5 font-medium text-[#DC2626]' },
        h('span', { className: 'inline-block w-5 border-t-2 border-dashed border-[#DC2626]' }),
        'Failure / Reject path'
      ),
      h(
        'span',
        { className: selectedEdgeId ? 'font-semibold text-[#0B66C3]' : 'text-[#64748B] hidden sm:inline' },
        selectedEdgeId ? 'Path selected — press Delete to remove' : 'Click a path to select · Delete to remove'
      )
    )
  );
}

let activeRoot = null;
let activeContainer = null;

window.KSFlowCanvas = {
  mount(container, props) {
    if (!container) return;
    if (activeContainer !== container) {
      if (activeRoot) {
        try { activeRoot.unmount(); } catch {}
      }
      activeRoot = createRoot(container);
      activeContainer = container;
    }
    activeRoot.render(h(WorkflowFlowApp, props));
  },
  unmount() {
    if (activeRoot) {
      try { activeRoot.unmount(); } catch {}
      activeRoot = null;
      activeContainer = null;
    }
  },
};

window.dispatchEvent(new CustomEvent('ksflow-ready'));
