'use client';
import { useState, useRef, useEffect } from 'react';
import { marked } from 'marked';

export default function ChatbotEmbed() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'bot', content: "Hello! Ask me any question based on the FSSAI Appendix A document." }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:8001/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage, history })
      });

      const data = await response.json();
      setMessages(prev => [...prev, { role: 'bot', content: data.answer }]);
      setHistory(prev => [...prev, 
        { role: 'user', content: userMessage },
        { role: 'assistant', content: data.answer }
      ]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'bot', content: 'Error: Could not connect to the FSSAI RAG backend. Make sure it is running on port 8001.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="chatbot-embed" style={{
      position: 'fixed',
      bottom: '24px',
      right: '24px',
      zIndex: 1000,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-end'
    }}>
      {/* Chat Window */}
      {isOpen && (
        <div className="panel animate-fade-in-up" style={{
          width: '380px',
          height: '520px',
          marginBottom: '16px',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          boxShadow: '0 12px 48px rgba(0,0,0,0.5)',
          border: '1px solid var(--glass-border)'
        }}>
          {/* Header */}
          <div style={{
            padding: '1.2rem',
            background: 'var(--accent)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            gap: '0.8rem',
            borderBottom: '1px solid rgba(255,255,255,0.1)'
          }}>
            <div style={{
              width: '32px',
              height: '32px',
              background: 'rgba(255,255,255,0.2)',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: '900',
              fontSize: '1rem'
            }}>F</div>
            <div style={{ flex: 1 }}>
              <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 800 }}>FSSAI Assistant</h3>
              <p style={{ margin: 0, fontSize: '0.65rem', opacity: 0.8, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Regulatory Intelligence</p>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '1.2rem' }}
            >✕</button>
          </div>

          {/* Messages */}
          <div 
            ref={scrollRef}
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
              background: 'rgba(0,0,0,0.1)'
            }}
          >
            {messages.map((msg, i) => (
              <div 
                key={i} 
                style={{
                  alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%',
                  padding: '0.8rem 1rem',
                  borderRadius: '16px',
                  fontSize: '0.85rem',
                  lineHeight: '1.5',
                  background: msg.role === 'user' ? 'var(--accent)' : 'var(--glass-bg)',
                  color: '#fff',
                  border: msg.role === 'user' ? 'none' : '1px solid var(--glass-border)',
                  borderBottomRightRadius: msg.role === 'user' ? '4px' : '16px',
                  borderBottomLeftRadius: msg.role === 'bot' ? '4px' : '16px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                }}
                dangerouslySetInnerHTML={{ __html: msg.role === 'bot' ? marked.parse(msg.content) : msg.content }}
              />
            ))}
            {isLoading && (
              <div style={{
                alignSelf: 'flex-start',
                padding: '0.8rem 1rem',
                borderRadius: '16px',
                borderBottomLeftRadius: '4px',
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                display: 'flex',
                gap: '4px'
              }}>
                <div className="loading-dot" style={{ width: '6px', height: '6px', background: 'var(--accent)', borderRadius: '50%', animation: 'pulse 1s infinite' }} />
                <div className="loading-dot" style={{ width: '6px', height: '6px', background: 'var(--accent)', borderRadius: '50%', animation: 'pulse 1s infinite 0.2s' }} />
                <div className="loading-dot" style={{ width: '6px', height: '6px', background: 'var(--accent)', borderRadius: '50%', animation: 'pulse 1s infinite 0.4s' }} />
              </div>
            )}
          </div>

          {/* Input */}
          <div style={{
            padding: '1rem',
            background: 'var(--glass-bg)',
            borderTop: '1px solid var(--glass-border)',
            display: 'flex',
            gap: '0.6rem'
          }}>
            <input 
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Ask about FSSAI classifications..."
              style={{
                flex: 1,
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid var(--glass-border)',
                borderRadius: '12px',
                padding: '0.6rem 1rem',
                color: '#fff',
                fontSize: '0.85rem',
                outline: 'none'
              }}
            />
            <button 
              onClick={sendMessage}
              style={{
                background: 'var(--accent)',
                color: '#fff',
                border: 'none',
                borderRadius: '12px',
                width: '40px',
                height: '40px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'var(--transition)'
              }}
              onMouseEnter={(e) => e.target.style.filter = 'brightness(1.1)'}
              onMouseLeave={(e) => e.target.style.filter = 'none'}
            >
              ➔
            </button>
          </div>
        </div>
      )}

      {/* Toggle Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        style={{
          width: '64px',
          height: '64px',
          borderRadius: '20px',
          background: 'var(--accent)',
          border: 'none',
          color: '#fff',
          fontSize: '1.8rem',
          cursor: 'pointer',
          boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'var(--transition)',
          position: 'relative',
          overflow: 'hidden'
        }}
        onMouseEnter={(e) => e.target.style.transform = 'scale(1.05) translateY(-2px)'}
        onMouseLeave={(e) => e.target.style.transform = 'none'}
      >
        <span style={{ position: 'relative', zIndex: 2 }}>{isOpen ? '✕' : '💬'}</span>
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, transparent 100%)',
          zIndex: 1
        }} />
      </button>

    </div>
  );
}
