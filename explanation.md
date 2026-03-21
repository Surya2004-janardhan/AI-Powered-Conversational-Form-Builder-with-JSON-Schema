# AI-Powered Conversational Form Builder: Project Explanation

## Architecture Overview
The application follows a standard modern full-stack architecture, fully containerized with Docker.

### 1. Frontend (React + TypeScript)
- **Live Preview Pane**: Uses `@rjsf/core` (React JSON Schema Form) to render forms directly from JSON Schema Draft 7.
- **Chat Interface**: A stateful conversational UI for interacting with the AI.
- **State Management**: React `useState` and `useCallback` manage the conversation history, current schema, and field-level form data.
- **Custom Extensions**: Implements `x-show-when` via a custom `FieldTemplate` in RJSF, enabling conditional visibility based on other field values.
- **Schema Diffing**: Performs shallow object comparison to highlight added, removed, or modified fields between versions.

### 2. Backend (Node.js + TypeScript)`
- **API Engine**: Express.js server providing RESTful endpoints.
- **AI Service**: Integrates with Google Gemini (via `@google/generative-ai`) using **Function Calling (Tools)** to ensure structured JSON output.
- **Validation Layer**: Uses `Ajv` to strictly validate every LLM-generated schema against the JSON Schema Draft 7 meta-schema before returning it to the client.
- **Conversation State**: An in-memory `Map` stores the context of each `conversationId`, allowing for multi-turn iterative form refinement.

---

## Core Workflow
1. **User Input**: The user describes a form (e.g., "Create a signup form").
2. **Ambiguity Check**: The system checks if the prompt is too vague. If so, it returns status `clarification_needed` with specific questions.
3. **LLM Generation**: The backend sends the prompt and historical context to Gemini.
4. **Validation Loop**: 
   - The backend validates the LLM output.
   - If invalid, it retries (up to 2 times), feeding the validation error back to the LLM for self-correction.
5. **Real-time Rendering**: The frontend receives the valid schema and re-renders the form preview instantly.
6. **Iteration**: Subsequent prompts (e.g., "Add a phone field") include the previous `conversationId`, allowing the AI to evolve the existing schema.

---

## Key Files and Directories
- `backend/src/index.ts`: Main API server and generation logic.
- `backend/src/services/llm.ts`: Gemini integration and prompt engineering.
- `backend/src/utils/validator.ts`: Ajv-based schema validation.
- `frontend/src/components/FormRenderer.tsx`: Core logic for RJSF integration and conditional visibility.
- `frontend/src/components/SchemaDiffPanel.tsx`: Visual representation of schema changes.
- `docker-compose.yml`: Orchestrates the entire ecosystem.
