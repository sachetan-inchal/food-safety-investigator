'use client';

export default function AlternativesPanel({ alternatives, palette }) {
  if (!alternatives || alternatives.length === 0) return null;

  return (
    <div className="panel animate-fade-in-up" style={{ gridArea: 'alternatives' }} id="alternatives-panel">
      <div className="panel-header">
        <span className="panel-icon">💡</span>
        <div>
          <h2 className="panel-title">Editor&apos;s Health Recommendations</h2>
          <p className="panel-subtitle">Healthier alternatives for key ingredients</p>
        </div>
      </div>

      <div className="alternatives-list stagger-children">
        {alternatives.map((alt, i) => (
          <div key={i} className="alt-card animate-slide-in">
            <div className="alt-arrow">
              <span className="alt-from">{alt.original}</span>
              <span className="alt-arrow-icon">↓</span>
              <span className="alt-to">{alt.replacement}</span>
            </div>
            <div className="alt-details">
              <p className="alt-benefit">{alt.benefit}</p>
              <div className="alt-score">
                <div className="alt-score-bar">
                  <div
                    className="alt-score-fill"
                    style={{ width: `${alt.improvementScore * 10}%` }}
                  />
                </div>
                <span className="alt-score-text">{alt.improvementScore}/10</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
