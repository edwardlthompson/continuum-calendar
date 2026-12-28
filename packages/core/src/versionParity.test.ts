import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// release-please-config.json lists these as the version-bearing files for the
// root package. The release workflow additionally gates on .template-version
// matching the v* tag, so all of them must move together in one commit.
const readAtRoot = (name: string): string =>
  readFileSync(fileURLToPath(new URL(`../../../${name}`, import.meta.url)), 'utf8');

// Single source of truth: .template-version. release-please bumps every file
// below in the release PR, so the test follows that file instead of a constant.
const RELEASE_VERSION = readAtRoot('.template-version').trim();
const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('release version parity', () => {
  it('template version is a semver string', () => {
    expect(RELEASE_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });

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
    expect(readAtRoot('CITATION.cff')).toMatch(new RegExp(`^version:\\s*${escapeRegExp(RELEASE_VERSION)}\\s*$`, 'm'));
  });

  it('sets .cursor-plugin/plugin.json version', () => {
    expect(JSON.parse(readAtRoot('.cursor-plugin/plugin.json')).version).toBe(RELEASE_VERSION);
  });
});
