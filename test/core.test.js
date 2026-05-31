import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { analyzeIssue, analyzePullRequest, draftReleaseNotes } from "../src/core.js";

test("issue analyzer detects bug and missing reproduction", () => {
  const result = analyzeIssue("The app crashes after upload. Version 1.0.");
  assert.equal(result.priority, "high");
  assert.ok(result.labels.includes("bug"));
  assert.ok(result.missing.includes("Reproduction steps"));
});

test("pull request analyzer detects high risk changes", () => {
  const result = analyzePullRequest("Updates auth token permissions and database migration.");
  assert.equal(result.risk, "high");
  assert.ok(result.checklist.some((item) => item.includes("maintainer review")));
});

test("release notes are grouped", () => {
  const result = draftReleaseNotes(`
    Add issue summary command
    Fix crash on empty changelog
    Update README usage
    Add CI test workflow
  `);
  assert.equal(result.features.length, 1);
  assert.equal(result.fixes.length, 1);
  assert.equal(result.docs.length, 1);
  assert.equal(result.maintenance.length, 1);
});

test("cli supports json output", () => {
  const output = execFileSync("node", ["src/cli.js", "issue", "examples/issue-bug.md", "--json"], {
    encoding: "utf8"
  });
  const parsed = JSON.parse(output);
  assert.equal(parsed.priority, "high");
  assert.ok(parsed.labels.includes("bug"));
});
