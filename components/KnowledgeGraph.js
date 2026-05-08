'use client';
import { useRef, useEffect, useCallback, useState } from 'react';

// We'll render the force graph manually with canvas to avoid SSR issues with react-force-graph-2d
export default function KnowledgeGraph({ graphData, palette }) {
  const canvasRef = useRef(null);
  const [hoveredNode, setHoveredNode] = useState(null);
  const [tooltip, setTooltip] = useState(null);
  const nodesRef = useRef([]);
  const linksRef = useRef([]);
  const animRef = useRef(null);
  const dragRef = useRef(null);
  const offsetRef = useRef({ x: 0, y: 0 });
  const scaleRef = useRef(1);

  const NODE_COLORS = {
    food: '#e74c3c',
    ingredient: '#f39c12',
    nutrient: '#3498db',
    organ: '#2ecc71'
  };

  const getNodeColor = useCallback((type) => {
    if (!palette) return NODE_COLORS[type] || '#999';
    const colors = palette.chartColors || [];
    switch (type) {
      case 'food': return colors[0] || '#e74c3c';
      case 'ingredient': return colors[1] || '#f39c12';
      case 'nutrient': return colors[2] || '#3498db';
      case 'organ': return colors[3] || '#2ecc71';
      default: return colors[4] || '#999';
    }
  }, [palette]);

  useEffect(() => {
    if (!graphData || !graphData.nodes || graphData.nodes.length === 0 || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = 400;
    const W = canvas.width;
    const H = canvas.height;

    // Initialize node positions
    const centerX = W / 2;
    const centerY = H / 2;

    const nodes = graphData.nodes.map((n, i) => {
      const angle = (2 * Math.PI * i) / graphData.nodes.length;
      const r = 80 + Math.random() * 80;
      return {
        ...n,
        x: centerX + r * Math.cos(angle) + (Math.random() - 0.5) * 40,
        y: centerY + r * Math.sin(angle) + (Math.random() - 0.5) * 40,
        vx: 0,
        vy: 0
      };
    });

    const nodeMap = {};
    nodes.forEach(n => { nodeMap[n.id] = n; });

    const links = graphData.links.map(l => ({
      ...l,
      source: nodeMap[typeof l.source === 'string' ? l.source : l.source.id] || l.source,
      target: nodeMap[typeof l.target === 'string' ? l.target : l.target.id] || l.target,
    })).filter(l => l.source && l.target && l.source.x != null && l.target.x != null);

    nodesRef.current = nodes;
    linksRef.current = links;

    // Simple force simulation
    let alpha = 1;
    function simulate() {
      alpha *= 0.995;
      if (alpha < 0.001) alpha = 0;

      // Center gravity
      nodes.forEach(n => {
        n.vx += (centerX - n.x) * 0.001 * alpha;
        n.vy += (centerY - n.y) * 0.001 * alpha;
      });

      // Repulsion between nodes
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[j].x - nodes[i].x;
          const dy = nodes[j].y - nodes[i].y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const force = (300 / (dist * dist)) * alpha;
          nodes[i].vx -= dx * force / dist;
          nodes[i].vy -= dy * force / dist;
          nodes[j].vx += dx * force / dist;
          nodes[j].vy += dy * force / dist;
        }
      }

      // Spring force for links
      links.forEach(l => {
        if (!l.source.x || !l.target.x) return;
        const dx = l.target.x - l.source.x;
        const dy = l.target.y - l.source.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const force = (dist - 100) * 0.005 * alpha;
        l.source.vx += dx * force / dist;
        l.source.vy += dy * force / dist;
        l.target.vx -= dx * force / dist;
        l.target.vy -= dy * force / dist;
      });

      // Apply velocities
      nodes.forEach(n => {
        if (n === dragRef.current) return;
        n.vx *= 0.8;
        n.vy *= 0.8;
        n.x += n.vx;
        n.y += n.vy;
        // Bounds
        n.x = Math.max(30, Math.min(W - 30, n.x));
        n.y = Math.max(30, Math.min(H - 30, n.y));
      });
    }

    function draw() {
      simulate();
      ctx.clearRect(0, 0, W, H);

      // Background
      ctx.fillStyle = palette?.highlight || '#fafafa';
      ctx.fillRect(0, 0, W, H);

      // Draw links
      links.forEach(l => {
        if (!l.source.x || !l.target.x) return;
        ctx.beginPath();
        ctx.moveTo(l.source.x, l.source.y);
        ctx.lineTo(l.target.x, l.target.y);
        ctx.strokeStyle = l.type === 'protects' ? (palette?.riskLow || '#2ecc71') + '60' : (palette?.border || '#ccc') + '40';
        ctx.lineWidth = l.type === 'protects' ? 2 : 1;
        ctx.stroke();

        // Link label
        const mx = (l.source.x + l.target.x) / 2;
        const my = (l.source.y + l.target.y) / 2;
        ctx.fillStyle = (palette?.textSecondary || '#999') + '90';
        ctx.font = '8px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(l.type || '', mx, my - 3);
      });

      // Draw nodes
      nodes.forEach(n => {
        const r = n.type === 'food' ? 18 : n.type === 'organ' ? 14 : n.type === 'ingredient' ? 12 : 9;
        const color = getNodeColor(n.type);
        const isHovered = hoveredNode === n.id;

        // Glow effect
        if (isHovered) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, r + 6, 0, 2 * Math.PI);
          ctx.fillStyle = color + '30';
          ctx.fill();
        }

        // Node circle
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, 2 * Math.PI);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = palette?.cardBg || '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Node label
        ctx.fillStyle = palette?.text || '#333';
        ctx.font = `${isHovered ? 'bold ' : ''}${n.type === 'food' ? 11 : 9}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(n.name, n.x, n.y + r + 12);
      });

      animRef.current = requestAnimationFrame(draw);
    }

    draw();

    // Mouse interactions
    function getNodeAt(mx, my) {
      for (const n of nodes) {
        const r = n.type === 'food' ? 18 : n.type === 'organ' ? 14 : 12;
        const dx = mx - n.x;
        const dy = my - n.y;
        if (dx * dx + dy * dy < (r + 4) * (r + 4)) return n;
      }
      return null;
    }

    function handleMouseMove(e) {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      if (dragRef.current) {
        dragRef.current.x = mx;
        dragRef.current.y = my;
        dragRef.current.vx = 0;
        dragRef.current.vy = 0;
        alpha = 0.3;
        return;
      }

      const node = getNodeAt(mx, my);
      setHoveredNode(node ? node.id : null);
      canvas.style.cursor = node ? 'grab' : 'default';

      if (node) {
        setTooltip({ x: mx, y: my, node });
      } else {
        setTooltip(null);
      }
    }

    function handleMouseDown(e) {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const node = getNodeAt(mx, my);
      if (node) {
        dragRef.current = node;
        canvas.style.cursor = 'grabbing';
        alpha = 0.5;
      }
    }

    function handleMouseUp() {
      dragRef.current = null;
      canvas.style.cursor = 'default';
    }

    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('mouseleave', () => {
      dragRef.current = null;
      setTooltip(null);
      setHoveredNode(null);
    });

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mousedown', handleMouseDown);
      canvas.removeEventListener('mouseup', handleMouseUp);
    };
  }, [graphData, palette, getNodeColor, hoveredNode]);

  if (!graphData || !graphData.nodes || graphData.nodes.length === 0) return null;

  return (
    <div className="panel animate-fade-in-up" style={{ gridArea: 'graph' }} id="knowledge-graph-panel">
      <div className="panel-header">
        <span className="panel-icon">🕸️</span>
        <div>
          <h2 className="panel-title">Knowledge Graph</h2>
          <p className="panel-subtitle">Food → Ingredient → Nutrient → Organ relationships</p>
        </div>
      </div>

      <div className="graph-container" style={{ position: 'relative' }}>
        <canvas ref={canvasRef} style={{ width: '100%', height: '400px', display: 'block' }} id="graph-canvas" />
        {tooltip && (
          <div className="graph-tooltip" style={{ left: tooltip.x + 10, top: tooltip.y - 30 }}>
            <strong>{tooltip.node.name}</strong>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              {tooltip.node.type}
            </div>
          </div>
        )}
      </div>

      <div className="graph-legend">
        {[
          { type: 'food', label: 'Food' },
          { type: 'ingredient', label: 'Ingredient' },
          { type: 'nutrient', label: 'Nutrient' },
          { type: 'organ', label: 'Organ' }
        ].map(item => (
          <span key={item.type} className="graph-legend-item">
            <span className="graph-legend-dot" style={{ backgroundColor: getNodeColor(item.type) }} />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
