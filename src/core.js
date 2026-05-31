import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const LABEL_RULES = [
  ["bug", ["crash", "error", "broken", "bug", "fails", "failure", "not working", "exception"]],
  ["feature", ["feature", "request", "add", "support", "enhancement", "proposal"]],
  ["documentation", ["docs", "documentation", "readme", "guide", "tutorial"]],
  ["security", ["security", "vulnerability", "xss", "csrf", "token", "secret", "password"]],
  ["performance", ["slow", "timeout", "memory", "cpu", "performance", "latency"]],
  ["good-first-issue", ["beginner", "simple", "typo", "small", "easy"]]
];

const RISK_RULES = [
  ["high", ["auth", "payment", "database", "migration", "security", "delete", "permission", "token"]],
  ["medium", ["api", "config", "cache", "build", "dependency", "release"]],
  ["low", ["docs", "readme", "typo", "comment", "example"]]
];

function lower(text) {
  return text.toLowerCase();
}

function firstUsefulLine(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line && !line.startsWith("#") && !line.startsWith("-")) || "No clear summary found.";
}

function includesAny(text, words) {
  const value = lower(text);
  return words.some((word) => value.includes(word));
}

function suggestedLabels(text) {
  const labels = LABEL_RULES.filter(([, words]) => includesAny(text, words)).map(([label]) => label);
  if (!labels.length) labels.push("needs-triage");
  if (!includesAny(text, ["steps", "reproduce", "reproduction"])) labels.push("needs-reproduction");
  return [...new Set(labels)];
}

function priority(text) {
  const value = lower(text);
  if (includesAny(value, ["security", "data loss", "crash", "production", "urgent", "blocked"])) return "high";
  if (includesAny(value, ["slow", "broken", "regression", "important"])) return "medium";
  return "low";
}

function missingIssueInfo(text) {
  const checks = [
    ["Expected behavior", ["expected"]],
    ["Actual behavior", ["actual", "happened"]],
    ["Reproduction steps", ["steps", "reproduce", "reproduction"]],
    ["Environment details", ["version", "os", "browser", "node", "environment"]],
    ["Logs or screenshots", ["log", "screenshot", "trace", "error message"]]
  ];

  return checks.filter(([, words]) => !includesAny(text, words)).map(([label]) => label);
}

export function analyzeIssue(text) {
  const labels = suggestedLabels(text);
  const missing = missingIssueInfo(text);
  const level = priority(text);
  const nextAction = missing.length
    ? `Ask for ${missing.slice(0, 2).join(" and ").toLowerCase()} before investigation.`
    : level === "high"
      ? "Confirm impact, reproduce quickly, and prioritize maintainer review."
      : "Confirm scope and decide whether this is ready for implementation.";

  return {
    summary: firstUsefulLine(text),
    labels,
    priority: level,
    missing,
    nextAction
  };
}

function riskLevel(text) {
  for (const [risk, words] of RISK_RULES) {
    if (includesAny(text, words)) return risk;
  }
  return "medium";
}

export function analyzePullRequest(text) {
  const risk = riskLevel(text);
  const labels = suggestedLabels(text).filter((label) => label !== "needs-reproduction");
  const checklist = [
    "Confirm the PR description explains the user-facing change.",
    "Check whether tests or screenshots are included.",
    "Review edge cases and failure states.",
    "Confirm documentation is updated when behavior changes."
  ];

  if (risk === "high") {
    checklist.unshift("Request a maintainer review before merge.");
    checklist.push("Check rollback or migration safety.");
  }

  return {
    summary: firstUsefulLine(text),
    labels: [...new Set(labels.length ? labels : ["needs-review"])],
    risk,
    checklist
  };
}

export function draftReleaseNotes(text) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*]\s*/, "").trim())
    .filter(Boolean);

  const sections = {
    features: [],
    fixes: [],
    docs: [],
    maintenance: []
  };

  for (const line of lines) {
    const value = lower(line);
    if (includesAny(value, ["fix", "bug", "crash", "error"])) sections.fixes.push(line);
    else if (includesAny(value, ["doc", "readme", "guide"])) sections.docs.push(line);
    else if (includesAny(value, ["test", "refactor", "dependency", "ci", "build"])) sections.maintenance.push(line);
    else sections.features.push(line);
  }

  return sections;
}

function hasAny(repoPath, names) {
  return names.some((name) => existsSync(join(repoPath, name)));
}

function listFiles(repoPath) {
  if (!existsSync(repoPath) || !statSync(repoPath).isDirectory()) return [];
  return readdirSync(repoPath);
}

export function doctorRepository(repoPath) {
  const files = listFiles(repoPath);
  const checks = [
    ["README", hasAny(repoPath, ["README.md", "readme.md"])],
    ["License", hasAny(repoPath, ["LICENSE", "LICENSE.md"])],
    ["Contributing guide", hasAny(repoPath, ["CONTRIBUTING.md"])],
    ["Code of conduct", hasAny(repoPath, ["CODE_OF_CONDUCT.md"])],
    ["Security policy", hasAny(repoPath, ["SECURITY.md"])],
    ["Changelog", hasAny(repoPath, ["CHANGELOG.md"])],
    ["Package metadata", hasAny(repoPath, ["package.json", "pyproject.toml", "Cargo.toml", "go.mod"])],
    ["GitHub issue templates", existsSync(join(repoPath, ".github", "ISSUE_TEMPLATE"))],
    ["CI workflow", existsSync(join(repoPath, ".github", "workflows"))],
    ["Tests folder", hasAny(repoPath, ["test", "tests", "__tests__"])]
  ];

  const passed = checks.filter(([, ok]) => ok).length;
  return {
    repoPath,
    files,
    checks,
    score: Math.round((passed / checks.length) * 100)
  };
}

export function buildOnboardingGuide(repoPath) {
  let packageJson = null;
  const packagePath = join(repoPath, "package.json");
  if (existsSync(packagePath)) {
    try {
      packageJson = JSON.parse(readFileSync(packagePath, "utf8"));
    } catch {
      packageJson = null;
    }
  }

  return {
    projectName: packageJson?.name || repoPath.split(/[\\/]/).pop() || "this project",
    install: packageJson ? "npm install" : "Read the README for setup instructions.",
    test: packageJson?.scripts?.test ? "npm test" : "Look for test instructions in the README.",
    firstTasks: [
      "Read README.md and CONTRIBUTING.md.",
      "Run the project locally.",
      "Pick an issue labeled good-first-issue or documentation.",
      "Open a small pull request with a clear description."
    ]
  };
}
