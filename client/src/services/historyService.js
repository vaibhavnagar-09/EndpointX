import { apiClient } from './apiClient.js';

export const historyService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/history', { params });
    return data.data;
  },

  async getById(id) {
    const { data } = await apiClient.get(`/history/${id}`);
    return data.data.item;
  },

  async remove(id) {
    await apiClient.delete(`/history/${id}`);
  },

  async clearAll() {
    const { data } = await apiClient.delete('/history');
    return data.data;
  },
};
