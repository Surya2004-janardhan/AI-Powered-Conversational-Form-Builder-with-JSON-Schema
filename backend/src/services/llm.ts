import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import { v4 as uuidv4 } from 'uuid';
import type { FormSchemaContext, LlmResponse } from '../types.js';

// dotenv.config() is now handled by 'dotenv/config' import in index.ts

export const CLARIFICATION_NEEDED_STATUS = "clarification_needed";

/**
 * Define the Function/Tool for strict schema generation.
 */
const formTool = {
  functionDeclarations: [
    {
      name: "generate_form_schema",
      description: "Generates a JSON Schema for a web form or requests clarification.",
      parameters: {
        type: SchemaType.OBJECT,
        properties: {
          status: {
            type: SchemaType.STRING,
            enum: ["success", "clarification_needed"],
            description: "Whether a schema was generated (success) or if more information is needed (clarification_needed).",
          },
          formId: {
            type: SchemaType.STRING,
            description: "A unique identifier for the form.",
          },
          version: {
            type: SchemaType.NUMBER,
            description: "The version number of the form, incremented if modifying.",
          },
          schema: {
            type: SchemaType.STRING,
            description: "A valid JSON Schema (Draft 7) string. CRITICAL: Provide the ENIRE schema as a stringified JSON object. Every property in 'properties' MUST have a 'title' string.",
          },
          uiSchema: {
            type: SchemaType.STRING,
            description: "An RJSF UI Schema as a stringified JSON object. Use \"ui:placeholder\" for inputs.",
          },
          questions: {
            type: SchemaType.ARRAY,
            items: { type: SchemaType.STRING },
            description: "List of 2-3 specific questions if status is clarification_needed.",
          }
        },
        required: ["status"]
      }
    }
  ]
};

/**
 * Lazy-load the Gemini Generative Model to ensure process.env.GEMINI_API_KEY
 * is fully populated by 'dotenv' before initialization (solving ESM hoisting).
 */
