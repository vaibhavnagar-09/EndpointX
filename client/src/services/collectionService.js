import { apiClient } from './apiClient.js';

export const collectionService = {
  async list() {
    const { data } = await apiClient.get('/collections');
    return data.data.collections;
  },

  async getById(id) {
    const { data } = await apiClient.get(`/collections/${id}`);
    return data.data.collection;
  },

  async create(payload) {
    const { data } = await apiClient.post('/collections', payload);
    return data.data.collection;
  },

  async update(id, payload) {
    const { data } = await apiClient.patch(`/collections/${id}`, payload);
    return data.data.collection;
  },

  async remove(id) {
    await apiClient.delete(`/collections/${id}`);
  },

  async listRequests(collectionId) {
    const { data } = await apiClient.get('/requests', {
      params: collectionId ? { collectionId } : undefined,
    });
    return data.data.requests;
  },

  async saveRequest(payload) {
    const { data } = await apiClient.post('/requests', payload);
    return data.data.request;
  },

  async updateRequest(id, payload) {
    const { data } = await apiClient.patch(`/requests/${id}`, payload);
    return data.data.request;
  },

  async deleteRequest(id) {
    await apiClient.delete(`/requests/${id}`);
  },
};
