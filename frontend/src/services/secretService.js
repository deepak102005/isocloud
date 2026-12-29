import { api } from './api.js';

export const secretService = {
  async list(functionId = '') {
    const { data } = await api.get('/secrets', { params: functionId ? { functionId } : {} });
    return data.data.secrets;
  },
  async create(payload) {
    const { data } = await api.post('/secrets', payload);
    return data.data.secret;
  },
  async update(id, value) {
    const { data } = await api.put(`/secrets/${id}`, { value });
    return data.data.secret;
  },
  async remove(id) {
    const { data } = await api.delete(`/secrets/${id}`);
    return data;
  },
};
