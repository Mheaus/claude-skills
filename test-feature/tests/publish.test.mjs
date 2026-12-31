import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

const here = import.meta.dirname;
const root = mkdtempSync(join(tmpdir(), 'publish-'));
after(() => rmSync(root, { recursive: true, force: true }));
const SHA = 'a'.repeat(40);

const publish = (names, { artifacts = 'created', args = [], commit = SHA, upload = '', setup = () => {}, title = 'Cart — total: 2/2' } = {}) => {
  const dir = mkdtempSync(join(root, 'run-'));
  const log = join(dir, 'log');
  for (const [name, content] of Object.entries(names)) writeFileSync(join(dir, name), content);
  const head = setup(dir);
  const r = spawnSync(
    join(here, '../scripts/publish.sh'),
    [...Object.keys(names), '--title', title, '--pr', '1', '--repo', 'owner/repo', ...(commit ? ['--commit', commit] : []), ...args],
    { cwd: dir, encoding: 'utf8', env: { ...process.env, PATH: `${join(here, 'bin')}:${process.env.PATH}`, LOG: log, ARTIFACTS: artifacts, UPLOAD: upload, GH_TOKEN: 'app', PR_COMMIT: head ?? SHA } },
  );
  const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : '');
  const sent = read(`${log}.artifact`);
  return { ...r, log: read(log), comment: read(`${log}.comment`), artifact: sent ? JSON.parse(sent) : null };
};

// GitHub shows a player only for a URL that is alone in its paragraph.
const PLAYER = /\n\nhttps:\/\/github.com\/user-attachments\/assets\/one\n\n/;

