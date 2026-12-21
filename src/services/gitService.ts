import type { GitCommit, GitRepoState } from '../types/pulsarity';

export function makeCommitHash(): string {
  return Math.random().toString(16).slice(2, 9);
}

export const gitService = {
  async testAndConnect(config: {
    provider: GitRepoState['provider'];
    repoUrl: string;
    branch: string;
    token?: string;
  }): Promise<GitRepoState> {
    if (!config.repoUrl.trim().startsWith('http')) {
      throw new Error('Provide a valid HTTPS repository URL.');
    }

    // Attempt optional read-only GitHub REST API lookup if GitHub + token provided
    let liveBranchList: string[] = [config.branch || 'main', 'staging'];
    const ghMatch = config.repoUrl.match(/github\.com\/([^/]+)\/([^/.]+)/i);
    if (config.provider === 'GitHub' && ghMatch && config.token?.trim()) {
      try {
        const res = await fetch(`https://api.github.com/repos/${ghMatch[1]}/${ghMatch[2]}/branches`, {
          headers: {
            Authorization: `Bearer ${config.token.trim()}`,
            Accept: 'application/vnd.github+json',
          },
        });
        if (res.ok) {
          const data = (await res.json()) as Array<{ name: string }>;
          if (Array.isArray(data) && data.length > 0) {
            liveBranchList = data.map((b) => b.name);
          }
        }
      } catch {
        // Graceful fallback to local simulation inside sandboxed iframe
      }
    }

    return {
      connected: true,
      provider: config.provider,
      repoUrl: config.repoUrl.trim(),
      branch: config.branch.trim() || liveBranchList[0] || 'main',
      branches: Array.from(new Set([config.branch.trim() || 'main', ...liveBranchList])),
      token: config.token?.trim() || undefined,
      lastSync: new Date().toISOString(),
      files: [
        {
          path: 'src/app/page.tsx',
          status: 'modified',
          staged: false,
          diffBefore: '- <section className="py-12">Draft layout</section>',
          diffAfter: '+ <section className="py-14 border-b border-[#262E34]">Production layout</section>',
        },
        {
          path: 'src/styles/variables.css',
          status: 'added',
          staged: false,
          diffBefore: '',
          diffAfter: '+ :root { --pulsarity-accent: #3F876A; }',
        },
      ],
      commits: [
        {
          hash: makeCommitHash(),
          message: 'Initial repository sync with Pulsarity',
          author: 'Pulsarity Git Sync',
          timestamp: new Date().toLocaleString(),
          filesCount: 4,
          branch: config.branch.trim() || 'main',
        },
      ],
    };
  },

  commitChanges(git: GitRepoState, message: string, author: string): GitRepoState {
    const stagedFiles = git.files.filter((f) => f.staged);
    if (!message.trim()) {
      throw new Error('Enter a commit message.');
    }
    if (stagedFiles.length === 0) {
      throw new Error('Stage at least one file before committing.');
    }
    const newCommit: GitCommit = {
      hash: makeCommitHash(),
      message: message.trim(),
      author,
      timestamp: new Date().toLocaleString(),
      filesCount: stagedFiles.length,
      branch: git.branch,
    };
    return {
      ...git,
      files: git.files.filter((f) => !f.staged),
      commits: [newCommit, ...git.commits],
      lastSync: new Date().toISOString(),
    };
  },

  createBranch(git: GitRepoState, name: string): GitRepoState {
    const clean = name.trim().replace(/\s+/g, '-');
    if (!clean) throw new Error('Enter a branch name.');
    if (git.branches.includes(clean)) {
      return { ...git, branch: clean };
    }
    return {
      ...git,
      branch: clean,
      branches: [...git.branches, clean],
    };
  },

  suggestCommitMessage(git: GitRepoState): string {
    const staged = git.files.filter((f) => f.staged);
    if (staged.length === 0) return 'chore: sync workspace configuration';
    const names = staged.map((f) => f.path.split('/').pop()).slice(0, 2).join(', ');
    return `feat: update ${names}${staged.length > 2 ? ` and ${staged.length - 2} more` : ''}`;
  },
};
