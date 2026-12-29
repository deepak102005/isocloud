import { api } from './api.js';

export const stressTestService = {
  async start(functionId, payload) {
    const { data } = await api.post(`/stress-test/${functionId}`, payload);
    return data.data.job;
  },
  async getJob(jobId) {
    const { data } = await api.get(`/stress-test/jobs/${jobId}`);
    return data.data.job;
  },
  async cancel(jobId) {
    const { data } = await api.post(`/stress-test/jobs/${jobId}/cancel`);
    return data.data.job;
  },
};
