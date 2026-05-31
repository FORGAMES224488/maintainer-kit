#!/usr/bin/env node

import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  analyzeIssue,
  analyzePullRequest,
  buildOnboardingGuide,
  doctorRepository,
  draftReleaseNotes
} from "./core.js";
import {
  formatDoctor,
  formatIssueReport,
  formatOnboarding,
  formatPullRequestReport,
  formatReleaseNotes
} from "./format.js";

const [, , command, target] = process.argv;

function help() {
  return `Maintainer Kit

Usage:
  node src/cli.js demo
  node src/cli.js issue <file>
  node src/cli.js pr <file>
  node src/cli.js release <file>
  node src/cli.js doctor <repo-path>
  node src/cli.js onboard <repo-path>

Short alias after npm link:
  mk issue examples/issue-bug.md
`;
}

function readTextFile(path) {
  if (!path || !existsSync(path) || !statSync(path).isFile()) {
    throw new Error(`File not found: ${path || "(missing)"}`);
  }
  return readFileSync(path, "utf8");
}

function repoPath(path) {
  return path || ".";
}

function runDemo() {
  const issue = readTextFile(join("examples", "issue-bug.md"));
  const pr = readTextFile(join("examples", "pull-request.md"));
  const release = readTextFile(join("examples", "changelog-input.md"));

  return [
    "# Maintainer Kit Demo",
    "",
    formatIssueReport(analyzeIssue(issue)),
    "",
    "---",
    "",
    formatPullRequestReport(analyzePullRequest(pr)),
    "",
    "---",
    "",
    formatReleaseNotes(draftReleaseNotes(release))
  ].join("\n");
}

try {
  let output = "";

  switch (command) {
    case "demo":
      output = runDemo();
      break;
    case "issue":
      output = formatIssueReport(analyzeIssue(readTextFile(target)));
      break;
    case "pr":
      output = formatPullRequestReport(analyzePullRequest(readTextFile(target)));
      break;
    case "release":
      output = formatReleaseNotes(draftReleaseNotes(readTextFile(target)));
      break;
    case "doctor":
      output = formatDoctor(doctorRepository(repoPath(target)));
      break;
    case "onboard":
      output = formatOnboarding(buildOnboardingGuide(repoPath(target)));
      break;
    case undefined:
    case "help":
    case "--help":
    case "-h":
      output = help();
      break;
    default:
      throw new Error(`Unknown command: ${command}\n\n${help()}`);
  }

  process.stdout.write(`${output}\n`);
} catch (error) {
  process.stderr.write(`Error: ${error.message}\n`);
  process.exitCode = 1;
}