test('one artifact holds the captures, the player of the video and the transcript', () => {
  const r = publish({ 'a.png': 'x', 'b.webm': 'x', 'c.txt': '\u001b[31mred\u001b[0m\n~~~~~~\nexit=0\n' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.log, /artifacts\/Test%20Cart%20total%202%202 /);
  assert.equal(r.artifact.commit_oid, SHA);
  assert.match(r.artifact.body, /!\[a\]\(https:\/\/s3/);
  assert.match(r.artifact.body, PLAYER);
  assert.match(r.comment, PLAYER);
  assert.match(r.artifact.body, /~~~~~~text\nred\n\u200b~~~~~~\nexit=0/);
  assert.match(r.artifact.body, /<!-- claude-reply -->/);
  assert.equal(r.log.match(/^aws /gm).length, 1);
  assert.match(r.stdout, /^ARTIFACT https:\/\/github.com\/owner\/repo\/pull\/1\/artifacts\/7$/m);
  assert.match(r.comment, /artifacts\/7\)/);
});

for (const error of ['Not Found (HTTP 404)', 'Forbidden (HTTP 403)', 'throttled (HTTP 429)', 'down (HTTP 503)'])
  test(`without artifacts, the comment carries all the evidence: ${error}`, () => {
    const r = publish({ 'a.png': 'x', 'c.txt': 'exit=0\n' }, { artifacts: error });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^ARTIFACT none$/m);
    assert.match(r.stdout, /^COMMENT https/m);
    assert.equal(r.log.match(/^aws /gm).length, 2);
    assert.match(r.comment, /!\[a\]\(https:\/\/s3/);
    assert.match(r.comment, /\[c — transcript\]\(https:\/\/s3/);
    assert.doesNotMatch(r.comment, /Artifacts tab/);
  });

test('--no-artifact does not call the artifacts API', () => {
  const r = publish({ 'a.png': 'x' }, { args: ['--no-artifact'] });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.artifact, null);
  assert.match(r.comment, /!\[a\]/);
});

test('a transcript alone uploads nothing', () => {
  const r = publish({ 'c.txt': 'exit=0\n' });
  assert.doesNotMatch(r.stdout, /^URL/m);
  assert.doesNotMatch(r.log, /^aws /m);
});

test('a new version edits the comment that links the artifact', () => {
  const r = publish({ 'a.png': 'x' }, { artifacts: 'updated' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^COMMENT .*issuecomment-5$/m);
  assert.doesNotMatch(r.log, /^gh pr comment/m);
});

test('a commit that is not in the PR is named, not linked', () => {
  const r = publish({ 'a.png': 'x' }, { commit: 'b'.repeat(40) });
  assert.equal(r.artifact.commit_oid, undefined);
  assert.match(r.artifact.body, /Tested on `bbbbbbbb`, not in this pull request/);
  assert.match(r.stderr, /push first/);
});

test('if GitHub refuses the video, it goes to MinIO and the artifact links to it', () => {
  const r = publish({ 'b.webm': 'x' }, { upload: 'refused' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /GitHub refused b\.webm/);
  assert.match(r.artifact.body, /\[▶ Recording: b\]\(https:\/\/s3/);
  assert.match(r.comment, /<video src="https:\/\/s3/);
});

test('without artifacts, the comment shows the player', () => {
  const r = publish({ 'b.webm': 'x' }, { artifacts: 'Not Found (HTTP 404)' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.comment, PLAYER);
  assert.equal(r.log.match(/uploads\.github\.com/g).length, 1);
});

test('--github puts an image on GitHub too', () => {
  const r = publish({ 'a.png': 'x' }, { args: ['--github'] });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.artifact.body, /!\[a\]\(https:\/\/github.com\/user-attachments\/assets\/one\)/);
  assert.doesNotMatch(r.log, /^aws /m);
});

test('--no-comment gives only the URL', () => {
  const r = publish({ 'a.png': 'x' }, { args: ['--no-comment'] });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^URL https/m);
  assert.doesNotMatch(r.log, /^gh /m);
});

test('--dry-run writes nothing', () => {
  const r = publish({ 'a.png': 'x', 'b.webm': 'x', 'c.txt': 'exit=0\n' }, { args: ['--dry-run'] });
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.log, /PUT|PATCH|POST|pr comment|^aws /m);
  assert.match(r.stdout, /DRY artifact "Test Cart total 2 2"/);
});

const checkout = ({ remote = 'git@github.com:owner/repo.git', dirty = false, pushed = true } = {}) => (dir) => {
  const git = (...a) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t', ...a], { encoding: 'utf8' }).trim();
  git('init', '-q');
  git('remote', 'add', 'origin', remote);
  writeFileSync(join(dir, 'tracked'), 'one');
  git('add', 'tracked');
  git('-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'one');
  if (dirty) writeFileSync(join(dir, 'tracked'), 'two');
  return pushed ? git('rev-parse', 'HEAD') : SHA;
};
const local = (options) => publish({ 'a.png': 'x' }, { commit: null, setup: checkout(options) });

test('with no --commit, the artifact names the HEAD of the checkout', () => {
  const r = local();
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.artifact.commit_oid, /^[0-9a-f]{40}$/);
  assert.match(r.artifact.body, new RegExp(`Tested on \`${r.artifact.commit_oid.slice(0, 8)}\`\\.`));
});

test('uncommitted changes show in the artifact', () => {
  assert.match(local({ dirty: true }).artifact.body, /Tested on `[0-9a-f]{8}`, with uncommitted changes\./);
});

test('a HEAD that is not pushed is not linked', () => {
  const r = local({ pushed: false });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.artifact.commit_oid, undefined);
  assert.match(r.artifact.body, /not in this pull request/);
});

test('the checkout of another repository gives no commit', () => {
  const r = local({ remote: 'git@github.com:owner/other.git' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.artifact.commit_oid, undefined);
  assert.doesNotMatch(r.artifact.body, /Tested on/);
});

test('the upload uses the name of the file, encoded', () => {
  const r = publish({ 'cart & total.webm': 'x' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.log, /assets\?name=cart%20%26%20total\.webm&content_type=video%2Fwebm&repository_id=42 /);
});
