import { describe, expect, it } from "vitest";
import boardText from "../../../BUILD_PLAN.md?raw";

// News Bot contract rule (b): exactly one section, heading exactly
// "## News Bot to-dos" with no date. A dated heading drifts from the
// canonical form and makes "append to the first section" detection
// ambiguous for the next sweep.
const NEWS_BOT_HEADING = /^## News Bot to-dos.*$/;
const CANONICAL_HEADING = /^## News Bot to-dos$/;
const ROW = /^- \[[ x]\] .*/;

function headings(): string[] {
  return boardText
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => NEWS_BOT_HEADING.test(l));
}

function newsBotSectionRows(): string[] {
  const lines = boardText.split(/\r?\n/);
  const start = lines.findIndex((l) => NEWS_BOT_HEADING.test(l));
  if (start < 0) return [];
  const archive = lines.findIndex((l, i) => i > start && /^## Archive\s*$/.test(l));
  const end = archive > start ? archive : lines.length;
  return lines.slice(start + 1, end).filter((l) => ROW.test(l.trim()));
}

describe("BUILD_PLAN.md News Bot section", () => {
  it("has exactly one News Bot heading", () => {
    expect(headings()).toHaveLength(1);
  });

  it("uses the canonical undated heading '## News Bot to-dos'", () => {
    expect(headings()[0]?.trim()).toMatch(CANONICAL_HEADING);
  });

  it("sits above '## Archive'", () => {
    const lines = boardText.split(/\r?\n/);
    const news = lines.findIndex((l) => NEWS_BOT_HEADING.test(l));
    const archive = lines.findIndex((l) => /^## Archive\s*$/.test(l));
    expect(news).toBeGreaterThanOrEqual(0);
    expect(news).toBeLessThan(archive);
  });

  it("gives every News Bot row the Label · Priority · source format", () => {
    const offenders = newsBotSectionRows().filter((row) => {
      const hasLabel = /Label:\s*`?\[(AGENT|HUMAN)/.test(row);
      const hasPriority = /Priority:\s*P[123]/.test(row);
      const hasSeparator = / · /.test(row);
      const hasLink = /https?:\/\//.test(row);
      return !(hasLabel && hasPriority && hasSeparator && hasLink);
    });
    expect(offenders).toEqual([]);
  });
});
