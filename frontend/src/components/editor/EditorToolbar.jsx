import { Save, Play, Rocket, Sparkles, RotateCcw, History } from 'lucide-react';
import { Button } from '../common/Button.jsx';

export function EditorToolbar({
  language,
  onLanguageChange,
  hasUnsaved,
  saving,
  running,
  deploying,
  onSave,
  onRun,
  onDeploy,
  onFormat,
  onReset,
  onShowVersions,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#E2E8F0] bg-white px-3 py-2">
      <div className="flex items-center gap-2">
        <select
          aria-label="Function language"
          value={language}
          onChange={(e) => onLanguageChange(e.target.value)}
          className="rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium text-[#0F172A]"
        >
          <option value="javascript">JavaScript</option>
          <option value="typescript">TypeScript</option>
        </select>

        {hasUnsaved && (
          <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-[#D97706]">
            Unsaved changes
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={onFormat} title="Format Code">
          <Sparkles className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Format</span>
        </Button>
        <Button variant="secondary" size="sm" onClick={onReset} title="Reset to saved">
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </Button>
        <Button variant="secondary" size="sm" onClick={onShowVersions} title="Version History">
          <History className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Versions</span>
        </Button>
        <Button variant="secondary" size="sm" onClick={onSave} disabled={saving}>
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? 'Saving...' : 'Save'}</span>
        </Button>
        <Button variant="secondary" size="sm" onClick={onRun} disabled={running}>
          <Play className="h-3.5 w-3.5 text-[#16A34A]" />
          <span>{running ? 'Running...' : 'Run'}</span>
        </Button>
        <Button size="sm" onClick={onDeploy} disabled={deploying}>
          <Rocket className="h-3.5 w-3.5" />
          <span>{deploying ? 'Deploying...' : 'Deploy'}</span>
        </Button>
      </div>
    </div>
  );
}
