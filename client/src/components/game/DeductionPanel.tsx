import { useState, useRef, useEffect } from 'react';
import { useGameStore, selectCollectedEvidence } from '../../stores/game.store';
import { gameApi } from '../../services/api';
import { motion } from 'framer-motion';
import { GitBranch, Plus, Link2, Trash2 } from 'lucide-react';

interface DeductionNode {
  id: string;
  type: 'evidence' | 'statement' | 'character' | 'deduction' | 'motive' | 'method';
  refId?: string;
  text?: string;
  x: number;
  y: number;
}

interface Connection {
  id: string;
  from: string;
  to: string;
  type: 'proves' | 'contradicts' | 'supports' | 'implies';
}

export default function DeductionPanel() {
  const { caseData, gameState, sessionId } = useGameStore();
  const collectedEvidence = useGameStore(selectCollectedEvidence);

  const [nodes, setNodes] = useState<DeductionNode[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [connectingFrom, setConnectingFrom] = useState<string | null>(null);
  const [draggedNode, setDraggedNode] = useState<string | null>(null);

  const boardRef = useRef<HTMLDivElement>(null);

  // Load initial board state
  useEffect(() => {
    if (gameState?.notebook.deductionBoard) {
      setNodes(gameState.notebook.deductionBoard.nodes || []);
      setConnections(gameState.notebook.deductionBoard.connections || []);
    }
  }, [gameState?.notebook.deductionBoard]);

  if (!caseData || !gameState || !sessionId) return null;

  const handleAddNode = async (
    type: DeductionNode['type'],
    refId?: string,
    text?: string
  ) => {
    const boardRect = boardRef.current?.getBoundingClientRect();
    const x = boardRect ? boardRect.width / 2 - 75 : 200;
    const y = boardRect ? boardRect.height / 2 - 30 : 200;

    try {
      const response = await gameApi.addDeductionNode(sessionId, {
        type,
        refId,
        text,
        x,
        y,
      });

      if (response.data.node) {
        setNodes((prev) => [...prev, response.data.node]);
      }
    } catch (error) {
      console.error('Failed to add node:', error);
    }
  };

  const handleConnect = async (toNodeId: string) => {
    if (!connectingFrom || connectingFrom === toNodeId) {
      setConnectingFrom(null);
      return;
    }

    try {
      const response = await gameApi.connectNodes(
        sessionId,
        connectingFrom,
        toNodeId,
        'proves' // Default connection type
      );

      if (response.data.valid) {
        setConnections((prev) => [
          ...prev,
          {
            id: response.data.connectionId,
            from: connectingFrom,
            to: toNodeId,
            type: 'proves',
          },
        ]);

        if (response.data.unlocks?.newInsight) {
          alert(`New insight: ${response.data.unlocks.newInsight}`);
        }
      } else {
        alert(response.data.message);
      }
    } catch (error) {
      console.error('Failed to connect nodes:', error);
    }

    setConnectingFrom(null);
  };

  const handleNodeDrag = (nodeId: string, e: React.MouseEvent) => {
    if (!boardRef.current) return;

    const boardRect = boardRef.current.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return;

    const startNodeX = node.x;
    const startNodeY = node.y;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;

      setNodes((prev) =>
        prev.map((n) =>
          n.id === nodeId
            ? {
                ...n,
                x: Math.max(0, Math.min(boardRect.width - 150, startNodeX + dx)),
                y: Math.max(0, Math.min(boardRect.height - 60, startNodeY + dy)),
              }
            : n
        )
      );
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      setDraggedNode(null);
    };

    setDraggedNode(nodeId);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const getNodeLabel = (node: DeductionNode): string => {
    if (node.text) return node.text;

    if (node.refId) {
      if (node.type === 'evidence') {
        const ev = caseData.evidence.find((e) => e.id === node.refId);
        return ev?.name || 'Unknown';
      }
      if (node.type === 'character') {
        const char = caseData.characters.find((c) => c.id === node.refId);
        return char?.name || 'Unknown';
      }
    }

    return 'Node';
  };

  return (
    <div className="h-full flex flex-col">
      {/* Toolbar */}
      <div className="p-4 border-b border-noir-800 flex flex-wrap gap-2">
        <span className="text-noir-400 text-sm mr-2">Add:</span>

        {/* Evidence dropdown */}
        <select
          onChange={(e) => {
            if (e.target.value) {
              handleAddNode('evidence', e.target.value);
              e.target.value = '';
            }
          }}
          className="input py-1 px-2 text-sm w-auto"
          defaultValue=""
        >
          <option value="" disabled>
            + Evidence
          </option>
          {collectedEvidence.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.name}
            </option>
          ))}
        </select>

        {/* Character dropdown */}
        <select
          onChange={(e) => {
            if (e.target.value) {
              handleAddNode('character', e.target.value);
              e.target.value = '';
            }
          }}
          className="input py-1 px-2 text-sm w-auto"
          defaultValue=""
        >
          <option value="" disabled>
            + Character
          </option>
          {caseData.characters
            .filter((c) => !c.isWitness)
            .map((char) => (
              <option key={char.id} value={char.id}>
                {char.name}
              </option>
            ))}
        </select>

        {/* Deduction type buttons */}
        <button
          onClick={() => handleAddNode('motive', undefined, 'Motive')}
          className="btn-ghost text-sm"
        >
          + Motive
        </button>
        <button
          onClick={() => handleAddNode('method', undefined, 'Method')}
          className="btn-ghost text-sm"
        >
          + Method
        </button>
        <button
          onClick={() => {
            const text = prompt('Enter your deduction:');
            if (text) handleAddNode('deduction', undefined, text);
          }}
          className="btn-ghost text-sm"
        >
          + Deduction
        </button>

        {connectingFrom && (
          <span className="ml-4 text-gold-400 text-sm animate-pulse">
            Click another node to connect...
          </span>
        )}
      </div>

      {/* Deduction Board */}
      <div
        ref={boardRef}
        className="flex-1 relative bg-noir-900/50 overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(255,255,255,0.05) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        {/* Connection Lines (SVG) */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          {connections.map((conn) => {
            const fromNode = nodes.find((n) => n.id === conn.from);
            const toNode = nodes.find((n) => n.id === conn.to);
            if (!fromNode || !toNode) return null;

            const x1 = fromNode.x + 75;
            const y1 = fromNode.y + 30;
            const x2 = toNode.x + 75;
            const y2 = toNode.y + 30;

            return (
              <g key={conn.id}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  className={`connection-line ${conn.type}`}
                  markerEnd="url(#arrowhead)"
                />
              </g>
            );
          })}

          {/* Arrow marker definition */}
          <defs>
            <marker
              id="arrowhead"
              markerWidth="10"
              markerHeight="7"
              refX="9"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 10 3.5, 0 7" fill="currentColor" />
            </marker>
          </defs>
        </svg>

        {/* Nodes */}
        {nodes.map((node) => (
          <motion.div
            key={node.id}
            className={`deduction-node ${node.type} ${
              selectedNode === node.id ? 'ring-2 ring-gold-500' : ''
            } ${connectingFrom === node.id ? 'ring-2 ring-blue-500' : ''}`}
            style={{
              left: node.x,
              top: node.y,
              width: 150,
              zIndex: draggedNode === node.id ? 100 : 1,
            }}
            onMouseDown={(e) => handleNodeDrag(node.id, e)}
            onClick={() => {
              if (connectingFrom) {
                handleConnect(node.id);
              } else {
                setSelectedNode(node.id === selectedNode ? null : node.id);
              }
            }}
          >
            <div className="text-xs text-noir-500 mb-1 capitalize">
              {node.type}
            </div>
            <div className="text-sm text-noir-200 truncate">
              {getNodeLabel(node)}
            </div>

            {/* Node actions */}
            {selectedNode === node.id && (
              <div className="absolute -top-8 left-0 flex gap-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setConnectingFrom(node.id);
                    setSelectedNode(null);
                  }}
                  className="p-1 bg-noir-700 rounded hover:bg-noir-600"
                  title="Connect"
                >
                  <Link2 className="w-4 h-4 text-gold-400" />
                </button>
              </div>
            )}
          </motion.div>
        ))}

        {/* Empty state */}
        {nodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-noir-500">
            <div className="text-center">
              <GitBranch className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Add evidence and characters to start building your case</p>
            </div>
          </div>
        )}
      </div>

      {/* Completed Chains */}
      {gameState.notebook.deductionBoard.completedChains?.length > 0 && (
        <div className="p-4 border-t border-noir-800 bg-noir-900/50">
          <h3 className="text-sm text-gold-400 mb-2">Completed Deductions</h3>
          <div className="space-y-2">
            {gameState.notebook.deductionBoard.completedChains.map((chain: any) => (
              <div
                key={chain.id}
                className="text-sm text-noir-300 p-2 bg-gold-900/20 rounded border border-gold-500/30"
              >
                {chain.conclusion}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
