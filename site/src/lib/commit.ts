import { execFileSync } from 'node:child_process';

// The commit the page is built from, written into the page so that a workflow can read,
// from the page itself, which commit is live. Cloudflare's build sets one of the first two
// variables; GitHub's runners set the third; a build on a clone asks git.
const SHA = /^[0-9a-f]{40}$/;

function fromEnvironment(): string | undefined {
  return [
    process.env.WORKERS_CI_COMMIT_SHA,
    process.env.CF_PAGES_COMMIT_SHA,
    process.env.GITHUB_SHA,
  ].find((v) => v && SHA.test(v));
}

function fromGit(): string | undefined {
  try {
    const out = execFileSync('git', ['rev-parse', 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return SHA.test(out) ? out : undefined;
  } catch {
    return undefined;
  }
}

export const buildCommit: string = fromEnvironment() ?? fromGit() ?? 'unknown';
