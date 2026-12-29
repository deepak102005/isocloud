import { useState } from 'react';
import toast from 'react-hot-toast';
import { Modal } from '../common/Modal.jsx';
import { Input } from '../common/Input.jsx';
import { Button } from '../common/Button.jsx';
import { functionService } from '../../services/functionService.js';
import { getErrorMessage } from '../../services/api.js';
import { DEFAULT_JS_FUNCTION, DEFAULT_TS_FUNCTION } from '../../constants/templates.js';

export function CreateFunctionModal({ open, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Function name must be at least 2 characters');
      return;
    }

    setSubmitting(true);
    try {
      const fn = await functionService.create({
        name: name.trim(),
        description: description.trim(),
        language,
        sourceCode: language === 'typescript' ? DEFAULT_TS_FUNCTION : DEFAULT_JS_FUNCTION,
      });
      toast.success('Function created');
      setName('');
      setDescription('');
      onCreated?.(fn);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to create function'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Create Function">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Function Name"
          placeholder="hello-edge"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <div className="space-y-1">
          <label htmlFor="fn-lang" className="block text-sm font-medium text-[#0F172A]">
            Language
          </label>
          <select
            id="fn-lang"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full rounded-[6px] border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
          >
            <option value="javascript">JavaScript (ES2022)</option>
            <option value="typescript">TypeScript (compiled via esbuild)</option>
          </select>
        </div>

        <Input
          label="Description (optional)"
          placeholder="Processes incoming JSON payloads"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create Function'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
