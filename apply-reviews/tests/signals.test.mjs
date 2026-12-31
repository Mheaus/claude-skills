import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

const here = import.meta.dirname;
const dir = mkdtempSync(join(tmpdir(), 'pr-signals-'));
after(() => rmSync(dir, { recursive: true, force: true }));

const HEAD = 'a'.repeat(40);
const OLD = 'b'.repeat(40);
const AT = '2026-01-05T10:00:00Z';
const BOT = 'some-reviewer[bot]';
let count = 0;

const fixture = (pr, path = join(dir, `${count++}.json`)) => {
  writeFileSync(`${path}.tmp`, JSON.stringify({ head: HEAD, ...pr }));
  renameSync(`${path}.tmp`, path);
  return path;
};
const env = (path, extra = {}) => ({
  ...process.env,
  PATH: `${join(here, 'bin')}:${process.env.PATH}`,
  FIXTURE: path,
  PR: '1',
  REPO: 'owner/repo',
  ...extra,
});
const signals = (pr) =>
  execFileSync(join(here, '../scripts/pr-signals.sh'), { env: env(fixture(pr)), encoding: 'utf8' })
    .trim()
    .split('\n');

const review = (login, body, more = {}) => ({
  user: { login }, body, state: 'COMMENTED', commit_id: HEAD, submitted_at: AT, ...more,
});
const comment = (login, body, more = {}) => ({ id: 7, user: { login }, body, updated_at: AT, ...more });
const run = (name, conclusion, status = 'completed') => ({ name, status, conclusion });

test('a quota refusal is not a plain review', () => {
  const out = signals({ reviews: [review(BOT, 'You have reached their quota limit.')] });
  assert.ok(out.includes(`review ${BOT} COMMENTED aaaaaaaa ${AT} bot quota`));
});

test('a quota notice gives the return time from its edit time', () => {
  const out = signals({ conversation: [comment(BOT, 'Rate limited. Next review available in 26 minutes.')] });
  assert.ok(out.includes(`conversation 7 ${BOT} ${AT} bot quota until=2026-01-05T10:26:00Z`));
});

test('a quota notice without a delay has no return time', () => {
  const out = signals({ conversation: [comment(BOT, 'Usage limit reached.')] });
  assert.ok(out.includes(`conversation 7 ${BOT} ${AT} bot quota`));
});

test('the comment of a person is a signal, the reply of the agent is not', () => {
  const out = signals({
    comments: [comment('someone', 'Why this default?', { id: 1 })],
    conversation: [comment('someone', 'Applied in abc1234. <!-- claude-reply -->', { id: 2 })],
  });
  assert.ok(out.includes(`comment 1 someone ${AT} human`));
  assert.ok(!out.some((l) => l.startsWith('conversation 2')));
});

test('a review of an old head keeps its commit', () => {
  const out = signals({ reviews: [review(BOT, 'Two findings.', { commit_id: OLD })] });
  assert.ok(out.includes(`review ${BOT} COMMENTED bbbbbbbb ${AT} bot`));
});

test('only the check of the refused reviewer is a quota check', () => {
  const out = signals({
    reviews: [review('pull-request-reviewer[bot]', 'quota limit')],
    check_runs: [run('pull-request-reviewer', 'failure'), run('review', 'failure'), run('Test', 'failure')],
  });
  assert.ok(out.includes('check pull-request-reviewer completed failure quota'));
  assert.ok(out.includes('check review completed failure'));
  assert.ok(out.includes('check Test completed failure'));
});

test('a green status can hide a quota refusal', () => {
  const out = signals({ statuses: [{ context: 'Bot', state: 'success', description: 'Review rate limited' }] });
  assert.ok(out.includes('check Bot completed success quota'));
});

test('no check is different from settled checks', () => {
  assert.equal(signals({}).at(-1), 'checks none');
  assert.equal(signals({ check_runs: [run('Test', null, 'in_progress')] }).at(-1), 'checks pending=1');
  assert.equal(signals({ check_runs: [run('Test', 'success')] }).at(-1), 'checks settled');
});

const artifact = (login, body, more = {}) => ({
  number: 3, name: 'Report', creator: { login }, body, commit_oid: null, updated_at: AT, ...more,
});

test('an artifact of a reviewer is a signal, the evidence of the agent is not', () => {
  const out = signals({
    artifacts: [
      artifact('Copilot', 'Two open issues.'),
      artifact('someone', 'Plan.', { number: 4, commit_oid: OLD }),
      artifact('someone', 'Passed. <!-- claude-reply -->', { number: 5 }),
    ],
  });
  assert.ok(out.includes(`artifact 3 Copilot none ${AT} bot`));
  assert.ok(out.includes(`artifact 4 someone bbbbbbbb ${AT} human`));
  assert.ok(!out.some((l) => l.startsWith('artifact 5')));
});

test('the other signals stay when the artifacts API refuses', () => {
  const out = signals({ artifacts: 'off', check_runs: [run('Test', 'success')] });
  assert.ok(out.includes('artifacts unavailable'));
  assert.equal(out.at(-1), 'checks settled');
});

const watch = (path, extra) => {
  const child = spawn(join(here, '../scripts/pr-watch.sh'), {
    env: env(path, { INTERVAL: '1', QUIET: '2', ...extra }),
  });
  const state = { out: '', done: false };
  child.stdout.on('data', (d) => (state.out += d));
  const closed = new Promise((r) => child.on('close', () => { state.done = true; r(); }));
  return { child, state, closed };
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('the watch waits for the expected CI check, then stops on quiet', { timeout: 40_000 }, async () => {
  const path = fixture({ statuses: [{ context: 'Bot', state: 'success', description: '' }] });
  const w = watch(path, { EXPECT: '^Test$' });
  await sleep(6000);
  assert.equal(w.state.done, false);
  fixture({ check_runs: [run('Test', 'failure')] }, path);
  await w.closed;
  assert.match(w.state.out, /^check Test completed failure$/m);
  assert.match(w.state.out, /settled checks, stop/);
});

test('an artifact is not new again after a failure of the API', { timeout: 40_000 }, async () => {
  const checks = { check_runs: [run('Test', 'success')] };
  const known = { ...checks, artifacts: [artifact('Copilot', 'Two open issues.')] };
  const path = fixture(known);
  const w = watch(path, { QUIET: '8' });
  await sleep(3000);
  fixture({ ...checks, artifacts: 'off' }, path);
  await sleep(3000);
  fixture(known, path);
  await w.closed;
  assert.doesNotMatch(w.state.out, /^artifact/m);
  assert.match(w.state.out, /settled checks, stop/);
});
