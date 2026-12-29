import { api } from './api.js';

export const deploymentService = {
  async list() {
    const { data } = await api.get('/deployments');
    return data.data.deployments;
  },
  async rollback(id, versionId) {
    const { data } = await api.post(`/deployments/${id}/rollback`, versionId ? { versionId } : {});
    return data.data.deployment;
  },
  async updateStatus(id, status) {
    const { data } = await api.patch(`/deployments/${id}/status`, { status });
    return data.data.deployment;
  },
};
