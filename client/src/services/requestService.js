import { apiClient } from './apiClient.js';

export const requestService = {
  async execute(payload) {
    const { data } = await apiClient.post('/execute', payload);
    return data.data;
  },
};
