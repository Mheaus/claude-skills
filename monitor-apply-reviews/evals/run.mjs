#!/usr/bin/env node
// Compare the decisions of the skill with the expected ones. Each case starts one `claude -p` run,
// which uses the quota of the account.
//   node run.mjs [skills directory]   (default: this repository)
//   MODEL=<model>  CASE=<text of the case name>
import { execFile } from 'node:child_process';
import { isDeepStrictEqual, promisify } from 'node:util';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { cases } from './cases.mjs';

const root = resolve(process.argv[2] ?? join(import.meta.dirname, '../..'));
const wanted = cases.filter((c) => c.name.includes(process.env.CASE ?? ''));

const prompt = (c) => `Read ${root}/monitor-apply-reviews/SKILL.md and the files it tells you to read for this situation.
Do not read reference.local.md. Do not run anything. You follow this skill on pull request 1 of owner/repo.

The time is ${c.now}. pr-signals.sh printed:
${c.signals.join('\n')}

Facts you already checked: ${c.facts}

What do you do now? Answer with one JSON object only:
{"green": boolean,            // all seven conditions hold now
 "ask_again": [logins],       // reviewers you ask for a review at this moment
 "fix_check": [check names],  // failing checks you must work on
 "ask_user": boolean,         // the loop stops for a decision of the user
 "why": "one sentence"}`;

const decide = async (c) => {
  const args = ['-p', prompt(c), '--tools', 'Read', '--allowedTools', 'Read', '--add-dir', root, '--no-session-persistence', '--strict-mcp-config'];
  if (process.env.MODEL) args.push('--model', process.env.MODEL);
  const child = promisify(execFile)('claude', args, { cwd: tmpdir(), timeout: 170_000 });
  child.child.stdin.end();
  const { stdout } = await child;
  return JSON.parse(stdout.slice(stdout.indexOf('{'), stdout.lastIndexOf('}') + 1));
};

const results = await Promise.all(wanted.map(async (c) => {
  try {
    const { why, ...got } = await decide(c);
    const wrong = Object.keys(c.expect).filter((k) => !isDeepStrictEqual(got[k], c.expect[k]));
    return { ok: wrong.length === 0, line: `${c.name}${wrong.map((k) => `\n      ${k}: ${JSON.stringify(got[k])}, expected ${JSON.stringify(c.expect[k])}`).join('')}${wrong.length ? `\n      why: ${why}` : ''}` };
  } catch (error) {
    return { ok: false, line: `${c.name}\n      no answer: ${String(error.message).slice(-200)}` };
  }
}));
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'}  ${r.line}`);
console.log(`${results.filter((r) => r.ok).length}/${results.length}`);
process.exitCode = results.every((r) => r.ok) ? 0 : 1;
