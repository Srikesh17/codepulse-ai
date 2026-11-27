import { apiClient } from './api';

export const submissionApi = {
  async submit({ sessionId, code, language = 'python', requestId }) {
    return apiClient('/api/submissions', {
      method: 'POST',
      body: { sessionId, code, language, requestId },
    });
  },

  async getSubmission(submissionId) {
    return apiClient(`/api/submissions/${submissionId}`);
  },

  async getSessionSubmissions(sessionId, limit = 20, offset = 0) {
    return apiClient(`/api/submissions/session/${sessionId}?limit=${limit}&offset=${offset}`);
  },
};
