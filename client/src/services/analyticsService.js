import { apiClient } from './apiClient.js';

export const analyticsService = {
  async getOverview() {
    const { data } = await apiClient.get('/analytics/overview');
    return data.data;
  },

  async getTrends(range = '7d') {
    const { data } = await apiClient.get('/analytics/trends', { params: { range } });
    return data.data;
  },

  async getComparison(range = '7d') {
    const { data } = await apiClient.get('/analytics/comparison', { params: { range } });
    return data.data;
  },

  async getInsights() {
    const { data } = await apiClient.get('/analytics/insights');
    return data.data;
  },
};
