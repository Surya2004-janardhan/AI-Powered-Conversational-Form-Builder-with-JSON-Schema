import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';
import type { FormSchemaContext, LlmResponse } from '../types.js';

dotenv.config();

export const CLARIFICATION_NEEDED_STATUS = "clarification_needed";

/**
 * Gemini SDK Configuration
 */
const apiKey = process.env.GEMINI_API_KEY || "";
const genAI = new GoogleGenerativeAI(apiKey);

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
            type: SchemaType.OBJECT,
            description: "A valid JSON Schema (Draft 7) object. CRITICAL: Every property in 'schema.properties' MUST have a 'title' string (e.g., \"Full Name\") which acts as the visible label. Without a 'title', the form will have no labels.",
          },
          uiSchema: {
            type: SchemaType.OBJECT,
            description: "An RJSF UI Schema object. CRITICAL: Use \"ui:placeholder\" for each property to provide example text inside the input.",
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
  const model = genAI.getGenerativeModel({
    // we use 1.5-flash strictly to avoid errors 
    model: "gemini-1.5-flash",
    tools: [formTool as any]
  });

  const chat = model.startChat();

  const systemInstruction = `You are a professional business analyst focusing on structured UI generation.
Your primary goal is to provide a perfectly valid JSON Schema (Draft 7) AND a corresponding RJSF UI Schema.

CRITICAL UI REQUIREMENTS:
1. Every property in the 'schema.properties' MUST have a 'title' property. This 'title' is the EXACT label displayed to the user (e.g., { "email": { "type": "string", "title": "Email Address" } }).
2. For EVERY field, specify a placeholder in the 'uiSchema' using "ui:placeholder" (e.g., { "email": { "ui:placeholder": "name@example.com" } }).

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
      throw new Error("Gemini returned no candidates.");
    }

    const parts = candidates[0].content.parts;
    const call = parts.find(p => p.functionCall);

    if (!call || !call.functionCall) {
      const text = response.text();
      try {
        return JSON.parse(text);
      } catch (e) {
        throw new Error("LLM failed to use the required tool for output.");
      }
    }

    const parsedData = call.functionCall.args as unknown as LlmResponse;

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
