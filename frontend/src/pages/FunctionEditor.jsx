import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { functionService } from '../services/functionService.js';
import { getErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { GATEWAY_URL } from '../constants/design.js';
import { CodeEditor } from '../components/editor/CodeEditor.jsx';
import { EditorToolbar } from '../components/editor/EditorToolbar.jsx';
import { ConsolePanel } from '../components/editor/ConsolePanel.jsx';
import { RequestBuilder } from '../components/testing/RequestBuilder.jsx';
import { ResponseViewer } from '../components/testing/ResponseViewer.jsx';
import { Modal } from '../components/common/Modal.jsx';
import { Loader } from '../components/common/Loader.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { formatDateTime } from '../utils/format.js';

export function FunctionEditor() {
  const { id } = useParams();
  const { tenant } = useAuth();
  const editorRef = useRef(null);

  const [fn, setFn] = useState(null);
  const [sourceCode, setSourceCode] = useState('');
  const [savedCode, setSavedCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [memoryLimitMb, setMemoryLimitMb] = useState(64);
  const [timeoutMs, setTimeoutMs] = useState(500);
  const [allowKv, setAllowKv] = useState(true);
  const [allowSecrets, setAllowSecrets] = useState(false);

  const [method, setMethod] = useState('POST');
  const [headersText, setHeadersText] = useState('{\n  "content-type": "application/json"\n}');
  const [bodyText, setBodyText] = useState('{\n  "name": "IsoCloud"\n}');
  const [testResult, setTestResult] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [deploying, setDeploying] = useState(false);

  const [versionsOpen, setVersionsOpen] = useState(false);
  const [versions, setVersions] = useState([]);

  const loadFunction = useCallback(async () => {
    setLoading(true);
    try {
      const data = await functionService.get(id);
      setFn(data);
      setSourceCode(data.sourceCode);
      setSavedCode(data.sourceCode);
      setLanguage(data.language);
      setMemoryLimitMb(data.runtimeConfig?.memoryLimitMb ?? 64);
      setTimeoutMs(data.runtimeConfig?.timeoutMs ?? 500);
      setAllowKv(data.permissions?.allowKv ?? true);
      setAllowSecrets(data.permissions?.allowSecrets ?? false);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load function'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadFunction();
  }, [loadFunction]);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      const updated = await functionService.update(id, {
        sourceCode,
        language,
        runtimeConfig: { memoryLimitMb: Number(memoryLimitMb), timeoutMs: Number(timeoutMs) },
        permissions: { allowKv, allowSecrets },
      });
      setFn(updated);
      setSavedCode(sourceCode);
      toast.success('Function saved');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save function'));
    } finally {
      setSaving(false);
    }
  }, [id, sourceCode, language, memoryLimitMb, timeoutMs, allowKv, allowSecrets]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave]);

  const handleRun = async () => {
    let parsedHeaders = {};
    let parsedBody = null;
    try {
      parsedHeaders = headersText.trim() ? JSON.parse(headersText) : {};
      parsedBody = bodyText.trim() ? JSON.parse(bodyText) : null;
    } catch {
      toast.error('Headers and body must be valid JSON');
      return;
    }

    setRunning(true);
    try {
      const res = await functionService.test(id, {
        sourceCode,
        language,
        request: {
          method,
          headers: parsedHeaders,
          body: parsedBody,
        },
      });
      setTestResult(res);
      if (res.success) toast.success('Executed in V8 Isolate');
      else toast.error(res.error?.message || 'Execution failed');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Execution request failed'));
    } finally {
      setRunning(false);
    }
  };

  const handleDeploy = async () => {
    setDeploying(true);
    try {
      await handleSave();
      const res = await functionService.deploy(id, { visibility: 'private' });
      toast.success(`Deployed version v${res.deployment.versionNumber}`);
      loadFunction();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Deployment failed'));
    } finally {
      setDeploying(false);
    }
  };

  const handleFormat = () => {
    editorRef.current?.getAction('editor.action.formatDocument')?.run();
  };

  const handleShowVersions = async () => {
    setVersionsOpen(true);
    try {
      const list = await functionService.versions(id);
      setVersions(list);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load versions'));
    }
  };

  if (loading || !fn) {
    return <Loader label="Loading function editor..." />;
  }

  const endpointUrl = `${GATEWAY_URL}/fn/${tenant?.slug}/${fn.slug}`;

  return (
    <div className="space-y-3">
      <EditorToolbar
        language={language}
        onLanguageChange={setLanguage}
        hasUnsaved={sourceCode !== savedCode}
        saving={saving}
        running={running}
        deploying={deploying}
        onSave={handleSave}
        onRun={handleRun}
        onDeploy={handleDeploy}
        onFormat={handleFormat}
        onReset={() => setSourceCode(savedCode)}
        onShowVersions={handleShowVersions}
      />

      <div className="grid gap-3 lg:grid-cols-12">
        <div className="space-y-3 rounded-[8px] border border-[#E2E8F0] bg-white p-3 lg:col-span-3">
          <div>
            <div className="text-sm font-semibold text-[#0F172A]">{fn.name}</div>
            <div className="mt-0.5 font-mono text-[11px] text-[#64748B]">/{fn.slug}</div>
            <div className="mt-2">
              <Badge variant={fn.status === 'deployed' ? 'success' : 'neutral'}>{fn.status}</Badge>
            </div>
          </div>

          <div className="border-t border-[#E2E8F0] pt-3 space-y-2.5 text-xs">
            <div className="font-semibold text-[#0F172A]">Runtime Limits</div>
            <div>
              <label className="block text-[#64748B]">Memory Budget (MB)</label>
              <input
                type="number"
                min={8}
                max={64}
                value={memoryLimitMb}
                onChange={(e) => setMemoryLimitMb(e.target.value)}
                className="mt-1 w-full rounded-[6px] border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[#64748B]">Sync Timeout (ms)</label>
              <input
                type="number"
                min={20}
                max={500}
                value={timeoutMs}
                onChange={(e) => setTimeoutMs(e.target.value)}
                className="mt-1 w-full rounded-[6px] border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="border-t border-[#E2E8F0] pt-3 space-y-2 text-xs">
            <div className="font-semibold text-[#0F172A]">Host Bridge Permissions</div>
            <label className="flex items-center gap-2 text-[#475569]">
              <input
                type="checkbox"
                checked={allowKv}
                onChange={(e) => setAllowKv(e.target.checked)}
              />
              <span>Enable Tenant KV Bridge</span>
            </label>
            <label className="flex items-center gap-2 text-[#475569]">
              <input
                type="checkbox"
                checked={allowSecrets}
                onChange={(e) => setAllowSecrets(e.target.checked)}
              />
              <span>Enable Function Secrets</span>
            </label>
          </div>
        </div>

        <div className="h-[440px] lg:col-span-5">
          <CodeEditor
            value={sourceCode}
            onChange={setSourceCode}
            language={language}
            onMount={(editor) => {
              editorRef.current = editor;
            }}
          />
        </div>

        <div className="space-y-3 lg:col-span-4">
          <RequestBuilder
            method={method}
            onMethodChange={setMethod}
            endpointUrl={endpointUrl}
            headersText={headersText}
            onHeadersChange={setHeadersText}
            bodyText={bodyText}
            onBodyChange={setBodyText}
            onSend={handleRun}
            sending={running}
          />
          <ResponseViewer result={testResult} />
        </div>
      </div>

      <ConsolePanel logs={testResult?.logs || []} error={testResult?.error || null} />

      <Modal open={versionsOpen} onClose={() => setVersionsOpen(false)} title="Version History">
        {versions.length === 0 ? (
          <p className="text-xs text-[#64748B]">No immutable versions deployed yet.</p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {versions.map((v) => (
              <div
                key={v._id}
                className="flex items-center justify-between rounded-[6px] border border-[#E2E8F0] p-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-[#0F172A]">Version v{v.version}</div>
                  <div className="font-mono text-[11px] text-[#64748B]">
                    {v.checksum.slice(0, 12)} · {formatDateTime(v.createdAt)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSourceCode(v.sourceCode);
                    setLanguage(v.language);
                    setVersionsOpen(false);
                    toast.success(`Loaded v${v.version} into editor`);
                  }}
                  className="text-xs font-medium text-[#2563EB] hover:underline"
                >
                  Load into editor
                </button>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
