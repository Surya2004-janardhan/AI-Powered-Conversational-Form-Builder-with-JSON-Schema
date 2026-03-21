import dotenv from 'dotenv';
dotenv.config({ override: true });
import express, { type Request, type Response } from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';

import { checkForAmbiguity, callLLM, CLARIFICATION_NEEDED_STATUS } from './services/llm.js';
import { validateDraft7Schema } from './utils/validator.js';
import { getConversationHistory, updateConversationHistory } from './utils/state.js';
import type { Message, FormSchemaContext } from './types.js';

const app = express();
const PORT = process.env.API_PORT || 8080;

app.use(cors());
app.use(express.json());

// Health Check Endpoint
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({ status: 'healthy' });
});

// Generate Form Schema Endpoint
app.post('/api/form/generate', async (req: Request, res: Response) => {
  const { prompt, conversationId } = req.body;
  const mockFailureCount = parseInt(req.query.mock_llm_failure as string) || 0;

  if (!prompt) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  // 1. Ambiguity Check (Hardcoded rule for Step 5)
  if (checkForAmbiguity(prompt)) {
    return res.status(200).json({
      status: CLARIFICATION_NEEDED_STATUS,
      conversationId: conversationId || uuidv4(),
      questions: [
        "What specific fields do you need for the meeting room booking?",
        "Do you need to capture the dates and times for the booking?"
      ]
    });
  }

  // 2. State Retrieval
  const currentConversationId = conversationId || uuidv4();
  const history = getConversationHistory(currentConversationId);
  const previousSchemaCtx: FormSchemaContext | null = history.length > 0 ?
    (history[history.length - 1].schemaCtx || null) : null;

  // 3. LLM Generation and Validation Loop
  let attempts = 0;
  const maxAttempts = 3;
  let validationError: string | null = null;
  let successfulSchema: any = null;

  while (attempts < maxAttempts) {
    try {
      attempts++;
      console.log(`📡 LLM Attempt ${attempts}/${maxAttempts} for prompt: "${prompt}"`);

      const llmResponse = await callLLM(prompt, previousSchemaCtx, validationError);

      // Handle LLM-driven clarification
      if (llmResponse.status === CLARIFICATION_NEEDED_STATUS) {
        console.log("ℹ️  LLM requested clarification.");
        return res.status(200).json({
          status: CLARIFICATION_NEEDED_STATUS,
          conversationId: currentConversationId,
          questions: llmResponse.questions || ["Could you please provide more details about the form fields?"]
        });
      }

      // Basic structure check
      if (!llmResponse.formId || typeof llmResponse.version !== 'number' || !llmResponse.schema) {
        console.warn("⚠️  LLM response missing required fields (formId, version, or schema).");
        validationError = "Missing required wrapper fields: formId, version, or schema.";
        continue;
      }

      // Draft 7 Schema validation
      console.log("🔍 Validating generated JSON Schema...");
      const validationResult = validateDraft7Schema(llmResponse.schema);
      if (!validationResult.isValid) {
        console.error("❌ Schema validation failed:", validationResult.errors);
        validationError = `Schema validation failed: ${JSON.stringify(validationResult.errors)}`;
        continue;
      }

      // Success!
      console.log("✨ LLM successfully generated a valid schema.");
      successfulSchema = llmResponse;
      break;

    } catch (error: any) {
      console.error(`❌ Attempt ${attempts} failed with error:`, error.message);
      validationError = error.message;
    }
  }

  // 4. Handle Final Result
  if (!successfulSchema) {
    console.error("💀 ALL ATTEMPTS FAILED. Last error:", validationError);
    return res.status(500).json({
      error: "Failed to generate valid schema after multiple attempts."
    });
  }

  // Ensure version increment logic if previous schema exists
  if (previousSchemaCtx) {
    successfulSchema.version = Math.max(successfulSchema.version, previousSchemaCtx.version + 1);
  } else if (!successfulSchema.version) {
    successfulSchema.version = 1;
  }

  // Update History
  history.push({
    role: 'user',
    content: prompt
  });
  history.push({
    role: 'assistant',
    schemaCtx: {
      formId: successfulSchema.formId,
      version: successfulSchema.version,
      schema: successfulSchema.schema,
      uiSchema: successfulSchema.uiSchema
    }
  });
  updateConversationHistory(currentConversationId, history);

  // Return the schema to the client
  return res.status(200).json({
    formId: successfulSchema.formId,
    version: successfulSchema.version,
    schema: successfulSchema.schema,
    uiSchema: successfulSchema.uiSchema,
    conversationId: currentConversationId
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
