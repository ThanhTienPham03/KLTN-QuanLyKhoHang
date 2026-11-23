import { request } from './client';

export interface CopilotMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface CopilotToolExecution {
  toolName: string;
  arguments: Record<string, any>;
  summary: string;
  success: boolean;
}

export interface CopilotChatResponse {
  replyText: string;
  spokenText: string;
  actionType: string;
  actionData: any;
  toolExecutions?: CopilotToolExecution[];
  suggestions?: string[];
}

export const copilotApi = {
  chat: async (message: string, history: CopilotMessage[] = []): Promise<CopilotChatResponse> => {
    return request<CopilotChatResponse>('/copilot/chat', {
      method: 'POST',
      body: JSON.stringify({ message, history }),
    });
  },

  getSuggestions: async (): Promise<string[]> => {
    return request<string[]>('/copilot/suggestions');
  },

  getStatus: async (): Promise<any> => {
    return request<any>('/copilot/status');
  },
};
