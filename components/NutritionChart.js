'use client';
import { useEffect, useRef } from 'react';
import { Chart, DoughnutController, BarController, ArcElement, Tooltip, Legend, BarElement, CategoryScale, LinearScale, RadialLinearScale, PointElement, LineElement, Filler } from 'chart.js';

Chart.register(DoughnutController, BarController, ArcElement, Tooltip, Legend, BarElement, CategoryScale, LinearScale, RadialLinearScale, PointElement, LineElement, Filler);

export default function NutritionChart({ nutrition, palette }) {
  const doughnutRef = useRef(null);
  const barRef = useRef(null);
  const doughnutChart = useRef(null);
  const barChart = useRef(null);

  useEffect(() => {
    if (!nutrition || !palette) return;

    // Destroy existing charts
    if (doughnutChart.current) doughnutChart.current.destroy();
    if (barChart.current) barChart.current.destroy();

    const colors = palette.chartColors || ['#8b0000', '#c49a6c', '#2e7d32', '#1a1a1a'];

    // Doughnut chart — Macros
    if (doughnutRef.current) {
      const ctx = doughnutRef.current.getContext('2d');
      doughnutChart.current = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: ['Protein', 'Carbs', 'Fat', 'Fiber', 'Sugar'],
          datasets: [{
            data: [nutrition.protein, nutrition.carbs, nutrition.fat, nutrition.fiber, nutrition.sugar],
            backgroundColor: colors.slice(0, 5),
            borderWidth: 2,
            borderColor: palette.cardBg || '#fff',
            hoverOffset: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          cutout: '55%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                color: palette.text,
                font: { family: "'Inter', sans-serif", size: 11 },
                padding: 12,
                usePointStyle: true,
                pointStyleWidth: 8
              }
            },
            tooltip: {
              backgroundColor: palette.cardBg,
              titleColor: palette.text,
              bodyColor: palette.textSecondary,
              borderColor: palette.border,
              borderWidth: 1,
              titleFont: { family: "'Playfair Display', serif", weight: 'bold' },
              bodyFont: { family: "'Inter', sans-serif" },
              callbacks: {
                label: (ctx) => ` ${ctx.label}: ${ctx.parsed}g`
              }
            }
          }
        }
      });
    }

    // Bar chart — Vitamins
    if (barRef.current && nutrition.vitamins) {
      const ctx2 = barRef.current.getContext('2d');
      const vitLabels = Object.keys(nutrition.vitamins);
      const vitData = Object.values(nutrition.vitamins);

      barChart.current = new Chart(ctx2, {
        type: 'bar',
        data: {
          labels: vitLabels,
          datasets: [{
            label: '% Daily Value',
            data: vitData,
            backgroundColor: colors.map(c => c + '99'),
            borderColor: colors,
            borderWidth: 1,
            borderRadius: 3
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          indexAxis: 'y',
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: palette.cardBg,
              titleColor: palette.text,
              bodyColor: palette.textSecondary,
              borderColor: palette.border,
              borderWidth: 1,
              callbacks: {
                label: (ctx) => ` ${ctx.parsed.x}% DV`
              }
            }
          },
          scales: {
            x: {
              max: 100,
              grid: { color: palette.border + '30' },
              ticks: { color: palette.textSecondary, font: { family: "'JetBrains Mono', monospace", size: 10 } }
            },
            y: {
              grid: { display: false },
              ticks: { color: palette.text, font: { family: "'Inter', sans-serif", size: 11 } }
            }
          }
        }
      });
    }

    return () => {
      if (doughnutChart.current) doughnutChart.current.destroy();
      if (barChart.current) barChart.current.destroy();
    };
  }, [nutrition, palette]);

  if (!nutrition) return null;

  return (
    <div className="chart-row">
      <div style={{ flex: '1', minWidth: '220px', maxWidth: '300px' }}>
        <canvas ref={doughnutRef} id="macro-chart"></canvas>
      </div>
      <div style={{ flex: '1', minWidth: '250px', maxWidth: '400px' }}>
        <span className="section-label" style={{ marginTop: '0.5rem', display: 'block' }}>Vitamin & Mineral (% Daily Value)</span>
        <canvas ref={barRef} id="vitamin-chart"></canvas>
      </div>
    </div>
  );
}
