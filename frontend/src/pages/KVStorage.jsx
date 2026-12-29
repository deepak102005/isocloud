import { useEffect, useState, useCallback } from 'react';
import { Database, Plus, Trash2, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { kvService } from '../services/kvService.js';
import { getErrorMessage } from '../services/api.js';
import { Button } from '../components/common/Button.jsx';
import { Input } from '../components/common/Input.jsx';
import { Modal } from '../components/common/Modal.jsx';
import { Loader } from '../components/common/Loader.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { formatDateTime } from '../utils/format.js';

export function KVStorage() {
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [valueText, setValueText] = useState('{\n  "count": 1\n}');
  const [ttlSeconds, setTtlSeconds] = useState('');

  const load = useCallback(async () => {
    try {
      const list = await kvService.list(search);
      setRecords(list);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!keyName.trim()) {
      toast.error('Key is required');
      return;
    }
    let parsedValue;
    try {
      parsedValue = JSON.parse(valueText);
    } catch {
      parsedValue = valueText;
    }

    try {
      await kvService.upsert(keyName.trim(), {
        value: parsedValue,
        ttlSeconds: ttlSeconds ? Number(ttlSeconds) : null,
      });
      toast.success('KV record saved');
      setModalOpen(false);
      setKeyName('');
      setTtlSeconds('');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save KV record'));
    }
  };

  const handleDelete = async (key) => {
    try {
      await kvService.remove(key);
      toast.success('KV record deleted');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete key'));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
          <input
            type="text"
            placeholder="Search keys..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-[6px] border border-[#E2E8F0] bg-white py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <Button
          onClick={() => {
            setKeyName('');
            setValueText('{\n  "count": 1\n}');
            setTtlSeconds('');
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add KV Record
        </Button>
      </div>

      {loading ? (
        <Loader label="Loading KV records..." />
      ) : records.length === 0 ? (
        <EmptyState
          icon={Database}
          title="No KV records"
          description="Tenant-scoped key-value pairs are accessible inside functions via kv.get/set/delete."
        />
      ) : (
        <div className="overflow-x-auto rounded-[8px] border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                <th className="px-4 py-3 font-medium">Key</th>
                <th className="px-4 py-3 font-medium">Value</th>
                <th className="px-4 py-3 font-medium">Expires At</th>
                <th className="px-4 py-3 font-medium">Updated</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {records.map((rec) => (
                <tr key={rec._id}>
                  <td className="px-4 py-3 font-mono font-medium text-[#0F172A]">{rec.key}</td>
                  <td className="max-w-xs truncate px-4 py-3 font-mono text-[#475569]">
                    {JSON.stringify(rec.value)}
                  </td>
                  <td className="px-4 py-3 text-[#64748B]">
                    {rec.expiresAt ? formatDateTime(rec.expiresAt) : 'Never'}
                  </td>
                  <td className="px-4 py-3 text-[#64748B]">{formatDateTime(rec.updatedAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setKeyName(rec.key);
                          setValueText(JSON.stringify(rec.value, null, 2));
                          setModalOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(rec.key)}>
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Save KV Record">
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Key"
            placeholder="feature_flags"
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
            required
          />
          <div className="space-y-1">
            <label className="block text-sm font-medium text-[#0F172A]">Value (JSON or string)</label>
            <textarea
              rows={4}
              value={valueText}
              onChange={(e) => setValueText(e.target.value)}
              className="w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 font-mono text-xs"
            />
          </div>
          <Input
            label="Expiration TTL (seconds, optional)"
            type="number"
            placeholder="3600"
            value={ttlSeconds}
            onChange={(e) => setTtlSeconds(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Record</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
