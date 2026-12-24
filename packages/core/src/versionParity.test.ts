import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// release-please-config.json lists these as the version-bearing files for the
// root package. The release workflow additionally gates on .template-version
// matching the v* tag, so all of them must move together in one commit.
const readAtRoot = (name: string): string =>
  readFileSync(fileURLToPath(new URL(`../../../${name}`, import.meta.url)), 'utf8');

const RELEASE_VERSION = '2.2.0';

describe('release version parity', () => {
  it('sets .template-version to the release version', () => {
    expect(readAtRoot('.template-version').trim()).toBe(RELEASE_VERSION);
  });

  it('sets the release-please manifest version', () => {
    expect(JSON.parse(readAtRoot('.release-please-manifest.json'))['.']).toBe(RELEASE_VERSION);
  });

  it('sets TEMPLATE_INDEX.json template_version', () => {
    expect(JSON.parse(readAtRoot('TEMPLATE_INDEX.json')).template_version).toBe(RELEASE_VERSION);
  });

  it('sets CITATION.cff version', () => {
    expect(readAtRoot('CITATION.cff')).toMatch(/^version:\s*2\.2\.0\s*$/m);
  });

  it('sets .cursor-plugin/plugin.json version', () => {
    expect(JSON.parse(readAtRoot('.cursor-plugin/plugin.json')).version).toBe(RELEASE_VERSION);
  });
});
