// AC-8 · the repository and its workflow hold no AWS key; the deploy runs only on a push to main,
// and no pull request can reach the role.

import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const workflow = readFileSync(join(root, '.github/workflows/list.yml'), 'utf8');

const deployStart = workflow.indexOf('\n  deploy:\n');
const testJob = workflow.slice(workflow.indexOf('\n  test:\n'), deployStart);
const deployJob = workflow.slice(deployStart);
const beforeJobs = workflow.slice(0, workflow.indexOf('\njobs:\n'));

function* files(dir) {
  for (const name of readdirSync(dir)) {
    if (['node_modules', '.terraform', '.git', 'build'].includes(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* files(path);
    else yield path;
  }
}

describe('AC-8 · no key, and a deploy only from main', () => {
  it('holds no AWS key anywhere in the list’s folder or its workflow', () => {
    for (const path of [...files(join(root, 'list')), join(root, '.github/workflows/list.yml')]) {
      if (path.includes('/test/')) continue;
      const text = readFileSync(path, 'utf8');
      assert.ok(!/AKIA[0-9A-Z]{16}|ASIA[0-9A-Z]{16}/.test(text), `${path} holds an access key id`);
      assert.ok(!/aws_secret_access_key|aws-secret-access-key|AWS_SECRET_ACCESS_KEY|AWS_ACCESS_KEY_ID|aws-access-key-id/i.test(text), `${path} names a key`);
    }
  });

  it('uses no repository secret', () => {
    assert.ok(!/\bsecrets\./.test(workflow));
  });

  it('runs on pull requests and on pushes to main, and on nothing else', () => {
    const triggers = beforeJobs.slice(beforeJobs.indexOf('\non:\n'), beforeJobs.indexOf('\npermissions:'));
    assert.deepEqual([...triggers.matchAll(/^ {2}([a-z_]+):/gm)].map((m) => m[1]), ['pull_request', 'push']);
    assert.match(triggers, /push:\n {4}branches: \[main\]/);
    assert.ok(!/pull_request_target|workflow_dispatch|workflow_run|schedule/.test(workflow));
  });

  it('gives every job read access to the contents and nothing more, except the deploy job’s identity token', () => {
    assert.match(beforeJobs, /\npermissions:\n {2}contents: read\n/);
    assert.equal(workflow.match(/id-token:/g).length, 1, 'the token is asked for once');
    assert.ok(deployJob.includes('id-token: write'), 'and on the deploy job');
    assert.ok(!testJob.includes('id-token'));
    assert.ok(!beforeJobs.includes('id-token'));
  });

  it('deploys only on a push to main, and only once the role is named', () => {
    const condition = deployJob.match(/\n {4}if: (.+)\n/)[1];
    assert.match(condition, /github\.event_name == 'push'/);
    assert.match(condition, /github\.ref == 'refs\/heads\/main'/);
    assert.match(condition, /vars\.LIST_DEPLOY_ROLE_ARN != ''/);
    assert.ok(!/\|\|/.test(condition), 'the conditions are all required');
  });

  it('assumes a role only in the deploy job, from a repository variable', () => {
    assert.ok(!testJob.includes('configure-aws-credentials'));
    assert.equal(workflow.match(/configure-aws-credentials/g).length, 1);
    assert.match(deployJob, /role-to-assume: \$\{\{ vars\.LIST_DEPLOY_ROLE_ARN \}\}/);
  });

  it('runs on GitHub’s own runners, with every action pinned by commit', () => {
    const runners = [...workflow.matchAll(/runs-on: (.+)/g)].map((m) => m[1]);
    assert.ok(runners.length >= 2);
    assert.ok(runners.every((runner) => runner === 'ubuntu-latest'));
    const uses = [...workflow.matchAll(/uses: (\S+)/g)].map((m) => m[1]);
    assert.ok(uses.length >= 5);
    for (const use of uses) assert.match(use, /^[\w.-]+\/[\w.-]+@[0-9a-f]{40}$/, `${use} is not pinned by commit`);
  });

  it('keeps the account’s names out of the repository and the public log', () => {
    assert.match(deployJob, /::add-mask::/);
    for (const path of [...files(join(root, 'list')), join(root, '.github/workflows/list.yml')]) {
      if (path.includes('/test/') || path.endsWith('package-lock.json') || path.endsWith('.terraform.lock.hcl')) continue;
      assert.ok(!/\b\d{12}\b/.test(readFileSync(path, 'utf8')), `${path} holds something shaped like an account id`);
    }
  });

  it('masks the account’s id in the deploy log, and prints nothing but the DNS records from the state', () => {
    assert.match(deployJob, /mask-aws-account-id: true/);
    assert.equal(deployJob.match(/terraform output/g).length, 1);
    assert.match(deployJob, /terraform output -json dns_records/);
    assert.ok(!/upload-artifact|tfplan.*(cat|show)|terraform (show|state)/.test(workflow));
    assert.match(deployJob, /TF_VAR_daily_cap: \$\{\{ vars\.LIST_DAILY_CAP \|\| '200' \}\}/);
  });

  it('runs the tests and the Terraform checks on a pull request with no backend', () => {
    assert.match(testJob, /npm test/);
    assert.match(testJob, /terraform fmt -check/);
    assert.match(testJob, /terraform init -backend=false/);
    assert.match(testJob, /terraform validate/);
    assert.ok(!/terraform (plan|apply)/.test(testJob));
  });
});
