import { api } from './api';

export const goalApi = {
  async getGoals() {
    const res = await api.get('/goals');
    return res.data;
  },

  async updateGoals(targets) {
    const res = await api.put('/goals', targets);
    return res.data;
  },
};

export const recommendationApi = {
  async getRecommendations(limit = 5) {
    const res = await api.get(`/recommendations?limit=${limit}`);
    return res.data;
  },
};