import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const configPath = fileURLToPath(new URL('../../src-tauri/tauri.conf.json', import.meta.url));
const config = JSON.parse(readFileSync(configPath, 'utf8')) as {
  app: { security: { csp: string | null } };
};

function parseCsp(csp: string): Map<string, string[]> {
  const directives = new Map<string, string[]>();
  for (const part of csp.split(';')) {
    const tokens = part.trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;
    const [name, ...sources] = tokens;
    directives.set(name, sources);
  }
  return directives;
}

describe('tauri content security policy', () => {
  const csp = config.app.security.csp;

  it('is set (not null) so the webview is not unrestricted', () => {
    assert.equal(typeof csp, 'string');
  });

  const directives = parseCsp(csp ?? '');

  it('restricts scripts to the bundled app only (no inline or eval)', () => {
    assert.deepEqual(directives.get('script-src'), ["'self'"]);
    assert.equal(directives.get('default-src')?.includes("'unsafe-eval'"), false);
  });

  it('forbids embedded frames and plugin objects', () => {
    assert.deepEqual(directives.get('frame-src'), ["'none'"]);
    assert.deepEqual(directives.get('object-src'), ["'none'"]);
    assert.deepEqual(directives.get('base-uri'), ["'self'"]);
    assert.deepEqual(directives.get('form-action'), ["'none'"]);
  });

  it('allows Tauri IPC and HTTPS network access required by sync and ICS/CalDAV', () => {
    const connect = directives.get('connect-src') ?? [];
    assert.ok(connect.includes('ipc:'));
    assert.ok(connect.includes('http://ipc.localhost'));
    assert.ok(connect.includes('https:'));
  });

  it('does not allow wildcard scripts or plain-http connections', () => {
    const connect = directives.get('connect-src') ?? [];
    assert.equal(connect.includes('*'), false);
    assert.equal(directives.get('script-src')?.includes('*'), false);
  });
});
