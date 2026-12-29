import { useEffect, useState, useCallback } from 'react';
import { KeyRound, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { secretService } from '../services/secretService.js';
import { functionService } from '../services/functionService.js';
import { getErrorMessage } from '../services/api.js';
import { Button } from '../components/common/Button.jsx';
import { Input } from '../components/common/Input.jsx';
import { Modal } from '../components/common/Modal.jsx';
import { Loader } from '../components/common/Loader.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { formatDateTime } from '../utils/format.js';

export function Secrets() {
  const [secrets, setSecrets] = useState([]);
  const [functions, setFunctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [functionId, setFunctionId] = useState('');
  const [name, setName] = useState('');
  const [value, setValue] = useState('');

  const load = useCallback(async () => {
    try {
      const [secList, fnList] = await Promise.all([secretService.list(), functionService.list()]);
      setSecrets(secList);
      setFunctions(fnList);
      if (fnList.length > 0 && !functionId) setFunctionId(fnList[0]._id);
    } finally {
      setLoading(false);
    }
  }, [functionId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await secretService.create({ functionId, name: name.trim(), value });
      toast.success('Secret encrypted and stored');
      setModalOpen(false);
      setName('');
      setValue('');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to store secret'));
    }
  };

  const handleDelete = async (id) => {
    try {
      await secretService.remove(id);
      toast.success('Secret deleted');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete secret'));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">Encrypted Secrets</h2>
          <p className="text-xs text-[#64748B]">
            Values are encrypted with AES-256-GCM at rest and never returned by management APIs.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)} disabled={functions.length === 0}>
          <Plus className="h-4 w-4" />
          Add Secret
        </Button>
      </div>

      {loading ? (
        <Loader label="Loading secrets..." />
      ) : secrets.length === 0 ? (
        <EmptyState
          icon={KeyRound}
          title="No secrets configured"
          description="Assign encrypted secrets to a function and enable Secrets permission in the editor."
        />
      ) : (
        <div className="overflow-x-auto rounded-[8px] border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Function</th>
                <th className="px-4 py-3 font-medium">Value</th>
                <th className="px-4 py-3 font-medium">Last Updated</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {secrets.map((sec) => (
                <tr key={sec._id}>
                  <td className="px-4 py-3 font-mono font-medium text-[#0F172A]">{sec.name}</td>
                  <td className="px-4 py-3 text-[#475569]">{sec.functionId?.name || '—'}</td>
                  <td className="px-4 py-3 font-mono text-[#94A3B8]">{sec.maskedValue}</td>
                  <td className="px-4 py-3 text-[#64748B]">{formatDateTime(sec.updatedAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(sec._id)}>
                      <Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Secret">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1">
            <label className="block text-sm font-medium text-[#0F172A]">Function</label>
            <select
              value={functionId}
              onChange={(e) => setFunctionId(e.target.value)}
              className="w-full rounded-[6px] border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
            >
              {functions.map((f) => (
                <option key={f._id} value={f._id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
          <Input
            label="Secret Name"
            placeholder="EXTERNAL_API_KEY"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="Secret Value"
            type="password"
            placeholder="••••••••••••"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Encrypt &amp; Store</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
