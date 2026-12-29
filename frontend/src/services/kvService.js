import { api } from './api.js';

export const kvService = {
  async list(search = '') {
    const { data } = await api.get('/kv', { params: search ? { search } : {} });
    return data.data.records;
  },
  async get(key) {
    const { data } = await api.get(`/kv/${encodeURIComponent(key)}`);
    return data.data.record;
  },
  async upsert(key, payload) {
    const { data } = await api.put(`/kv/${encodeURIComponent(key)}`, payload);
    return data.data.record;
  },
  async remove(key) {
    const { data } = await api.delete(`/kv/${encodeURIComponent(key)}`);
    return data;
  },
};
