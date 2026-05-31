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

const args = process.argv.slice(2);
const json = args.includes("--json");
const positional = args.filter((arg) => arg !== "--json");
const [command, target] = positional;

function help() {
  return `Maintainer Kit

Usage:
  node src/cli.js demo
  node src/cli.js issue <file> [--json]
  node src/cli.js pr <file> [--json]
  node src/cli.js release <file> [--json]
  node src/cli.js doctor <repo-path> [--json]
  node src/cli.js onboard <repo-path> [--json]

Short alias after npm link:
  mk issue examples/issue-bug.md
`;
}

function outputResult(result, formatter) {
  return json ? JSON.stringify(result, null, 2) : formatter(result);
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
      output = outputResult(analyzeIssue(readTextFile(target)), formatIssueReport);
      break;
    case "pr":
      output = outputResult(analyzePullRequest(readTextFile(target)), formatPullRequestReport);
      break;
    case "release":
      output = outputResult(draftReleaseNotes(readTextFile(target)), formatReleaseNotes);
      break;
    case "doctor":
      output = outputResult(doctorRepository(repoPath(target)), formatDoctor);
      break;
    case "onboard":
      output = outputResult(buildOnboardingGuide(repoPath(target)), formatOnboarding);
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
