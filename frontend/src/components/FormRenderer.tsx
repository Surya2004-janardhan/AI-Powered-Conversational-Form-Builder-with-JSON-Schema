import React from 'react';
import Form from '@rjsf/core';
import { RJSFSchema, UiSchema, RegistryFieldsType, FieldProps } from '@rjsf/utils';
import validator from '@rjsf/validator-ajv8';
import { FileText } from 'lucide-react';

interface FormRendererProps {
  schema: RJSFSchema | null;
}

const FormRenderer: React.FC<FormRendererProps> = ({ schema }) => {
  if (!schema) {
    return (
      <div className="pane" data-testid="form-renderer-pane">
        <div className="pane-header">
          <h2 className="pane-title">Live Preview</h2>
        </div>
        <div className="form-content">
          <div className="empty-state">
            <FileText className="empty-icon" />
            <p>Your generated form will appear here</p>
          </div>
        </div>
      </div>
    );
  }

  // Custom Field Template to handle x-show-when
  const CustomFieldTemplate = (props: FieldProps) => {
    const { id, children, schema: fieldSchema, formData, registry } = props;
    
    // Check for x-show-when
    const showWhen = (fieldSchema as any)['x-show-when'];
    
    if (showWhen) {
      const { field, equals } = showWhen;
      // We need to look up the value of 'field' in the global formData
      // RJSF provides 'rootSchema' and we can try to find the value in the form context or state
      // For simplicity in this implementation, we'll assume the field is in the same level or root
      const fieldValue = props.formContext?.formData?.[field];
      
      if (fieldValue !== equals) {
        return null; // Don't render if condition not met
      }
    }

    return (
      <div className="form-group" data-testid={`field-container-${id.replace('root_', '')}`}>
        {children}
      </div>
    );
  };

  const uiSchema: UiSchema = {
    "ui:submitButtonOptions": {
      "props": {
        "className": "btn-info"
      },
      "submitText": "Submit Form"
    }
  };

  return (
    <div className="pane" data-testid="form-renderer-pane">
      <div className="pane-header">
        <h2 className="pane-title">Live Preview</h2>
      </div>
      <div className="form-content">
        <div className="form-card">
          <Form
            schema={schema}
            uiSchema={uiSchema}
            validator={validator}
            onChange={(e) => {}}
            onSubmit={(e) => console.log('submitted', e.formData)}
            formContext={{ formData: (window as any).currentFormData }} // Hacky way to pass formData to template
            templates={{ FieldTemplate: CustomFieldTemplate }}
          />
        </div>
      </div>
    </div>
  );
};

export default FormRenderer;
