'use client';
import { useState } from 'react';
import NutritionChart from './NutritionChart';
import RiskIndicator from './RiskIndicator';

export default function FoodAnalysisViewer({ foodData, palette, decorative }) {
  const [expandedIngredient, setExpandedIngredient] = useState(null);

  if (!foodData) return null;

  return (
    <div className="panel animate-fade-in-up" style={{ gridArea: 'analysis' }} id="food-analysis-panel">
      <div className="panel-header">
        <span className="panel-icon">📋</span>
        <div>
          <h2 className="panel-title">{foodData.name} — Full Analysis</h2>
          <p className="panel-subtitle">{foodData.category} • Origin: {foodData.origin}</p>
        </div>
      </div>

      <p className={`food-description ${decorative?.dropCap ? 'drop-cap' : ''}`}>
        {foodData.description}
      </p>

      {/* Risk Gauge */}
      <RiskIndicator score={foodData.overallRisk} palette={palette} />

      {/* Ingredients */}
      <span className="section-label">Ingredient Breakdown</span>
      <div className="ingredient-list stagger-children">
        {foodData.ingredients.map((ing, i) => (
          <div
            key={i}
            className={`ingredient-card risk-${ing.risk} animate-slide-in`}
            style={{ cursor: 'pointer' }}
            onClick={() => setExpandedIngredient(expandedIngredient === i ? null : i)}
          >
            <span className={`risk-badge ${ing.risk}`}>{ing.risk}</span>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span className="ingredient-name">{ing.name}</span>
                <span className="ingredient-amount">{ing.amount}</span>
              </div>
              {(expandedIngredient === i) && (
                <p className="ingredient-desc" style={{ marginTop: '0.4rem' }}>
                  {ing.description}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Nutrition Grid */}
      <div style={{ marginTop: '1.5rem' }}>
        <span className="section-label">Nutritional Profile</span>
        <div className="nutrition-grid">
          <div className="nutrition-item">
            <span className="nutrition-value">{foodData.nutrition?.calories || 0}</span>
            <span className="nutrition-label">Calories</span>
            <span className="nutrition-unit">kcal</span>
          </div>
          <div className="nutrition-item">
            <span className="nutrition-value">{foodData.nutrition?.protein || 0}</span>
            <span className="nutrition-label">Protein</span>
            <span className="nutrition-unit">g</span>
          </div>
          <div className="nutrition-item">
            <span className="nutrition-value">{foodData.nutrition?.carbs || 0}</span>
            <span className="nutrition-label">Carbs</span>
            <span className="nutrition-unit">g</span>
          </div>
          <div className="nutrition-item">
            <span className="nutrition-value">{foodData.nutrition?.fat || 0}</span>
            <span className="nutrition-label">Fat</span>
            <span className="nutrition-unit">g</span>
          </div>
          <div className="nutrition-item">
            <span className="nutrition-value">{foodData.nutrition?.fiber || 0}</span>
            <span className="nutrition-label">Fiber</span>
            <span className="nutrition-unit">g</span>
          </div>
          <div className="nutrition-item">
            <span className="nutrition-value">{foodData.nutrition?.sodium || 0}</span>
            <span className="nutrition-label">Sodium</span>
            <span className="nutrition-unit">mg</span>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div style={{ marginTop: '1.5rem' }}>
        <span className="section-label">Macronutrient Distribution</span>
        <NutritionChart nutrition={foodData.nutrition} palette={palette} />
      </div>

      {/* USDA Extended Data */}
      {foodData.source === "USDA FoodData Central" && (
        <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--glass-border)' }}>
          <span className="section-label">USDA Brand Identifiers</span>
          <div style={{ display: 'flex', gap: '2rem', marginBottom: '1.5rem' }}>
            <div>
              <span className="nutrition-label" style={{ textAlign: 'left' }}>Brand Owner</span>
              <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{foodData.brand}</span>
            </div>
            <div>
              <span className="nutrition-label" style={{ textAlign: 'left' }}>GTIN/UPC</span>
              <span style={{ fontSize: '0.9rem', fontWeight: 600, fontFamily: 'var(--font-data)' }}>{foodData.gtin}</span>
            </div>
          </div>

          {foodData.ingredientsStatement && (
            <>
              <span className="section-label">Official Ingredients Statement</span>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '1.5rem', fontStyle: 'italic' }}>
                {foodData.ingredientsStatement}
              </p>
            </>
          )}

          {foodData.inputFoods && foodData.inputFoods.length > 0 && (
            <>
              <span className="section-label">Recipe Components (Input Foods)</span>
              <ul style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem', listStylePosition: 'inside', paddingLeft: 0 }}>
                {foodData.inputFoods.map((item, i) => (
                  <li key={i} style={{ marginBottom: '0.4rem' }}>
                    <strong style={{ color: 'var(--text)' }}>{item.foodDescription}</strong> - {item.amount} {item.unitDescription || ""} ({item.weight}g)
                  </li>
                ))}
              </ul>
            </>
          )}

          {foodData.foodPortions && foodData.foodPortions.length > 0 && (
            <>
              <span className="section-label">Serving Sizes</span>
              <ul style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem', listStylePosition: 'inside', paddingLeft: 0 }}>
                {foodData.foodPortions.map((portion, i) => (
                  <li key={i} style={{ marginBottom: '0.4rem' }}>
                    {portion.amount || ""} {portion.measureUnit?.name || ""} {portion.modifier || ""}
                    <strong style={{ color: 'var(--text)', marginLeft: '8px' }}>({portion.gramWeight || "?"} g)</strong>
                  </li>
                ))}
              </ul>
            </>
          )}

          {foodData.foodAttributes && foodData.foodAttributes.length > 0 && (
            <>
              <span className="section-label">Additional Attributes</span>
              <ul style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem', listStylePosition: 'inside', paddingLeft: 0 }}>
                {foodData.foodAttributes.map((attr, i) => (
                  <li key={i} style={{ marginBottom: '0.4rem' }}>
                    <strong style={{ color: 'var(--text)' }}>{attr.foodAttributeType?.name || "Attribute"}:</strong> {attr.value}
                  </li>
                ))}
              </ul>
            </>
          )}

          <span className="section-label">Full Nutritional Disclosure (per 100g)</span>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', 
            gap: '0.8rem',
            maxHeight: '400px',
            overflowY: 'auto',
            paddingRight: '0.5rem',
            marginTop: '0.5rem',
            background: 'rgba(0,0,0,0.1)',
            padding: '1rem',
            borderRadius: '12px'
          }} className="custom-scrollbar">
            {foodData.allNutrients?.length > 0 ? (
              foodData.allNutrients.map((n, i) => (
                <div key={i} style={{ 
                  padding: '0.8rem', 
                  background: 'var(--glass-bg)', 
                  borderRadius: '10px',
                  border: '1px solid var(--glass-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  transition: 'transform 0.2s ease',
                  cursor: 'default'
                }} className="nutrient-disclosure-card">
                  <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.3rem' }}>
                    {n.nutrientName || n.nutrient?.name}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                    <span style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--accent)', fontFamily: 'var(--font-data)' }}>
                      {(() => {
                        const val = n.value !== undefined ? n.value : n.amount;
                        return typeof val === 'number' ? val.toLocaleString() : val || '0';
                      })()}
                    </span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                      {n.unitName || n.nutrient?.unitName || ''}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', gridColumn: '1/-1', textAlign: 'center', padding: '2rem' }}>
                Full nutritional breakdown not available for this entry.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
