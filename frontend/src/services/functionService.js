import { api } from './api.js';

export const functionService = {
  async list(params = {}) {
    const { data } = await api.get('/functions', { params });
    return data.data.functions;
  },
  async get(id) {
    const { data } = await api.get(`/functions/${id}`);
    return data.data.function;
  },
  async create(payload) {
    const { data } = await api.post('/functions', payload);
    return data.data.function;
  },
  async update(id, payload) {
    const { data } = await api.put(`/functions/${id}`, payload);
    return data.data.function;
  },
  async remove(id) {
    const { data } = await api.delete(`/functions/${id}`);
    return data;
  },
  async test(id, payload) {
    const { data } = await api.post(`/functions/${id}/test`, payload);
    return data.data;
  },
  async deploy(id, payload = {}) {
    const { data } = await api.post(`/functions/${id}/deploy`, payload);
    return data.data;
  },
  async versions(id) {
    const { data } = await api.get(`/functions/${id}/versions`);
    return data.data.versions;
  },
};
