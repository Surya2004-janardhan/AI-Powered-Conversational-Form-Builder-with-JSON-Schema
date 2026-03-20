import type { Message } from '../types.js';

/**
 * In-memory map to store conversation history.
 * Key: conversationId (UUID string)
 * Value: Array of message objects { role: 'user' | 'assistant', content: string | schemaCtx }
 */
const conversationState = new Map<string, Message[]>();

/**
 * Retrieves the conversation history for a given ID.
 * Returns an empty array if not found to start a new history.
 * @param conversationId 
 * @returns Array of message objects
 */
export const getConversationHistory = (conversationId: string): Message[] => {
  if (!conversationId) return [];
  return conversationState.get(conversationId) || [];
};

/**
 * Updates the conversation history for a given ID.
 * @param conversationId 
 * @param history - The new history array
 */
export const updateConversationHistory = (conversationId: string, history: Message[]): void => {
  if (conversationId) {
    conversationState.set(conversationId, history);
  }
};

/**
 * Clears the conversation history for a given ID.
 * @param conversationId 
 */
export const clearConversationHistory = (conversationId: string): void => {
  if (conversationId) {
    conversationState.delete(conversationId);
  }
};

export { conversationState };