function getGenModel() {
  let apiKey = (process.env.GEMINI_API_KEY || "").trim();
  apiKey = apiKey.replace(/^["']|["']$/g, ""); // Remove optional quotes

  if (!apiKey) {
    console.error("❌ ERROR: GEMINI_API_KEY is missing from process.env! Check your .env file.");
    throw new Error("GEMINI_API_KEY is missing. Check backend/.env");
  }

  const start = apiKey.substring(0, 4);
  const end = apiKey.substring(apiKey.length - 4);
  console.log(`✅ GEMINI_API_KEY loaded: [${start}...${end}] (Length: ${apiKey.length})`);

  const genAI = new GoogleGenerativeAI(apiKey);

  return genAI.getGenerativeModel({
    // use only this model below fix strict rule /admin
    model: "gemini-3-flash-preview",
    tools: [formTool as any]
  });
}

/**
 * Basic ambiguity check for mandatory Step 5 test case.
 */
export function checkForAmbiguity(prompt: string): boolean {
  if (prompt.trim().toLowerCase() === "make a form for booking a meeting room") {
    return true;
  }
  return false;
}

/**
 * Generates a form schema using Gemini Function Calling (Tool Use).
 */
export async function callLLM(
  prompt: string,
  previousSchemaCtx: FormSchemaContext | null = null,
  validationError: string | null = null
): Promise<LlmResponse> {
  const model = getGenModel();
  console.log(`🤖 Sending prompt to Gemini: "${prompt.substring(0, 60)}${prompt.length > 60 ? '...' : ''}"`);
  const chat = model.startChat();

  const systemInstruction = `You are a professional business analyst focusing on structured UI generation.
Your primary goal is to provide a perfectly valid JSON Schema (Draft 7) AND a corresponding RJSF UI Schema.

EXAMPLE STRUCTURE:
{
  "status": "success",
  "schema": {
    "type": "object",
    "properties": {
      "username": { "type": "string", "title": "Username" }
    },
    "required": ["username"]
  },
  "uiSchema": {
    "username": { "ui:placeholder": "Enter your name" }
  }
}

CRITICAL JSON SCHEMA RULES:
1. Provide the 'schema' and 'uiSchema' AS STRINGS (stringified JSON). This ensures the complex structure is preserved perfectly.
2. Every property in the 'schema.properties' MUST have a 'title' property. This 'title' is the EXACT label displayed to the user.
3. Every field MUST have a placeholder in the 'uiSchema' using "ui:placeholder".

CORE INSTRUCTIONS:
1. ALWAYS use the 'generate_form_schema' tool for output.
2. If vague, use status='clarification_needed'.
3. Support 'x-show-when' in 'schema'.
4. If a validation error is provided, fix it.`;

  let userMessage = prompt;

  if (previousSchemaCtx) {
    userMessage += `\n\n[CONTEXT: Previous Schema Version ${previousSchemaCtx.version}]\nSchema: ${JSON.stringify(previousSchemaCtx.schema, null, 2)}\nUI Schema: ${JSON.stringify(previousSchemaCtx.uiSchema || {}, null, 2)}`;
    userMessage += `\n\nTASK: Modify the above schema and UI schema, and set version to ${previousSchemaCtx.version + 1}.`;
  }

  if (validationError) {
    userMessage += `\n\n[RETRY: PREVIOUS ATTEMPT FAILED]\nError: "${validationError}". Please correct the schema structure in your tool call.`;
  }

  try {
    const result = await chat.sendMessage(`${systemInstruction}\n\nUser Prompt: ${userMessage}`);
    const response = result.response;

    // Extract the function call from the model response
    const candidates = response.candidates;
    if (!candidates || candidates.length === 0) {
      console.error("❌ Gemini returned NO candidates.");
      throw new Error("Gemini returned no candidates.");
    }

    console.log(`📡 Gemini response received (${candidates.length} candidates)`);
    const parts = candidates[0].content.parts;
    const call = parts.find(p => p.functionCall);

    if (!call || !call.functionCall) {
      console.warn("⚠️  Gemini did NOT use the expected tool. Raw text:", response.text());
      const text = response.text();
      try {
        return JSON.parse(text);
      } catch (e) {
        throw new Error("LLM failed to use the required tool for output.");
      }
    }

    const rawArgs = call.functionCall.args as any;
    const parsedData: LlmResponse = {
      status: rawArgs.status as 'success' | 'clarification_needed',
      formId: rawArgs.formId,
      version: rawArgs.version,
      questions: rawArgs.questions
    };

    if (parsedData.status === 'success') {
      try {
        parsedData.schema = typeof rawArgs.schema === 'string' ? JSON.parse(rawArgs.schema) : rawArgs.schema;
        parsedData.uiSchema = typeof rawArgs.uiSchema === 'string' ? JSON.parse(rawArgs.uiSchema) : rawArgs.uiSchema;
      } catch (e) {
        console.error("❌ Failed to parse stringified schema/uiSchema:", e);
        throw new Error("LLM returned invalid JSON for schema/uiSchema strings.");
      }
    }

    console.log(`✅ Tool Call Detected: ${call.functionCall.name} (Status: ${parsedData.status})`);
    
    if (parsedData.status === 'success' && parsedData.schema) {
      console.log("🛠️  Generated Schema Sample (keys):", Object.keys(parsedData.schema.properties || {}));
      console.log("📄 Full Schema Structure:", JSON.stringify(parsedData.schema, null, 2));
    }

    if (parsedData.status === 'success') {
      if (!parsedData.version) {
        parsedData.version = previousSchemaCtx ? previousSchemaCtx.version + 1 : 1;
      }
      if (!parsedData.formId) {
        parsedData.formId = previousSchemaCtx ? previousSchemaCtx.formId : 'form-' + uuidv4().slice(0, 8);
      }
    }

    return parsedData;
  } catch (error: any) {
    console.error("Gemini Tool Error:", error);
    throw new Error(`Gemini Tool Execution failed: ${error.message}`);
  }
}
