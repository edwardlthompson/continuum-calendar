import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// docs/NEWS_INBOX.md is append-only per the News Bot contract: a dated section
// may be appended to, but never re-created. Re-creating a heading splits one
// day across two blocks and silently duplicates its planning tasks.
const here = dirname(fileURLToPath(import.meta.url));
const inboxPath = resolve(here, "../../../docs/NEWS_INBOX.md");

const DATE_HEADING = /^## (\d{4}-\d{2}-\d{2})\s*$/;
const TASK_BULLET = /^- \[[ x]\] /;

function readInbox(): string[] {
  return readFileSync(inboxPath, "utf8").split(/\r?\n/);
}

function dateHeadings(lines: string[]): string[] {
  const seen: string[] = [];
  for (const line of lines) {
    const match = DATE_HEADING.exec(line);
    if (match) seen.push(match[1]);
  }
  return seen;
}

function taskBullets(lines: string[]): string[] {
  return lines.map((l) => l.trim()).filter((l) => TASK_BULLET.test(l));
}

describe("docs/NEWS_INBOX.md", () => {
  it("has no duplicated date heading", () => {
    const dates = dateHeadings(readInbox());
    const duplicates = dates.filter((d, i) => dates.indexOf(d) !== i);
    expect([...new Set(duplicates)]).toEqual([]);
  });

  it("has no duplicated planning task bullet", () => {
    const tasks = taskBullets(readInbox());
    const duplicates = tasks.filter((t, i) => tasks.indexOf(t) !== i);
    expect([...new Set(duplicates)]).toEqual([]);
  });

  it("gives every task a label, a priority and a source link", () => {
    const offenders = taskBullets(readInbox()).filter((line) => {
      const hasLabel = /Label:\s*`?\[(AGENT|HUMAN)[A-Z\[\]]*\]/.test(line);
      const hasPriority = /Priority:\s*P[123]/.test(line);
      const hasLink = /https?:\/\//.test(line);
      return !(hasLabel && hasPriority && hasLink);
    });
    expect(offenders).toEqual([]);
  });
});
