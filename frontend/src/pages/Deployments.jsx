import { useEffect, useState, useCallback } from 'react';
import { Rocket, RotateCcw, Power, Copy } from 'lucide-react';
import toast from 'react-hot-toast';
import { deploymentService } from '../services/deploymentService.js';
import { getErrorMessage } from '../services/api.js';
import { GATEWAY_URL } from '../constants/design.js';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { Loader } from '../components/common/Loader.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { formatDateTime } from '../utils/format.js';

export function Deployments() {
  const [deployments, setDeployments] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await deploymentService.list();
      setDeployments(data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load deployments'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggle = async (dep) => {
    const nextStatus = dep.status === 'active' ? 'disabled' : 'active';
    try {
      await deploymentService.updateStatus(dep._id, nextStatus);
      toast.success(`Deployment ${nextStatus}`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update status'));
    }
  };

  const handleRollback = async (dep) => {
    try {
      await deploymentService.rollback(dep._id);
      toast.success('Rolled back to previous version');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Rollback unavailable'));
    }
  };

  if (loading) return <Loader label="Loading deployments..." />;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-[#0F172A]">Deployments</h2>
        <p className="text-xs text-[#64748B]">
          Deployed endpoints execute immutable saved versions, isolated from unsaved editor drafts.
        </p>
      </div>

      {deployments.length === 0 ? (
        <EmptyState
          icon={Rocket}
          title="No deployments yet"
          description="Open a function in the editor and click Deploy to publish an immutable version."
        />
      ) : (
        <div className="overflow-x-auto rounded-[8px] border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs text-[#64748B]">
                <th className="px-4 py-3 font-medium">Function</th>
                <th className="px-4 py-3 font-medium">Version</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Endpoint</th>
                <th className="px-4 py-3 font-medium">Deployed At</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {deployments.map((dep) => (
                <tr key={dep._id}>
                  <td className="px-4 py-3 font-medium text-[#0F172A]">
                    {dep.functionId?.name || 'Unknown'}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#475569]">v{dep.versionNumber}</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        dep.status === 'active'
                          ? 'success'
                          : dep.status === 'disabled'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {dep.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#475569]">
                    <div className="flex items-center gap-1.5">
                      <span>{dep.endpoint}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(`${GATEWAY_URL}${dep.endpoint}`);
                          toast.success('Copied endpoint URL');
                        }}
                        className="rounded p-1 text-[#64748B] hover:bg-[#E2E8F0]"
                        title="Copy URL"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#64748B]">
                    {formatDateTime(dep.deployedAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      {dep.status !== 'superseded' && (
                        <>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleRollback(dep)}
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Rollback
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleToggle(dep)}
                          >
                            <Power className="h-3.5 w-3.5" />
                            {dep.status === 'active' ? 'Disable' : 'Enable'}
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
