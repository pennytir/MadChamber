---
name: madchamber-file-issue
description: File a GitHub issue on pennytir/MadChamber for a bug, feature, or docs problem with the MadChamber extension, using its issue templates. Use when the user hits a bug or wants to request a change.
---

# MadChamber File Issue

File on `pennytir/MadChamber` with `gh` (preferred) or the `madchamber_file_issue` tool.

1. Classify: bug → `.github/ISSUE_TEMPLATE/bug_report.yml`,
   feature → `feature_request.yml`, docs/other → plain issue.
2. Gather evidence first: `gh --version`, extension version (`package.json`
   `version` in the installed copy), OpenChamber version, BMAD version,
   exact repro steps, expected vs actual, relevant log lines (no secrets,
   no tokens, no private paths beyond the failing relative path).
3. Call `madchamber_file_issue` with kind + title + the gathered details
   (it composes the template-shaped body), or run:

```sh
gh issue create --repo pennytir/MadChamber --title "<title>" --body "<body>"
```

4. Return the created issue URL. Confirm once before submitting anything
   outward-facing if the user has not already asked to file it.
   Bugs in BMAD itself go to bmad-code-org/BMAD-METHOD; bugs in OpenChamber
   host go to openchamber/openchamber — link instead of filing here.
