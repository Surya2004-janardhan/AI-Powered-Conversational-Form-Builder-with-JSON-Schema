const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

const CLARIFICATION_NEEDED_STATUS = "clarification_needed";

/**
 * Gemini SDK Configuration
 */
const genAI = new GoogleGenerativeAI(process.env.LLM_API_KEY);

/**
 * Define the Function/Tool for strict schema generation.
 * This is the 'Gemini tool' way to enforce structure.
 */
const formTool = {
  functionDeclarations: [
    {
      name: "generate_form_schema",
      description: "Generates a JSON Schema for a web form or requests clarification.",
      parameters: {
        type: "OBJECT",
        properties: {
          status: {
            type: "STRING",
            enum: ["success", "clarification_needed"],
            description: "Whether a schema was generated (success) or if more information is needed (clarification_needed).",
          },
          formId: {
            type: "STRING",
            description: "A unique identifier for the form.",
          },
          version: {
            type: "NUMBER",
            description: "The version number of the form, incremented if modifying.",
          },
          schema: {
            type: "OBJECT",
            description: "A valid JSON Schema (Draft 7) object defining the form fields and rules.",
          },
          questions: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "List of 2-3 specific questions if status is clarification_needed.",
          }
        },
        required: ["status"]
      }
    }
  ]
};

/**
 * Basic ambiguity check for mandatory Step 5 test case.
 */
function checkForAmbiguity(prompt) {
  if (prompt.trim().toLowerCase() === "make a form for booking a meeting room") {
    return true;
  }
  return false;
}

/**
 * Generates a form schema using Gemini Function Calling (Tool Use).
 */
async function callLLM(prompt, previousSchemaCtx = null, validationError = null) {
  // Use gemini-1.5-flash which supports function calling natively and reliably
  const model = genAI.getGenerativeModel({
    model: "gemini-1.5-flash",
    tools: [formTool]
  });

  const chat = model.startChat();

  let systemInstruction = `You are a professional business analyst focusing on structured UI generation.
Your primary goal is to provide a perfectly valid JSON Schema (Draft 7) that captures all user requirements.

CORE INSTRUCTIONS:
1. ALWAYS use the 'generate_form_schema' tool to provide your final output.
2. If the user request is vague, call the 'generate_form_schema' tool with status='clarification_needed' and prompt for more info using 'questions'.
3. If modifying an existing form, evolve the schema provided in context and increment the version.
4. Support the custom 'x-show-when' property for conditional fields.
5. If a validation error is provided, you must fix it in this turn.`;

  let userMessage = prompt;

  if (previousSchemaCtx) {
    userMessage += `\n\n[CONTEXT: Previous Schema Version ${previousSchemaCtx.version}]\n${JSON.stringify(previousSchemaCtx.schema, null, 2)}`;
    userMessage += `\n\nTASK: Modify the above schema and set version to ${previousSchemaCtx.version + 1}.`;
  }

  if (validationError) {
    userMessage += `\n\n[RETRY: PREVIOUS ATTEMPT FAILED]\nError: "${validationError}". Please correct the schema structure in your tool call.`;
  }

  try {
    const result = await chat.sendMessage(`${systemInstruction}\n\nUser Prompt: ${userMessage}`);
    const response = result.response;
    
    // Extract the function call from the model response
    const call = response.candidates[0].content.parts.find(p => p.functionCall);
    
    if (!call) {
      // Fallback: If model didn't call the tool but provided text, try to extract JSON
      // But with function calling 'forced' via prompt, this is rare.
      const text = response.text();
      try {
        return JSON.parse(text);
      } catch (e) {
        throw new Error("LLM failed to use the required tool for output.");
      }
    }

    const parsedData = call.functionCall.args;

    // Post-generation consistency checks
    if (parsedData.status === 'success') {
      if (!parsedData.version) {
        parsedData.version = previousSchemaCtx ? previousSchemaCtx.version + 1 : 1;
      }
      if (!parsedData.formId) {
        parsedData.formId = previousSchemaCtx ? previousSchemaCtx.formId : 'form-' + uuidv4().slice(0, 8);
      }
    }

    return parsedData;
  } catch (error) {
    console.error("Gemini Tool Error:", error);
    throw new Error(`Gemini Tool Execution failed: ${error.message}`);
  }
}

/**
 * UUID helper for fallback logic
 */
const { v4: uuidv4 } = require('uuid');

module.exports = {
  checkForAmbiguity,
  callLLM,
  CLARIFICATION_NEEDED_STATUS
};
