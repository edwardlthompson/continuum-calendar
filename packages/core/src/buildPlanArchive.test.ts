import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const planPath = fileURLToPath(new URL('../../../BUILD_PLAN.md', import.meta.url));
const plan = readFileSync(planPath, 'utf8');
const lines = plan.split('\n');

// A completed row looks like `12. ✅ [AGENT] ...` (see BUILD_PLAN.md legend, line 9).
const completedRows = lines.filter((line) => /^\s*\d+\.\s+✅\s+\[/.test(line));

// Mirrors scripts/lib/build_plan_tally.py exactly: numbered (optionally `12a.`) or bulleted
// rows whose status is 🔲 / ❌ / 🔶 and whose owner is AGENT | AUTO | HUMAN | ADB.
// Table rows and other statuses are deliberately NOT counted — the tally block is
// produced by that script, so the test must use the same definition it does.
const openRows = lines.filter((line) =>
  /^(?:(?:\d+[a-z]?)\.|-)\s+(🔲|❌|🔶)\s+\[(AGENT|AUTO|HUMAN|ADB)\]/.test(line),
);

// Open work is staged in the "Staged work queue" section, ordered P1 -> P3.
const stagedStart = plan.indexOf('## Staged work queue');
const stagedEnd = plan.indexOf('## Security & Dependencies (P1)', stagedStart);
const stagedSection = plan.slice(stagedStart, stagedEnd);
const stagedRows = stagedSection
  .split('\n')
  .filter((line) => /^\s*\d+\.\s+(🔲|❌|🔶)\s+\[/.test(line));

describe('BUILD_PLAN.md staged work queue', () => {
  it('completed rows in staged section have verification notes', () => {
    const stagedCompletedRows = stagedSection
      .split('\n')
      .filter((line) => /^\s*\d+\.\s+✅\s+\[/.test(line));
    // Each completed row must contain "Verified" or "— Verified" indicating verification note
    for (const row of stagedCompletedRows) {
      expect(row).toMatch(/— Verified \d{4}-\d{2}-\d{2}/);
    }
  });

  it('stages the open News Bot TODOs instead of pausing them', () => {
    // When all staged work is resolved, zero open rows is valid.
    if (stagedRows.length > 0) {
      // Every staged row is open (🔲) or blocked (❌), never deferred.
      for (const row of stagedRows) expect(row).toMatch(/^\s*\d+\.\s+(🔲|❌)\s+\[/);
    }
  });

  it('orders staged rows by priority P1 -> P2 -> P3', () => {
    expect(stagedSection.indexOf('### P1')).toBeLessThan(stagedSection.indexOf('### P2'));
    expect(stagedSection.indexOf('### P2')).toBeLessThan(stagedSection.indexOf('### P3'));
  });

  it('does not duplicate items already listed in the plan or completed archive', () => {
    const titles = stagedRows.map((row) => row.replace(/^\s*\d+\.\s+\S+\s+\[[A-Z]+\](\[[A-Z]+\])?\s*/, ''));
    const unique = new Set(titles);
    expect(unique.size).toBe(titles.length);
    // These were carried/closed elsewhere and must not reappear as staged work.
    for (const phrase of ['codeql-action', 'node-version "22"', '9.9.4', '8.3.7', 'Photo Picker']) {
      expect(stagedRows.join('\n')).not.toContain(phrase);
    }
  });

  it('reports a tally consistent with the open rows', () => {
    const tally = /\*\*Remaining:\*\*.*?\*\*(\d+) open\*\*/.exec(plan);
    expect(tally).not.toBeNull();
    // The tally must equal the numbered open rows across BUILD_PLAN.md; if this drifts,
    // run `python scripts/lib/build_plan_tally.py --root .` instead of loosening the test.
    expect(Number(tally![1])).toBe(openRows.length);
  });
});

const archivePath = fileURLToPath(new URL('../../../COMPLETED_TASKS.md', import.meta.url));
const archive = readFileSync(archivePath, 'utf8');
const sectionHeading = '## News Bot + Installer cleanup (2026-12-24)';
const sectionStart = archive.indexOf(sectionHeading);
const afterHeading = archive.slice(sectionStart + sectionHeading.length);
const nextHeading = afterHeading.indexOf('\n## ');
const archiveSection =
  sectionStart === -1
    ? ''
    : archive.slice(
        sectionStart,
        nextHeading === -1 ? undefined : sectionStart + sectionHeading.length + nextHeading,
      );
const archiveRow = (n: number) =>
  archiveSection.split('\n').find((line) => line.startsWith(`${n}. `)) ?? '';

describe('COMPLETED_TASKS.md news bot + installer archive rows', () => {
  it('finds the archive section', () => {
    expect(sectionStart).not.toBe(-1);
  });

  it('row 5 keeps its label, priority, link and full sentence', () => {
    const row = archiveRow(5);
    expect(row).toContain('[AGENT][LOCAL]');
    expect(row).toContain('Priority: P2');
    expect(row).toContain('https://v2.tauri.app/release/tauri-runtime-wry/');
    expect(row).toContain('Audit plugins and custom-runtime code for pattern matches before bumping');
  });

  it('row 6 keeps its label, priority and link', () => {
    const row = archiveRow(6);
    expect(row).toContain('[AGENT][LOCAL]');
    expect(row).toContain('Priority: P1');
    expect(row).toContain('https://github.com/github/codeql-action/security/advisories/GHSA-r4rr-x8p7-qv2x');
  });

  it('row 7 keeps its label, priority and link', () => {
    const row = archiveRow(7);
    expect(row).toContain('[AGENT][LOCAL]');
    expect(row).toContain('Priority: P1');
    expect(row).toContain('https://thehackernews.com/2026/12/attackers-run-malicious-code-in-gemini.html');
  });
});

describe('BUILD_PLAN.md installer section blockquote', () => {
  it('uses a single > on the line under the Installer heading', () => {
    const line = lines.find((l) => l.includes('Implementation of cross-platform installers'));
    expect(line?.startsWith('> ')).toBe(true);
  });
});
