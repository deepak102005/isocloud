import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Copy, Trash2, CopyPlus, Code2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useFunctions } from '../context/FunctionContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { functionService } from '../services/functionService.js';
import { getErrorMessage } from '../services/api.js';
import { GATEWAY_URL } from '../constants/design.js';
import { CreateFunctionModal } from '../components/functions/CreateFunctionModal.jsx';
import { Button } from '../components/common/Button.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Loader } from '../components/common/Loader.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { formatDateTime } from '../utils/format.js';

export function Functions() {
  const { functions, loading, fetchFunctions } = useFunctions();
  const { tenant } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    fetchFunctions({ search, status: statusFilter });
  }, [fetchFunctions, search, statusFilter]);

  const handleDuplicate = async (fn) => {
    try {
      await functionService.create({
        name: `${fn.name} Copy`,
        description: fn.description,
        language: fn.language,
        sourceCode: fn.sourceCode,
      });
      toast.success('Function duplicated');
      fetchFunctions({ search, status: statusFilter });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to duplicate function'));
    }
  };

  const handleDelete = async (fn) => {
    if (!window.confirm(`Delete function "${fn.name}" and its deployments?`)) return;
    try {
      await functionService.remove(fn._id);
      toast.success('Function deleted');
      fetchFunctions({ search, status: statusFilter });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete function'));
    }
  };

  const copyEndpoint = (fn) => {
    const url = `${GATEWAY_URL}/fn/${tenant?.slug}/${fn.slug}`;
    navigator.clipboard.writeText(url);
    toast.success('Endpoint URL copied');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
            <input
              type="text"
              placeholder="Search functions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-[6px] border border-[#E2E8F0] bg-white py-2 pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-[6px] border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A]"
          >
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="deployed">Deployed</option>
            <option value="disabled">Disabled</option>
          </select>
        </div>

        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Create Function
        </Button>
      </div>

      {loading ? (
        <Loader label="Loading functions..." />
      ) : functions.length === 0 ? (
        <EmptyState
          icon={Code2}
          title="No functions found"
          description="Create a JavaScript or TypeScript function to run inside an isolated V8 runtime."
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Create Function
            </Button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-[8px] border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs text-[#64748B]">
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Endpoint</th>
                <th className="px-4 py-3 font-medium">Language</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Last Execution</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {functions.map((fn) => (
                <tr key={fn._id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3">
                    <Link
                      to={`/functions/${fn._id}`}
                      className="font-medium text-[#0F172A] hover:text-[#2563EB]"
                    >
                      {fn.name}
                    </Link>
                    {fn.description && (
                      <div className="text-xs text-[#64748B]">{fn.description}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#475569]">
                    <div className="flex items-center gap-1.5">
                      <span>/fn/{tenant?.slug}/{fn.slug}</span>
                      <button
                        type="button"
                        onClick={() => copyEndpoint(fn)}
                        title="Copy endpoint URL"
                        className="rounded p-1 text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#0F172A]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#64748B]">{fn.language}</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        fn.status === 'deployed'
                          ? 'success'
                          : fn.status === 'disabled'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {fn.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#64748B]">
                    {fn.lastExecutedAt ? formatDateTime(fn.lastExecutedAt) : 'Never'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link to={`/functions/${fn._id}`}>
                        <Button variant="secondary" size="sm">
                          Open IDE
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDuplicate(fn)}
                        title="Duplicate"
                      >
                        <CopyPlus className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(fn)}
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CreateFunctionModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => fetchFunctions({ search, status: statusFilter })}
      />
    </div>
  );
}
