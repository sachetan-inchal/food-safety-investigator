'use client';
import { useRef, useEffect, useCallback, useState } from 'react';

// We'll render the force graph manually with canvas to avoid SSR issues with react-force-graph-2d
export default function KnowledgeGraph({ query, graphData, palette }) {
  const iframeRef = useRef(null);

  useEffect(() => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      if (query) {
        iframeRef.current.contentWindow.postMessage({ type: 'start_crawl', query }, '*');
      }
      if (graphData) {
        iframeRef.current.contentWindow.postMessage({ type: 'update_dashboard_graph', graphData, palette }, '*');
      }
    }
  }, [query, graphData, palette]);

  const handleIframeLoad = () => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      if (query) {
        iframeRef.current.contentWindow.postMessage({ type: 'start_crawl', query }, '*');
      }
      if (graphData) {
        iframeRef.current.contentWindow.postMessage({ type: 'update_dashboard_graph', graphData, palette }, '*');
      }
    }
  };

  if (!graphData || !graphData.nodes || graphData.nodes.length === 0) return null;

  return (
    <div className="animate-fade-in-up" style={{ gridArea: 'graph', width: '100%', height: '950px' }} id="knowledge-graph-panel">
      <iframe 
        ref={iframeRef} 
        src="/crawler.html" 
        style={{ width: '100%', height: '100%', border: 'none', background: 'transparent' }} 
        title="Integrated Food Investigation"
        onLoad={handleIframeLoad}
      />
    </div>
  );
}
