import { getApiBaseUrl } from './config';

export interface CopilotChatResponse {
  replyText: string;
  spokenText: string;
  actionType: string;
  actionData: any;
  toolExecutions?: Array<{
    toolName: string;
    summary: string;
    success: boolean;
  }>;
  suggestions?: string[];
}

export const copilotMobileApi = {
  chat: async (message: string): Promise<CopilotChatResponse> => {
    const baseUrl = getApiBaseUrl();
    const url = `${baseUrl}/copilot/chat`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({ message }),
    });

    if (!res.ok) {
      throw new Error(`Lỗi kết nối máy chủ Copilot (${res.status})`);
    }

    const json = await res.json();
    return json.data || json;
  },
};
