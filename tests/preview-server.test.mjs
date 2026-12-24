import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

test('npm preview serves stylesheets as CSS with nosniff enabled', { timeout: 10000 }, async t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'mdc-serve-'));
  const server = fileURLToPath(new URL('../scripts/serve.mjs', import.meta.url));
  fs.mkdirSync(path.join(cwd, 'dist', 'assets'), { recursive: true });
  fs.writeFileSync(path.join(cwd, 'dist', 'assets', 'page.css'), 'body{color:green}');
  const child = spawn(process.execPath, [server], { cwd, env: { ...process.env, PORT: '0' } });
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) {
      const stopped = once(child, 'exit');
      child.kill();
      await stopped;
    }
    fs.rmSync(cwd, { force: true, recursive: true });
  });
  const [line] = await once(child.stdout, 'data', { signal: t.signal });
  const url = String(line).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
  assert.ok(url);
  for (const method of ['GET', 'HEAD']) {
    const response = await fetch(url + '/assets/page.css', { method });
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /^text\/css\b/);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(await response.text(), method === 'GET' ? 'body{color:green}' : '');
  }
});
