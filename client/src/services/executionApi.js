import { apiClient } from './api';

export const executionApi = {
  async runCode({ sessionId, code, language = 'python', requestId }) {
    return apiClient('/api/execution/run', {
      method: 'POST',
      body: { sessionId, code, language, requestId },
    });
  },

  async runCustom({ sessionId, code, inputArgs, language = 'python', requestId }) {
    return apiClient('/api/execution/custom', {
      method: 'POST',
      body: { sessionId, code, inputArgs, language, requestId },
    });
  },

  async getExecution(executionId) {
    return apiClient(`/api/execution/${executionId}`);
  },
};
