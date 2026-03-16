/**
 * In-memory map to store conversation history.
 * Key: conversationId (UUID string)
 * Value: Array of message objects { role: 'user' | 'assistant', content: string | object }
 */
const conversationState = new Map();

/**
 * Retrieves the conversation history for a given ID.
 * Returns an empty array if not found to start a new history.
 * @param {string} conversationId 
 * @returns {Array} Array of message objects
 */
const getConversationHistory = (conversationId) => {
  if (!conversationId) return [];
  return conversationState.get(conversationId) || [];
};

/**
 * Updates the conversation history for a given ID.
 * @param {string} conversationId 
 * @param {Array} history - The new history array
 */
const updateConversationHistory = (conversationId, history) => {
  if (conversationId) {
    conversationState.set(conversationId, history);
  }
};

/**
 * Clears the conversation history for a given ID.
 * @param {string} conversationId 
 */
const clearConversationHistory = (conversationId) => {
  if (conversationId) {
    conversationState.delete(conversationId);
  }
};

module.exports = {
  conversationState,
  getConversationHistory,
  updateConversationHistory,
  clearConversationHistory
};
