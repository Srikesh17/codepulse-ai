import { api } from './api';

export const analyticsApi = {
  async getOverview(range = '30d') {
    const res = await api.get(`/analytics/overview?range=${range}`);
    return res.data;
  },

  async getTopics(range = '30d') {
    const res = await api.get(`/analytics/topics?range=${range}`);
    return res.data;
  },

  async getTrends(days = 30) {
    const res = await api.get(`/analytics/trends?days=${days}`);
    return res.data;
  },

  async getWeeklyReport() {
    const res = await api.get('/analytics/weekly-report');
    return res.data;
  },

  async exportData(format = 'csv', range = '30d') {
    const res = await api.get(`/analytics/export?format=${format}&range=${range}`, {
      responseType: 'blob',
    });
    return res.data;
  },
};