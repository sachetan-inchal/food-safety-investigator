'use client';
import { useState, useCallback, useEffect } from 'react';
import SearchBar from '@/components/SearchBar';
import NewspaperHeader from '@/components/NewspaperHeader';
import FoodAnalysisViewer from '@/components/FoodAnalysisViewer';
import AnatomyVisualizer from '@/components/AnatomyVisualizer';
import KnowledgeGraph from '@/components/KnowledgeGraph';
import AlternativesPanel from '@/components/AlternativesPanel';
import ChatbotEmbed from '@/components/ChatbotEmbed';
import { fetchFoodGraph, buildGraphData, getAvailableFoods } from '@/lib/foodGraph';
import { generateLayout } from '@/lib/proceduralEngine';

export default function Home() {
  const [foodData, setFoodData] = useState(null);
  const [graphData, setGraphData] = useState(null);
  const [layoutConfig, setLayoutConfig] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [currentQuery, setCurrentQuery] = useState('');
  const [matrixWords, setMatrixWords] = useState([]);



  // Listen for matrix stream from crawler iframe
  useEffect(() => {
    const handleMessage = (e) => {
      if (e.data && e.data.type === 'matrix_stream' && Array.isArray(e.data.chunks)) {
        // Set words and let the SearchBar component handle their lifecycle
        setMatrixWords(e.data.chunks);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const applyTheme = useCallback((palette) => {
    const root = document.documentElement;
    root.style.setProperty('--text', palette.text);
    root.style.setProperty('--text-secondary', palette.textSecondary);
    root.style.setProperty('--accent', palette.accent);
    root.style.setProperty('--accent-secondary', palette.accentSecondary);
    root.style.setProperty('--glass-bg', palette.glassBg);
    root.style.setProperty('--glass-bg-hover', palette.glassBgHover);
    root.style.setProperty('--glass-border', palette.glassBorder);
    root.style.setProperty('--glass-blur', palette.glassBlur);
    root.style.setProperty('--glass-shadow', palette.glassShadow);
    root.style.setProperty('--card-radius', palette.cardRadius);
    root.style.setProperty('--highlight', palette.highlight);
    root.style.setProperty('--risk-high', palette.riskHigh);
    root.style.setProperty('--risk-medium', palette.riskMedium);
    root.style.setProperty('--risk-low', palette.riskLow);
    // Set background gradient on body
    document.body.style.background = palette.bgGradient;
    document.body.style.backgroundAttachment = 'fixed';
    // Set orb colors via CSS vars
    if (palette.bgOrbs && palette.bgOrbs.length >= 2) {
      root.style.setProperty('--orb1', palette.bgOrbs[0]);
      root.style.setProperty('--orb2', palette.bgOrbs[1]);
    }
  }, []);

  const handleSearch = useCallback(async (query, fdcId = null, options = {}) => {
    setIsLoading(true);
    setHasSearched(true);
    setCurrentQuery(query);

    // Generate procedural layout
    const config = generateLayout(query);
    setLayoutConfig(config);
    applyTheme(config.palette);

    try {
      // Fetch food data
      const data = await fetchFoodGraph(query, { fdcId, ...options });
      setFoodData(data);

      // Build graph data
      const gData = buildGraphData(data);
      setGraphData(gData);
    } catch (err) {
      console.error('Error fetching food data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [applyTheme]);

  const gridStyle = layoutConfig ? {
    gridTemplateAreas: layoutConfig.layout.grid,
    gridTemplateColumns: layoutConfig.layout.columns,
    gridTemplateRows: layoutConfig.layout.rows,
  } : {};

  return (
    <main>
      <NewspaperHeader
        edition={layoutConfig?.edition}
        headline={layoutConfig?.headline}
        decorative={layoutConfig?.decorative}
      />

      <SearchBar
        onSearch={handleSearch}
        suggestions={getAvailableFoods()}
        matrixWords={matrixWords}
      />

      {isLoading && (
        <div className="loading-container">
          <div className="loading-spinner" />
          <p className="loading-text">Investigating food data...</p>
        </div>
      )}

      {!hasSearched && !isLoading && (
        <div className="landing-container">
          <div className="landing-icon">🔬</div>
          <h2 className="landing-title">Food Investigation Bureau</h2>
          <p className="landing-desc">
            Search any food to receive a comprehensive investigative report — 
            complete with ingredient analysis, organ impact mapping, nutritional 
            data, and healthier alternatives.
          </p>
          <div className="landing-features">
            <div className="landing-feature">
              <div className="landing-feature-icon">📋</div>
              <h3 className="landing-feature-title">Ingredient Analysis</h3>
              <p className="landing-feature-desc">Detailed breakdown of every ingredient with risk assessment</p>
            </div>
            <div className="landing-feature">
              <div className="landing-feature-icon">🫀</div>
              <h3 className="landing-feature-title">Body Impact Map</h3>
              <p className="landing-feature-desc">See which organs are affected and how severely</p>
            </div>
            <div className="landing-feature">
              <div className="landing-feature-icon">🕸️</div>
              <h3 className="landing-feature-title">Knowledge Graph</h3>
              <p className="landing-feature-desc">Explore food-ingredient-nutrient-organ relationships</p>
            </div>
            <div className="landing-feature">
              <div className="landing-feature-icon">💡</div>
              <h3 className="landing-feature-title">Smart Alternatives</h3>
              <p className="landing-feature-desc">Healthier ingredient swaps with improvement scores</p>
            </div>
          </div>
        </div>
      )}

      {foodData && !isLoading && (
        <>
          <div className="dashboard-grid" style={gridStyle} id="dashboard-main-grid">
            <FoodAnalysisViewer
              foodData={foodData}
              palette={layoutConfig?.palette}
              decorative={layoutConfig?.decorative}
            />

            <AnatomyVisualizer
              affectedOrgans={foodData.affectedOrgans}
              palette={layoutConfig?.palette}
            />

            <KnowledgeGraph
              query={currentQuery}
              graphData={graphData}
              palette={layoutConfig?.palette}
            />

            <AlternativesPanel
              alternatives={foodData.alternatives}
              palette={layoutConfig?.palette}
            />
          </div>

          <footer className="dashboard-footer" id="dashboard-footer">
            {layoutConfig?.decorative?.ornament} This report was procedurally generated by The Food Investigation Bureau {layoutConfig?.decorative?.ornament}
            <br />
            Layout: {layoutConfig?.layout?.name} • Theme: {layoutConfig?.palette?.name} • Edition #{layoutConfig?.edition?.number}
          </footer>
        </>
      )}
      <ChatbotEmbed />
    </main>
  );
}
