import { apiClient } from './api';

export const tutorApi = {
  async requestHint({ sessionId, message = '', code = '', hintLevel = 1, mode = 'socratic', requestId }) {
    const id = requestId || `req-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    return apiClient('/api/tutor/hint', {
      method: 'POST',
      body: {
        sessionId,
        message,
        code,
        hintLevel,
        mode,
        requestId: id,
      },
    });
  },

  async getHistory(sessionId) {
    return apiClient(`/api/tutor/sessions/${encodeURIComponent(sessionId)}/history`);
  },
};
