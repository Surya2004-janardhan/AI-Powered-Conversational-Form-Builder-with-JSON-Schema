const Ajv = require('ajv');
const addFormats = require('ajv-formats');

// Initialize Ajv with draft-07 support
const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

const metaSchema = require('ajv/lib/refs/json-schema-draft-07.json');
ajv.addMetaSchema(metaSchema);

/**
 * Validates a schema object against the JSON Schema Draft 7 meta-schema
 * @param {Object} schema - The schema to validate
 * @returns {Object} - Result with { isValid: boolean, errors: Array }
 */
const validateDraft7Schema = (schema) => {
  const isValid = ajv.validateSchema(schema);
  return {
    isValid,
    errors: ajv.errors || []
  };
};

module.exports = {
  validateDraft7Schema
};
