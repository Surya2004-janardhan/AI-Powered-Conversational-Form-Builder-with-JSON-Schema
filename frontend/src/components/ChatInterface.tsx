import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Bot, HelpCircle, AlertCircle, X } from 'lucide-react';

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  isClarification?: boolean;
  questions?: string[];
  isError?: boolean;
}

interface ChatInterfaceProps {
  messages: Message[];
  onSendMessage: (text: string) => void;
  isLoading: boolean;
  error?: string | null;
  onDismissError?: () => void;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({
  messages,
  onSendMessage,
  isLoading,
  error,
  onDismissError
}) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as any);
    }
  };

  return (
    <div className="pane glass-pane" data-testid="chat-pane">
      <div className="pane-header">
        <h2 className="pane-title">AI Form Builder</h2>
        {isLoading && (
          <span className="loading-badge">
            <span className="loading-dot" />
            Generating…
          </span>
        )}
      </div>

      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="empty-state">
            <Bot className="empty-icon" />
            <p>Tell me what kind of form you'd like to build!</p>
            <p className="empty-hint">e.g. "Create a registration form with name and email"</p>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`message ${msg.role}${msg.isError ? ' error' : ''}`}
            data-testid={`message-${idx}`}
          >
            <div className="message-meta">
              {msg.role === 'user' ? <User size={14} /> : msg.isError ? <AlertCircle size={14} /> : <Bot size={14} />}
              <span className="message-role">{msg.role}</span>
            </div>

            <div className="message-content">{msg.content}</div>

            {msg.isClarification && msg.questions && (
              <div className="clarification-block">
                <div className="clarification-header">
                  <HelpCircle size={14} />
                  <span>Clarification Needed:</span>
                </div>
                <ul className="clarification-list">
                  {msg.questions.map((q, i) => <li key={i}>{q}</li>)}
                </ul>
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="message assistant loading-message" data-testid="loading-indicator">
            <div className="message-meta">
              <Bot size={14} />
              <span className="message-role">assistant</span>
            </div>
            <div className="typing-indicator">
              <span className="dot-flashing" />
              <span className="typing-text">Thinking…</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Global error toast */}
      {error && (
        <div className="error-toast" role="alert" data-testid="error-toast">
          <AlertCircle size={16} />
          <span>{error}</span>
          <button className="error-dismiss" onClick={onDismissError} aria-label="Dismiss error">
            <X size={14} />
          </button>
        </div>
      )}

      <div className="chat-input-container">
        <form onSubmit={handleSubmit} className="chat-input-wrapper">
          <input
            type="text"
            id="chat-input"
            className="chat-input"
            placeholder="Describe the form you need…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            aria-label="Form description input"
          />
          <button
            type="submit"
            id="send-button"
            className="send-button"
            disabled={isLoading || !input.trim()}
            aria-label="Send message"
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatInterface;
