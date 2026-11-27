import { api } from './api';

export const experimentApi = {
  async getAvailable() {
    const res = await api.get('/experiments/available');
    return res.data;
  },

  async enroll(experimentId, consentAccepted) {
    const res = await api.post(`/experiments/${experimentId}/enroll`, { consentAccepted });
    return res.data;
  },

  async getAssignment(experimentId) {
    const res = await api.get(`/experiments/${experimentId}/assignment`);
    return res.data;
  },

  async withdraw(experimentId) {
    const res = await api.post(`/experiments/${experimentId}/withdraw`);
    return res.data;
  },

  async getAdminResults(experimentId) {
    const res = await api.get(`/admin/experiments/${experimentId}/results`);
    return res.data;
  },
};