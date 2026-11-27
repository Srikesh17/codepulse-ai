import { api } from './api';

export const revisionApi = {
  async getDue() {
    const res = await api.get('/revisions/due');
    return res.data;
  },

  async getUpcoming() {
    const res = await api.get('/revisions/upcoming');
    return res.data;
  },

  async getHistory(limit = 20, offset = 0) {
    const res = await api.get(`/revisions/history?limit=${limit}&offset=${offset}`);
    return res.data;
  },

  async getSummary() {
    const res = await api.get('/revisions/summary');
    return res.data;
  },

  async startRevision(scheduleId) {
    const res = await api.post(`/revisions/${scheduleId}/start`);
    return res.data;
  },

  async finishRevision(attemptId, outcome = null) {
    const res = await api.post(`/revisions/attempts/${attemptId}/finish`, { outcome });
    return res.data;
  },
};