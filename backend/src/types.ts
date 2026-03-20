/**
 * Core types for the AI-Powered Conversational Form Builder
 */

export interface FormSchemaContext {
  formId: string;
  version: number;
  schema: any; // Valid JSON Schema Draft 7 object
}

export interface Message {
  role: 'user' | 'assistant';
  content?: string;
  schemaCtx?: FormSchemaContext;
}

export interface LlmResponse {
  status: 'success' | 'clarification_needed';
  formId?: string;
  version?: number;
  schema?: any;
  questions?: string[];
}

export interface ValidationResult {
  isValid: boolean;
  errors: any[];
}
