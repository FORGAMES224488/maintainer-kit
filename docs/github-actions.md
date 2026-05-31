# GitHub Actions Usage

Maintainer Kit can run in GitHub Actions to check repository health and prepare automation-friendly output.

## Repository Doctor

```yml
name: Maintainer Kit Doctor

on:
  pull_request:
  push:
    branches: [main]

jobs:
  doctor:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm install
      - run: node src/cli.js doctor .
```

## JSON Output

Use `--json` when another action, script, or dashboard needs structured data.

```sh
node src/cli.js doctor . --json
node src/cli.js issue examples/issue-bug.md --json
node src/cli.js pr examples/pull-request.md --json
node src/cli.js release examples/changelog-input.md --json
node src/cli.js onboard . --json
```

## Maintainer Notes

JSON output is intended for automation, but Maintainer Kit should keep markdown as the default because maintainers often paste output directly into issues, pull requests, and release drafts.
