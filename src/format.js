function bulletList(items) {
  if (!items.length) return "- None";
  return items.map((item) => `- ${item}`).join("\n");
}

export function formatIssueReport(report) {
  return `## Triage Summary

Suggested labels: ${report.labels.join(", ")}
Priority: ${report.priority}

What happened:
${report.summary}

Missing information:
${bulletList(report.missing)}

Next maintainer action:
${report.nextAction}`;
}

export function formatPullRequestReport(report) {
  return `## Pull Request Review Guide

Suggested labels: ${report.labels.join(", ")}
Risk level: ${report.risk}

Summary:
${report.summary}

Review checklist:
${bulletList(report.checklist)}`;
}

export function formatReleaseNotes(sections) {
  return `# Release Notes Draft

## Features
${bulletList(sections.features)}

## Fixes
${bulletList(sections.fixes)}

## Documentation
${bulletList(sections.docs)}

## Maintenance
${bulletList(sections.maintenance)}`;
}

export function formatDoctor(report) {
  const checks = report.checks.map(([name, ok]) => `- ${ok ? "[x]" : "[ ]"} ${name}`).join("\n");
  return `# Repository Health Report

Path: ${report.repoPath}
Score: ${report.score}/100

${checks}

Next step:
${report.score >= 80 ? "The repository is in good shape. Keep issues, releases, and docs active." : "Add the missing community and maintenance files first."}`;
}

export function formatOnboarding(guide) {
  return `# Contributor Onboarding

Project: ${guide.projectName}

## First Setup

\`\`\`sh
${guide.install}
${guide.test}
\`\`\`

## First Contribution Path

${bulletList(guide.firstTasks)}`;
}
