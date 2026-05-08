'use client';
import { useState, useEffect, useRef } from 'react';
import { fetchFoodSuggestions } from '@/lib/foodGraph';

const PLACEHOLDER_FOODS = ['Pizza', 'Sushi', 'Burger', 'Ramen', 'Salad', 'Ice Cream', 'Pasta', 'Tacos', 'Steak', 'Smoothie'];

export default function SearchBar({ onSearch, defaultSuggestions, matrixWords }) {
  const [query, setQuery] = useState('');


  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  
  // Filters
  const [dataTypes, setDataTypes] = useState(["Foundation", "SR Legacy", "Survey (FNDDS)", "Branded"]);
  const [sortBy, setSortBy] = useState("");
  const [sortOrder, setSortOrder] = useState("desc");

  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  // Rotating placeholder
  useEffect(() => {
    if (isTyping) return;
    const interval = setInterval(() => {
      setPlaceholderIndex(prev => (prev + 1) % PLACEHOLDER_FOODS.length);
    }, 2500);
    return () => clearInterval(interval);
  }, [isTyping]);

  // Debounced API Fetch
  useEffect(() => {
    if (query.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      const data = await fetchFoodSuggestions(query.trim(), {
        dataTypes,
        sortBy,
        sortOrder
      });
      setSuggestions(data.foods || []);
      setShowDropdown(true);
    }, 400);

    return () => clearTimeout(timer);
  }, [query, dataTypes, sortBy, sortOrder]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target) &&
          inputRef.current && !inputRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      setShowDropdown(false);
      onSearch(query.trim(), null, { dataTypes, sortBy, sortOrder });
    }
  };

  const handleSuggestionClick = (food) => {
    setQuery(food.description);
    setShowDropdown(false);
    onSearch(food.description, food.fdcId, { dataTypes, sortBy, sortOrder });
  };

  const handleDataTypeToggle = (type) => {
    setDataTypes(prev => 
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  // Internal MatrixBanner Component
  const MatrixBanner = ({ newWords }) => {
    const [activeWords, setActiveWords] = useState([]);
  
    useEffect(() => {
      if (newWords && newWords.length > 0) {
        const wordsToAdd = newWords.map(word => ({
          id: Math.random().toString(36).substr(2, 9),
          text: word,
          left: Math.random() * 80 + 10 + '%',
          duration: Math.random() * 2 + 2 + 's',
          fontSize: Math.random() * 4 + 10 + 'px',
          color: Math.random() > 0.8 ? '#fff' : 'var(--risk-low, #34d399)'
        }));
        
        setActiveWords(prev => [...prev, ...wordsToAdd]);
        
        // Cleanup words after animation ends (4s)
        const timer = setTimeout(() => {
          setActiveWords(prev => prev.filter(w => !wordsToAdd.find(nw => nw.id === w.id)));
        }, 4000);
        return () => clearTimeout(timer);
      }
    }, [newWords]);
  
    return (
      <div style={{
        position: 'absolute',
        top: -60,
        left: 0,
        right: 0,
        height: 200,
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: -1,
        fontFamily: 'var(--font-mono)'
      }}>
        {activeWords.map(word => (
          <span key={word.id} style={{
            position: 'absolute',
            whiteSpace: 'nowrap',
            left: word.left,
            animation: `matrixFall ${word.duration} linear forwards`,
            fontSize: word.fontSize,
            color: word.color,
            opacity: 0.8,
            textShadow: `0 0 8px ${word.color}`
          }}>
            {word.text}
          </span>
        ))}
        <style>{`
          @keyframes matrixFall {
            from { transform: translateY(-50px); }
            to { transform: translateY(250px); }
          }
        `}</style>
      </div>
    );
  };

  return (
    <div className="search-container" style={{ position: 'relative', zIndex: 50 }}>
      <MatrixBanner newWords={matrixWords} />
      <form onSubmit={handleSubmit} className="search-wrapper" id="food-search-form" style={{ marginBottom: '10px' }}>
        <span className="search-icon">🔍</span>
        <input
          ref={inputRef}
          id="food-search-input"
          type="text"
          className="search-input"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setIsTyping(e.target.value.length > 0); }}
          onFocus={() => { setIsTyping(query.length > 0); if(suggestions.length > 0) setShowDropdown(true); }}
          placeholder={`Investigate ${PLACEHOLDER_FOODS[placeholderIndex]}...`}
          autoComplete="off"
        />
        <button type="submit" className="search-btn" id="search-submit-btn">
          Investigate
        </button>
      </form>

      {/* Advanced Filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', background: 'rgba(255,255,255,0.05)', padding: '10px 15px', borderRadius: '8px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {["Foundation", "SR Legacy", "Survey (FNDDS)", "Branded"].map(type => (
            <label key={type} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <input 
                type="checkbox" 
                checked={dataTypes.includes(type)}
                onChange={() => handleDataTypeToggle(type)}
                style={{ accentColor: 'var(--accent)' }}
              />
              {type}
            </label>
          ))}
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px' }}>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{ background: 'transparent', color: 'inherit', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '4px', padding: '2px 5px' }}>
            <option value="" style={{color: 'black'}}>Relevance (Default)</option>
            <option value="lowercaseDescription.keyword" style={{color: 'black'}}>Sort by Name</option>
            <option value="fdcId" style={{color: 'black'}}>Sort by ID</option>
            <option value="publicationDate" style={{color: 'black'}}>Sort by Date</option>
          </select>
          {sortBy && (
            <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} style={{ background: 'transparent', color: 'inherit', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '4px', padding: '2px 5px' }}>
              <option value="asc" style={{color: 'black'}}>Asc</option>
              <option value="desc" style={{color: 'black'}}>Desc</option>
            </select>
          )}
        </div>
      </div>

      {/* Dropdown Suggestions */}
      {showDropdown && suggestions.length > 0 && (
        <div ref={dropdownRef} style={{
          position: 'absolute', top: '55px', left: 0, right: 0, 
          background: 'var(--glass-bg)', backdropFilter: 'blur(16px)',
          border: '1px solid var(--glass-border)', borderRadius: '8px',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)', maxHeight: '300px', overflowY: 'auto', zIndex: 100
        }} className="custom-scrollbar">
          {suggestions.map((food, index) => (
            <div 
              key={`${food.fdcId}-${index}`}
              onClick={() => handleSuggestionClick(food)}
              style={{
                padding: '12px 16px', cursor: 'pointer', borderBottom: '1px solid rgba(255,255,255,0.05)',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
            >
              <span style={{ fontWeight: 500, color: 'var(--text)' }}>
                {food.description} {food.brandName && <span style={{ color: 'var(--accent)', fontSize: '0.8rem', marginLeft: '5px' }}>- {food.brandName}</span>}
              </span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: '4px' }}>
                {food.dataType}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
