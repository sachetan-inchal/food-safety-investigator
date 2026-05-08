'use client';
import { useEffect, useRef } from 'react';

export default function RiskIndicator({ score, palette }) {
  const svgRef = useRef(null);

  function describeArc(cx, cy, r, start, end) {
    const x1 = cx + r * Math.cos(start);
    const y1 = cy + r * Math.sin(start);
    const x2 = cx + r * Math.cos(end);
    const y2 = cy + r * Math.sin(end);
    const largeArc = (end - start) > Math.PI ? 1 : 0;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`;
  }

  useEffect(() => {
    if (!svgRef.current || score == null || !palette) return;

    const svg = svgRef.current;
    // Clear
    svg.innerHTML = '';

    const width = 180;
    const height = 100;
    const cx = width / 2;
    const cy = 85;
    const radius = 70;
    const startAngle = Math.PI;
    const endAngle = 2 * Math.PI;
    const scoreAngle = startAngle + (score / 10) * (endAngle - startAngle);

    // Background arc
    const bgPath = describeArc(cx, cy, radius, startAngle, endAngle);
    const bgArc = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    bgArc.setAttribute('d', bgPath);
    bgArc.setAttribute('fill', 'none');
    bgArc.setAttribute('stroke', palette.border + '30');
    bgArc.setAttribute('stroke-width', '12');
    bgArc.setAttribute('stroke-linecap', 'round');
    svg.appendChild(bgArc);

    // Colored arc with gradient stops
    const gradId = 'riskGrad' + Math.random().toString(36).slice(2);
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const grad = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
    grad.setAttribute('id', gradId);
    grad.setAttribute('x1', '0%'); grad.setAttribute('y1', '0%');
    grad.setAttribute('x2', '100%'); grad.setAttribute('y2', '0%');

    const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop1.setAttribute('offset', '0%'); stop1.setAttribute('stop-color', palette.riskLow);
    const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop2.setAttribute('offset', '50%'); stop2.setAttribute('stop-color', palette.riskMedium);
    const stop3 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop3.setAttribute('offset', '100%'); stop3.setAttribute('stop-color', palette.riskHigh);

    grad.appendChild(stop1);
    grad.appendChild(stop2);
    grad.appendChild(stop3);
    defs.appendChild(grad);
    svg.appendChild(defs);

    const scorePath = describeArc(cx, cy, radius, startAngle, scoreAngle);
    const scoreArc = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    scoreArc.setAttribute('d', scorePath);
    scoreArc.setAttribute('fill', 'none');
    scoreArc.setAttribute('stroke', `url(#${gradId})`);
    scoreArc.setAttribute('stroke-width', '12');
    scoreArc.setAttribute('stroke-linecap', 'round');

    // Animate
    const arcLength = radius * (scoreAngle - startAngle);
    scoreArc.setAttribute('stroke-dasharray', arcLength);
    scoreArc.setAttribute('stroke-dashoffset', arcLength);
    scoreArc.style.transition = 'stroke-dashoffset 1.2s ease-out';
    svg.appendChild(scoreArc);

    // Needle dot
    const needleX = cx + radius * Math.cos(scoreAngle);
    const needleY = cy + radius * Math.sin(scoreAngle);
    const needle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    needle.setAttribute('cx', needleX);
    needle.setAttribute('cy', needleY);
    needle.setAttribute('r', '6');
    needle.setAttribute('fill', score > 6.5 ? palette.riskHigh : score > 4 ? palette.riskMedium : palette.riskLow);
    needle.setAttribute('stroke', palette.cardBg || '#fff');
    needle.setAttribute('stroke-width', '2');
    needle.style.opacity = '0';
    needle.style.transition = 'opacity 0.3s ease 1s';
    svg.appendChild(needle);

    // Trigger animation
    requestAnimationFrame(() => {
      scoreArc.setAttribute('stroke-dashoffset', '0');
      needle.style.opacity = '1';
    });

  }, [score, palette]);



  const riskLabel = score > 6.5 ? 'HIGH RISK' : score > 4 ? 'MODERATE RISK' : 'LOW RISK';
  const riskColor = score > 6.5 ? palette?.riskHigh : score > 4 ? palette?.riskMedium : palette?.riskLow;

  return (
    <div className="risk-gauge-container" id="risk-gauge">
      <svg ref={svgRef} className="risk-gauge-svg" viewBox="0 0 180 100"></svg>
      <span className="risk-score-text" style={{ color: riskColor }}>{score}/10</span>
      <span className="risk-label-text" style={{ color: riskColor }}>{riskLabel}</span>
    </div>
  );
}
