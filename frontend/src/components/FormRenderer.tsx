import React, { useState, useEffect } from 'react';
import Form from '@rjsf/core';
import { type RJSFSchema, type UiSchema } from '@rjsf/utils';
import validator from '@rjsf/validator-ajv8';
import { FileText, ChevronDown, ChevronUp, Package } from 'lucide-react';
import SchemaDiffPanel from './SchemaDiffPanel';
import ExportPanel from './ExportPanel';

interface FormRendererProps {
  schema: RJSFSchema | null;
  uiSchema?: UiSchema;
  previousSchema: RJSFSchema | null;
  isLoading: boolean;
  formData: any;
  onDataChange: (data: any) => void;
}

/** Loading skeleton shown while form is being generated */
const FormSkeleton: React.FC = () => (
  <div className="form-skeleton" data-testid="form-skeleton">
    {[1, 2, 3].map(i => (
      <div key={i} className="skeleton-field">
        <div className="skeleton-label shimmer" />
        <div className="skeleton-input shimmer" />
      </div>
    ))}
  </div>
);

/**
 * Custom FieldTemplate that handles the x-show-when conditional extension.
 */
const ConditionalFieldTemplate = (props: any) => {
  const { id, label, children, errors, help, description, hidden, required, displayLabel, schema: fieldSchema, formContext } = props;

  if (hidden) {
    return null;
  }

  const showWhen = (fieldSchema as any)['x-show-when'];
  if (showWhen) {
    const { field, equals } = showWhen;
    const currentFormData = formContext?.formData ?? {};
    if (currentFormData[field] !== equals) {
      return null;
    }
  }

  const fieldName = id.replace('root_', '');
  
  return (
    <div className="form-group" data-testid={`field-${fieldName}`}>
      {displayLabel && label && (
        <label className="control-label" htmlFor={id}>
          {label}
          {required && <span className="required-marker">*</span>}
        </label>
      )}
      {description}
      {children}
      {errors}
      {help}
    </div>
  );
};

const FormRenderer: React.FC<FormRendererProps> = ({
  schema,
  uiSchema: generatedUiSchema,
  previousSchema,
  isLoading,
  formData,
  onDataChange
}) => {
  const [schemaVersion, setSchemaVersion] = useState(0);
  const [showDiff, setShowDiff] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const hasDiff = previousSchema !== null && schema !== null;

  // Re-mount RJSF form whenever schema changes to ensure clean state
  useEffect(() => {
    if (schema) {
      setSchemaVersion(v => v + 1);
      if (previousSchema) setShowDiff(true);
    }
  }, [schema]);

  const defaultUiSchema: UiSchema = {
    "ui:submitButtonOptions": {
      "props": { "className": "btn-info" },
      "submitText": "Submit Form"
    }
  };

  // Merge default UI schema with LLM-generated UI schema
  const mergedUiSchema: UiSchema = {
    ...defaultUiSchema,
    ...generatedUiSchema
  };

  if (!schema && !isLoading) {
    return (
      <div className="pane" data-testid="form-renderer-pane">
        <div className="pane-header">
          <h2 className="pane-title">Live Preview</h2>
        </div>
        <div className="form-content">
          <div className="empty-state">
            <FileText className="empty-icon" />
            <p>Your generated form will appear here</p>
            <p className="empty-hint">Start a conversation to generate a form</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pane" data-testid="form-renderer-pane">
      <div className="pane-header">
        <h2 className="pane-title">Live Preview</h2>
        <div className="pane-header-actions">
          {hasDiff && (
            <button
              className="header-action-btn"
              onClick={() => setShowDiff(v => !v)}
              aria-expanded={showDiff}
              data-testid="diff-toggle"
            >
              {showDiff ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              Changes
            </button>
          )}
          {schema && (
            <button
              className="header-action-btn"
              onClick={() => setShowExport(v => !v)}
              aria-expanded={showExport}
              data-testid="export-toggle"
            >
              <Package size={14} />
              Export
            </button>
          )}
        </div>
      </div>

      {hasDiff && showDiff && (
        <SchemaDiffPanel previousSchema={previousSchema} currentSchema={schema} />
      )}

      {schema && showExport && (
        <ExportPanel schema={schema} />
      )}

      <div className="form-content">
        {isLoading && !schema && <FormSkeleton />}

        {schema && (
          <div className={`form-card${isLoading ? ' form-card-fading' : ''}`}>
            <Form
              key={schemaVersion}
              schema={schema}
              uiSchema={mergedUiSchema}
              validator={validator}
              formData={formData}
              onChange={(e) => onDataChange(e.formData)}
              onSubmit={(e) => console.log('Form submitted:', e.formData)}
              formContext={{ formData }}
              templates={{ FieldTemplate: ConditionalFieldTemplate }}
            />
          </div>
        )}

        {isLoading && schema && (
          <div className="form-reloading-hint">
            <span className="dot-flashing-small" />
            Updating form…
          </div>
        )}
      </div>
    </div>
  );
};

export default FormRenderer;
