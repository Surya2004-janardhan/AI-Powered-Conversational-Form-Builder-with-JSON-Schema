import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Bot, HelpCircle } from 'lucide-react';

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  isClarification?: boolean;
  questions?: string[];
}

interface ChatInterfaceProps {
  messages: Message[];
  onSendMessage: (text: string) => void;
  isLoading: boolean;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ messages, onSendMessage, isLoading }) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput('');
    }
  };

  return (
    <div className="pane glass-pane" data-testid="chat-pane">
      <div className="pane-header">
        <h2 className="pane-title">AI Form Builder</h2>
      </div>

      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="empty-state">
            <Bot className="empty-icon" />
            <p>Tell me what kind of form you'd like to build!</p>
            <p style={{ fontSize: '0.8rem', marginTop: '0.5rem' }}>e.g. "Create a registration form with name and email"</p>
          </div>
        )}
        
        {messages.map((msg, idx) => (
          <div key={idx} className={`message ${msg.role}`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', opacity: 0.8 }}>
              {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
              <span style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase' }}>
                {msg.role}
              </span>
            </div>
            
            <div>{msg.content}</div>

            {msg.isClarification && msg.questions && (
              <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '0.5rem', color: '#818cf8' }}>
                  <HelpCircle size={14} />
                  <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Clarification Needed:</span>
                </div>
                <ul style={{ paddingLeft: '1.25rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  {msg.questions.map((q, i) => <li key={i}>{q}</li>)}
                </ul>
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="message assistant" style={{ opacity: 0.7 }}>
            <div style={{ display: 'flex', gap: '4px' }}>
              <div className="dot-flashing"></div>
              <span>Thinking...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-container">
        <form onSubmit={handleSubmit} className="chat-input-wrapper">
          <input
            type="text"
            className="chat-input"
            placeholder="Type your requirements..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading}
          />
          <button type="submit" className="send-button" disabled={isLoading || !input.trim()}>
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatInterface;
