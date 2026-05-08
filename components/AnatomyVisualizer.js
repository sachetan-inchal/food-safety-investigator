'use client';
import { useState, useMemo } from 'react';

// SVG paths for a simplified human body with labeled organs
const ORGAN_PATHS = {
  brain: {
    path: "M 150,45 C 150,25 135,15 120,15 C 105,15 95,22 92,32 C 82,28 72,35 72,48 C 72,58 80,65 90,65 L 150,65 C 160,65 168,58 168,48 C 168,38 162,30 155,32 C 152,22 145,15 135,15",
    center: [120, 40],
    label: "Brain"
  },
  heart: {
    path: "M 110,140 C 110,130 100,120 90,120 C 80,120 75,130 75,135 C 75,155 110,175 110,175 C 110,175 145,155 145,135 C 145,130 140,120 130,120 C 120,120 110,130 110,140",
    center: [110, 145],
    label: "Heart"
  },
  liver: {
    path: "M 75,185 C 65,185 60,195 62,205 C 64,215 75,225 90,228 C 105,231 125,225 130,215 C 135,205 130,190 120,185 C 110,180 85,180 75,185",
    center: [97, 207],
    label: "Liver"
  },
  stomach: {
    path: "M 125,190 C 135,190 145,200 145,215 C 145,230 135,245 120,248 C 105,251 100,245 100,235 C 100,225 110,220 115,215 C 120,210 125,200 125,190",
    center: [125, 220],
    label: "Stomach"
  },
  kidney: {
    path: "M 68,230 C 58,230 52,240 54,252 C 56,264 65,270 72,268 C 79,266 82,255 80,245 C 78,235 75,230 68,230 M 168,230 C 178,230 184,240 182,252 C 180,264 171,270 164,268 C 157,266 154,255 156,245 C 158,235 161,230 168,230",
    center: [118, 250],
    label: "Kidneys"
  },
  intestines: {
    path: "M 85,270 C 75,275 70,290 75,305 C 80,320 95,325 110,325 C 125,325 140,320 145,305 C 150,290 145,275 135,270 C 125,265 95,265 85,270",
    center: [110, 295],
    label: "Intestines"
  }
};

// Body outline
const BODY_OUTLINE = "M 120,10 C 145,10 165,30 165,55 L 165,70 C 165,75 160,80 155,82 L 170,85 C 185,90 195,105 195,120 L 195,180 C 195,190 185,195 180,195 L 170,195 L 165,195 L 165,270 C 165,290 160,320 155,340 L 155,380 C 155,395 150,400 145,400 L 125,400 C 120,400 115,395 115,380 L 115,360 L 120,340 L 105,360 L 105,380 C 105,395 100,400 95,400 L 75,400 C 70,400 65,395 65,380 L 65,340 C 60,320 55,290 55,270 L 55,195 L 50,195 L 40,195 C 35,195 25,190 25,180 L 25,120 C 25,105 35,90 50,85 L 65,82 C 60,80 55,75 55,70 L 55,55 C 55,30 75,10 100,10 Z";

export default function AnatomyVisualizer({ affectedOrgans, palette }) {
  const [activeOrgan, setActiveOrgan] = useState(null);

  const organData = useMemo(() => {
    if (!affectedOrgans) return {};
    const map = {};
    affectedOrgans.forEach(o => {
      map[o.organ] = o;
    });
    return map;
  }, [affectedOrgans]);

  function getSeverityColor(severity) {
    if (!palette) return '#888';
    if (severity >= 7) return palette.riskHigh;
    if (severity >= 4) return palette.riskMedium;
    return palette.riskLow;
  }

  function getSeverityOpacity(severity) {
    return 0.3 + (severity / 10) * 0.7;
  }

  if (!affectedOrgans) return null;

  return (
    <div className="panel animate-fade-in-up" style={{ gridArea: 'anatomy' }} id="anatomy-panel">
      <div className="panel-header">
        <span className="panel-icon">🫀</span>
        <div>
          <h2 className="panel-title">Human Body Impact</h2>
          <p className="panel-subtitle">Organ-level health impact analysis</p>
        </div>
      </div>

      <div className="anatomy-container">
        {/* SVG Body */}
        <div className="anatomy-svg-wrap">
          <svg viewBox="0 0 240 420" xmlns="http://www.w3.org/2000/svg">
            {/* Body outline */}
            <path
              d={BODY_OUTLINE}
              fill={palette ? palette.bg + '80' : '#f0f0f0'}
              stroke={palette ? palette.border : '#333'}
              strokeWidth="1.5"
              opacity="0.5"
            />

            {/* Organs */}
            {Object.entries(ORGAN_PATHS).map(([key, organ]) => {
              const data = organData[key];
              const severity = data?.severity || 0;
              const color = getSeverityColor(severity);
              const isActive = activeOrgan === key;

              return (
                <g key={key}
                  onMouseEnter={() => setActiveOrgan(key)}
                  onMouseLeave={() => setActiveOrgan(null)}
                  onClick={() => setActiveOrgan(isActive ? null : key)}
                  style={{ cursor: 'pointer' }}
                >
                  <path
                    d={organ.path}
                    fill={color}
                    fillOpacity={getSeverityOpacity(severity)}
                    stroke={isActive ? color : palette?.border || '#333'}
                    strokeWidth={isActive ? 2.5 : 1}
                    style={{
                      transition: 'all 0.3s ease',
                      filter: isActive ? `drop-shadow(0 0 6px ${color})` : 'none'
                    }}
                  />
                  {/* Label */}
                  <text
                    x={organ.center[0]}
                    y={organ.center[1]}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={palette?.text || '#333'}
                    fontSize="8"
                    fontFamily="Inter, sans-serif"
                    fontWeight={isActive ? '700' : '500'}
                    style={{ pointerEvents: 'none' }}
                  >
                    {organ.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Legend */}
        <div className="anatomy-legend">
          <span className="section-label">Impact Details</span>
          {affectedOrgans.map((organ) => {
            const isActive = activeOrgan === organ.organ;
            const color = getSeverityColor(organ.severity);
            return (
              <div
                key={organ.organ}
                className={`organ-item ${isActive ? 'active' : ''}`}
                onMouseEnter={() => setActiveOrgan(organ.organ)}
                onMouseLeave={() => setActiveOrgan(null)}
                onClick={() => setActiveOrgan(isActive ? null : organ.organ)}
              >
                <span
                  className="organ-dot"
                  style={{ backgroundColor: color, opacity: getSeverityOpacity(organ.severity) }}
                />
                <span className="organ-name">
                  {organ.organ.charAt(0).toUpperCase() + organ.organ.slice(1)}
                </span>
                <span className="organ-severity" style={{ color }}>
                  {organ.severity}/10
                </span>
                <p className="organ-reason">{organ.reason}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
