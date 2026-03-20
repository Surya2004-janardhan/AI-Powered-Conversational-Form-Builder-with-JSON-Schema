import React, { useState, useCallback } from 'react';
import ChatInterface, { type Message } from './components/ChatInterface';
import FormRenderer from './components/FormRenderer';
import { generateForm } from './services/api';
import './App.css';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentSchema, setCurrentSchema] = useState<any>(null);
  const [currentUiSchema, setCurrentUiSchema] = useState<any>(null);
  const [previousSchema, setPreviousSchema] = useState<any>(null);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<any>({});
  const [error, setError] = useState<string | null>(null);

  const handleSendMessage = useCallback(async (text: string) => {
    // Add user message immediately
    const userMsg: Message = { role: 'user', content: text };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);
    setError(null);

    try {
      const response = await generateForm(text, conversationId);

      if (!conversationId) {
        setConversationId(response.conversationId);
      }

      if (response.status === 'clarification_needed') {
        const assistantMsg: Message = {
          role: 'assistant',
          content: "I need a bit more information to build the perfect form for you.",
          isClarification: true,
          questions: response.questions
        };
        setMessages(prev => [...prev, assistantMsg]);
      } else if (response.schema) {
        // Track previous state for diffing
        setPreviousSchema(currentSchema);

        // Update state
        setCurrentSchema(response.schema);
        setCurrentUiSchema(response.uiSchema || {});

        // Reset form data for new schema
        setFormData({});

        const assistantMsg: Message = {
          role: 'assistant',
          content: response.version > 1
            ? `✅ Form updated to Version ${response.version}. Check the live preview!`
            : "✅ Form generated! Check the live preview on the right."
        };
        setMessages(prev => [...prev, assistantMsg]);
      }
    } catch (err: any) {
      const errMessage = err.message || 'An unexpected error occurred.';
      setError(errMessage);
      const errorMsg: Message = {
        role: 'assistant',
        content: `❌ ${errMessage}`,
        isError: true
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  }, [conversationId, currentSchema, currentUiSchema]);

  return (
    <div className="app-container">
      <ChatInterface
        messages={messages}
        onSendMessage={handleSendMessage}
        isLoading={isLoading}
        error={error}
        onDismissError={() => setError(null)}
      />
      <FormRenderer
        schema={currentSchema}
        uiSchema={currentUiSchema}
        previousSchema={previousSchema}
        isLoading={isLoading}
        formData={formData}
        onDataChange={setFormData}
      />
    </div>
  );
};

export default App;
