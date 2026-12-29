import { api } from './api.js';

export const telemetryService = {
  async getDashboardSummary(range = '24h') {
    const { data } = await api.get('/dashboard/summary', { params: { range } });
    return data.data;
  },
  async getTelemetry(params = {}) {
    const { data } = await api.get('/telemetry', { params });
    return data.data;
  },
  async getLogs(params = {}) {
    const { data } = await api.get('/logs', { params });
    return data.data;
  },
};
