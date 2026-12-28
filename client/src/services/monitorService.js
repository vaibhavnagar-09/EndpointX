import { apiClient } from './apiClient.js';

export const monitorService = {
  async list() {
    const { data } = await apiClient.get('/monitors');
    return data.data.monitors;
  },

  async getById(id) {
    const { data } = await apiClient.get(`/monitors/${id}`);
    return data.data;
  },

  async create(payload) {
    const { data } = await apiClient.post('/monitors', payload);
    return data.data.monitor;
  },

  async update(id, payload) {
    const { data } = await apiClient.patch(`/monitors/${id}`, payload);
    return data.data.monitor;
  },

  async pause(id) {
    const { data } = await apiClient.post(`/monitors/${id}/pause`);
    return data.data.monitor;
  },

  async resume(id) {
    const { data } = await apiClient.post(`/monitors/${id}/resume`);
    return data.data.monitor;
  },

  async runNow(id) {
    const { data } = await apiClient.post(`/monitors/${id}/run`);
    return data.data;
  },

  async getChecks(id, params = { range: '24h', limit: 60 }) {
    const { data } = await apiClient.get(`/monitors/${id}/checks`, { params });
    return data.data;
  },

  async remove(id) {
    await apiClient.delete(`/monitors/${id}`);
  },
};
