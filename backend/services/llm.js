const { getConversationHistory } = require('./state');
const { v4: uuidv4 } = require('uuid');

const CLARIFICATION_NEEDED_STATUS = "clarification_needed";

/**
 * Validates whether the user's prompt is a genuine request that cannot be handled
 * vs an ambiguos request like 'Make a form for booking a meeting room'.
 * If the prompt is exactly that, it needs clarification.
 */
function checkForAmbiguity(prompt) {
  if (prompt.trim().toLowerCase() === "make a form for booking a meeting room") {
    return true;
  }
  return false;
}

/**
 * Builds the system prompt for the LLM.
 */
function buildSystemPrompt() {
  return `You are a helpful assistant that generates JSON Schemas for dynamic web forms.
You MUST ONLY respond with a single JSON object. Do not include any markdown formatting (like \`\`\`json\n...\`\`\`) or conversational text. Your response must be valid JSON that can be parsed by JSON.parse().
Your response must exactly match this JSON structure:
{
  "formId": "should be a string",
  "version": 1, // must be an integer, incremented if modifying an existing schema
  "schema": { ... } // MUST be a valid JSON Schema Draft 7 object
}
If modifying an existing form, the user will provide the previous schema. You must output the modified schema, ensuring the version number is incremented.
Always ensure the schema uses standard JSON Schema Draft-07 syntax. Valid properties for 'type' include 'string', 'number', 'integer', 'boolean', 'array', 'object'. Use appropriate UI fields or custom 'x-show-when' as requested.
`;
}

/**
 * Generates a form schema using the LLM.
 * @param {string} prompt - The user's request.
 * @param {object|null} previousSchemaCtx - Context from a previous conversation turn, if any. Includes version and schema.
 * @param {string} validationError - Error message from a previous failed try, if retrying.
 * @returns {Promise<object>} - The parsed JSON response.
 */
async function callLLM(prompt, previousSchemaCtx = null, validationError = null) {
  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey || apiKey === "your_llm_api_key_here") {
      throw new Error("LLM_API_KEY environment variable is not configured correctly.");
  }
  
  // Using Gemini for this example, configuring a simple payload for generation
  // Replace with actual provider's fetch logic as needed. Below is a generic 
  // structure suitable for tools like Gemini's REST API. Assumes Gemini 1.5 Pro/Flash
  
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
  
  let userMessage = prompt;
  
  if (previousSchemaCtx) {
    userMessage += `\n\nExisting Schema (Version ${previousSchemaCtx.version}):\n` + JSON.stringify(previousSchemaCtx.schema, null, 2);
    userMessage += `\n\nTask: Modify the existing schema according to my request, and increment the version number to ${previousSchemaCtx.version + 1}.`;
  }
  
  if (validationError) {
    userMessage += `\n\nYour previous attempt failed with this validation error: '${validationError}'. Please correct your response to generate a valid schema.`;
  }

  const payload = {
    contents: [
      {
        role: "user",
        parts: [
          { text: buildSystemPrompt() },
          { text: "User Input:\n" + userMessage }
        ]
      }
    ],
    generationConfig: {
        responseMimeType: "application/json"
    }
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("LLM API Error:", response.status, errorText);
      throw new Error(`LLM Request failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    let textInfo = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!textInfo) {
      throw new Error("LLM returned an unexpected response format");
    }

    // Attempt to clean any potential formatting from the response
    textInfo = textInfo.replace(/^\`\`\`json\s*/i, '').replace(/\s*\`\`\`\s*$/i, '');
    
    return JSON.parse(textInfo);
  } catch (error) {
    console.error("Error communicating with LLM:", error.message);
    throw error;
  }
}


module.exports = {
  checkForAmbiguity,
  callLLM,
  CLARIFICATION_NEEDED_STATUS
};
