const API_BASE_URL = 'http://localhost:8080/api';

export interface GenerateFormResponse {
  formId: string;
  version: number;
  schema: any;
  uiSchema?: any;
  conversationId: string;
  status?: string;
  questions?: string[];
  error?: string;
}

export const generateForm = async (prompt: string, conversationId?: string): Promise<GenerateFormResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/form/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt, conversationId }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to generate form');
    }

    return await response.json();
  } catch (error: any) {
    console.error('API Error:', error);
    throw error;
  }
};
