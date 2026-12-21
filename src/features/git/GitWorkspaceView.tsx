import React, { useEffect, useState } from 'react';
import { GitBranch, GitCommit as GitCommitIcon, RefreshCw, UploadCloud, DownloadCloud, Plus, Trash2 } from 'lucide-react';
import { gitService } from '../../services/gitService';
import { useApp } from '../../store/AppContext';
import type { GitRepoState } from '../../types/pulsarity';

export const GitWorkspaceView: React.FC = () => {
  const { projects, activeProject, updateProject, notify, requireNonDemo, askConfirm } = useApp();
  const project = activeProject ?? projects[0];
  const git = project?.git;

  const [provider, setProvider] = useState<GitRepoState['provider']>(git?.provider || 'GitHub');
  const [repoUrl, setRepoUrl] = useState(git?.repoUrl || 'https://github.com/nordik-systems/nordik-cloud-web');
  const [branch, setBranch] = useState(git?.branch || 'main');
  const [token, setToken] = useState('');
  const [newBranch, setNewBranch] = useState('');
  const [commitMsg, setCommitMsg] = useState('');
  const [selectedFile, setSelectedFile] = useState<string | null>(git?.files[0]?.path ?? null);

  useEffect(() => {
    setProvider(git?.provider || 'GitHub');
    setRepoUrl(git?.repoUrl || `https://github.com/pulsarity/${(project?.name || 'project').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`);
    setBranch(git?.branch || 'main');
    setSelectedFile(git?.files[0]?.path ?? null);
  }, [project?.id]);

  if (!project) return null;

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const connected = await gitService.testAndConnect({ provider, repoUrl, branch, token });
      updateProject(project.id, (p) => ({ ...p, git: connected }));
      setSelectedFile(connected.files[0]?.path ?? null);
      notify('Repository connected', `${connected.provider} · ${connected.branch}`, 'success');
    } catch (err: unknown) {
      notify('Connection failed', (err as Error).message, 'error');
    }
  };

  const handleToggleStage = (filePath: string) => {
    if (!git) return;
    updateProject(project.id, (p) => ({
      ...p,
      git: p.git
        ? { ...p.git, files: p.git.files.map((f) => (f.path === filePath ? { ...f, staged: !f.staged } : f)) }
        : undefined,
    }));
  };

  const handleCommit = () => {
    if (!git) return;
    if (!requireNonDemo('committing and pushing to Git repositories')) return;
    try {
      const next = gitService.commitChanges(git, commitMsg, 'Pulsarity Builder');
      updateProject(project.id, (p) => ({ ...p, git: next }));
      setCommitMsg('');
      notify('Changes committed', `${next.commits[0].hash} on ${next.branch}`, 'success');
    } catch (err: unknown) {
      notify('Commit blocked', (err as Error).message, 'warning');
    }
  };

  const handleCreateBranch = () => {
    if (!git) return;
    if (!newBranch.trim()) {
      notify('Enter a branch name', 'Provide a name like feat/navbar before creating.', 'warning');
      return;
    }
    const next = gitService.createBranch(git, newBranch);
    updateProject(project.id, (p) => ({ ...p, git: next }));
    setNewBranch('');
    notify('Branch switched', next.branch, 'success');
  };

  const activeFile = git?.files.find((f) => f.path === selectedFile) ?? git?.files[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Git Repositories</h1>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Sync <span className="font-semibold text-[var(--text-primary)]">{project.name}</span> with GitHub, GitLab, Bitbucket, or custom remotes.
        </p>
      </div>

      {/* Connection form */}
      <form
        onSubmit={handleConnect}
        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3"
      >
        <div className="grid md:grid-cols-4 gap-3">
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value as GitRepoState['provider'])}
            className="px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
          >
            <option>GitHub</option>
            <option>GitLab</option>
            <option>Bitbucket</option>
            <option>Custom Git URL</option>
          </select>
          <input
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            placeholder="https://github.com/org/repo"
            className="md:col-span-2 px-3 py-2 font-mono text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
          />
          <input
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            placeholder="main"
            className="px-3 py-2 font-mono text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Personal Access Token (optional for sandbox simulation)"
            className="flex-1 min-w-[240px] px-3 py-2 font-mono text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold rounded-md text-white whitespace-nowrap"
            style={{ backgroundColor: 'var(--pulsarity-accent)' }}
          >
            Test &amp; Connect
          </button>
        </div>
        <p className="text-[11px] text-[var(--text-subtle)]">
          Client-side tokens are never logged or sent to third parties. Leave blank to operate safely in preview simulation mode.
        </p>
      </form>

      {git?.connected && (
        <div className="grid lg:grid-cols-12 gap-4">
          {/* Status + Branch + Commit */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <GitBranch className="w-4 h-4" style={{ color: 'var(--pulsarity-accent)' }} />
                <select
                  value={git.branch}
                  onChange={(e) =>
                    updateProject(project.id, (p) => ({
                      ...p,
                      git: p.git ? { ...p.git, branch: e.target.value } : undefined,
                    }))
                  }
                  aria-label="Switch branch"
                  className="px-2.5 py-1.5 text-xs font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                >
                  {git.branches.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
                <div className="flex items-center gap-1">
                  <input
                    value={newBranch}
                    onChange={(e) => setNewBranch(e.target.value)}
                    placeholder="new-branch"
                    className="w-28 px-2 py-1 text-xs font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                  />
                  <button
                    type="button"
                    onClick={handleCreateBranch}
                    aria-label="Create branch"
                    className="p-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => notify('Pulled latest changes', `${git.provider}/${git.branch} is up to date.`, 'success')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                >
                  <DownloadCloud className="w-3.5 h-3.5" /> Pull
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!requireNonDemo('pushing commits to remote Git')) return;
                    notify('Pushed to remote', `${git.branch} synced cleanly.`, 'success');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded text-white"
                  style={{ backgroundColor: 'var(--pulsarity-accent)' }}
                >
                  <UploadCloud className="w-3.5 h-3.5" /> Push
                </button>
                <button
                  type="button"
                  onClick={() =>
                    askConfirm({
                      title: 'Discard unstaged changes?',
                      description: 'All unstaged working tree modifications will be reverted.',
                      confirmLabel: 'Discard',
                      destructive: true,
                      onConfirm: () => {
                        updateProject(project.id, (p) => ({
                          ...p,
                          git: p.git ? { ...p.git, files: p.git.files.filter((f) => f.staged) } : undefined,
                        }));
                        notify('Unstaged changes discarded', undefined, 'warning');
                      },
                    })
                  }
                  aria-label="Discard unstaged changes"
                  className="p-1.5 rounded border border-[var(--border-hairline)] text-rose-700 dark:text-rose-400 hover:bg-rose-500/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[var(--border-hairline)] text-xs font-semibold flex justify-between">
                <span>Working Tree ({git.files.length})</span>
                <span className="text-[var(--text-subtle)]">{git.files.filter((f) => f.staged).length} staged</span>
              </div>
              {git.files.length === 0 ? (
                <div className="p-6 text-center text-xs text-[var(--text-subtle)]">Working tree clean.</div>
              ) : (
                <div className="divide-y divide-[var(--border-hairline)]">
                  {git.files.map((file) => (
                    <div
                      key={file.path}
                      className={`flex items-center justify-between gap-2 px-4 py-2 text-xs ${
                        activeFile?.path === file.path ? 'bg-[var(--bg-elevated)]' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={file.staged}
                          onChange={() => handleToggleStage(file.path)}
                          aria-label={`Stage ${file.path}`}
                        />
                        <button
                          type="button"
                          onClick={() => setSelectedFile(file.path)}
                          className="font-mono truncate text-left hover:underline"
                        >
                          {file.path}
                        </button>
                      </div>
                      <span className="text-[11px] font-mono text-[var(--text-subtle)] capitalize">{file.status}</span>
                    </div>
                  ))}
                </div>
              )}
              {activeFile && (
                <div className="p-3 bg-[var(--bg-app)] border-t border-[var(--border-hairline)] font-mono text-[11px] space-y-1 overflow-x-auto">
                  {activeFile.diffBefore && <div className="text-rose-700 dark:text-rose-400">{activeFile.diffBefore}</div>}
                  {activeFile.diffAfter && <div style={{ color: 'var(--pulsarity-accent)' }}>{activeFile.diffAfter}</div>}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">Commit Message</span>
                <button
                  type="button"
                  onClick={() => setCommitMsg(gitService.suggestCommitMessage(git))}
                  className="inline-flex items-center gap-1 text-[11px] font-medium hover:underline"
                  style={{ color: 'var(--pulsarity-accent)' }}
                >
                  <RefreshCw className="w-3 h-3" /> Generate with AI
                </button>
              </div>
              <textarea
                value={commitMsg}
                onChange={(e) => setCommitMsg(e.target.value)}
                rows={2}
                placeholder="feat: update hero layout and tokens"
                className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
              />
              <button
                type="button"
                onClick={handleCommit}
                className="px-4 py-2 text-xs font-semibold rounded-md text-white"
                style={{ backgroundColor: 'var(--pulsarity-accent)' }}
              >
                Commit Staged Changes
              </button>
            </div>
          </div>

          {/* Commit history */}
          <div className="lg:col-span-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <h2 className="text-xs font-semibold mb-3">Commit History</h2>
            <div className="space-y-3">
              {git.commits.map((c) => (
                <div key={c.hash} className="pb-3 border-b border-[var(--border-hairline)] last:border-0 text-xs">
                  <div className="font-medium flex items-start gap-2">
                    <GitCommitIcon className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: 'var(--pulsarity-accent)' }} />
                    <span>{c.message}</span>
                  </div>
                  <div className="text-[11px] text-[var(--text-subtle)] mt-1 pl-5 font-mono">
                    {c.hash} · {c.author} · {c.filesCount} file{c.filesCount === 1 ? '' : 's'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
