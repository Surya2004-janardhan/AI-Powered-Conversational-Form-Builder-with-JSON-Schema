import React, { useState, useEffect } from 'react';
import ChatInterface, { Message } from './components/ChatInterface';
import FormRenderer from './components/FormRenderer';
import { generateForm } from './services/api';
import './App.css';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentSchema, setCurrentSchema] = useState<any>(null);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<any>({});

  // Synchronize state with "window" for the custom template (temporary simple solution)
  useEffect(() => {
    (window as any).currentFormData = formData;
  }, [formData]);

  const handleSendMessage = async (text: string) => {
    // Add user message
    const userMsg: Message = { role: 'user', content: text };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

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
        setCurrentSchema(response.schema);
        const assistantMsg: Message = {
          role: 'assistant',
          content: response.version > 1 
            ? `I've updated the form for you (Version ${response.version}).` 
            : "I've generated a new form for you! Check it out in the preview pane."
        };
        setMessages(prev => [...prev, assistantMsg]);
      }
    } catch (error: any) {
      const errorMsg: Message = {
        role: 'assistant',
        content: `Error: ${error.message}`
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-container">
      <ChatInterface 
        messages={messages} 
        onSendMessage={handleSendMessage} 
        isLoading={isLoading} 
      />
      <FormRenderer 
        schema={currentSchema} 
        onDataChange={setFormData}
      />
    </div>
  );
};

export default App;
