import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import type { ValidationResult } from '../types.js';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

// Initialize Ajv with draft-07 support
const ajv = new (Ajv as any).default({ 
  allErrors: true, 
  strict: false,
});
(addFormats as any).default(ajv);

// Only add the Draft 7 meta-schema if it's not already present
const DRAFT_7_ID = 'http://json-schema.org/draft-07/schema';
if (!ajv.getSchema(DRAFT_7_ID)) {
    const metaSchema = require('ajv/lib/refs/json-schema-draft-07.json');
    ajv.addMetaSchema(metaSchema);
}

/**
 * Validates a schema object against the JSON Schema Draft 7 meta-schema
 * @param schema - The schema to validate
 * @returns Result with { isValid: boolean, errors: Array }
 */
export const validateDraft7Schema = (schema: any): ValidationResult => {
  const isValid = ajv.validateSchema(schema);
  return {
    isValid: !!isValid,
    errors: ajv.errors || []
  };
};
