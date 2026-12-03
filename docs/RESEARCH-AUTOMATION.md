# Research automation

## Current implementation

- Scheduled every day at 07:17 KST (22:17 UTC on the previous date).
- GitHub Actions can also be run manually. The account must be authorized on GitHub.
- Collects public release metadata for OpenAI Codex, Claude Code and Gemini CLI, and recent arXiv paper metadata on prompting and agent evaluation.
- No LLM or search API keys, no paid AI calls, no automatic additions to the published library.
- The output is a JSON artifact and a public latest report in the isolated `research-reports` branch. The Pages UI fetches this report and the public Actions run history.
- Partial source errors are recorded. If all sources fail, the workflow fails rather than replacing the last successful report.
- Review source content before creating prompt candidates. A release title or research paper title alone is not evidence of a prompt's effectiveness.
- The runner only writes the report branch, never main. Repository Actions settings must permit the workflow's requested contents write access. No force pushes.
- Schedule delays, GitHub rate limits and 60-day inactivity suspension may apply. Public reports and candidate issues must not contain private information.
- To stop automatic runs, disable Research source monitor in the repository Actions UI.

## Manual publishing

Write or export a reviewed candidate from the Workshop. Add Markdown under `knowledge/<room>/`, run `python3 scripts/build-catalog.py`, and commit the Markdown and both catalogs together. Run `python3 scripts/build-catalog.py --check` first. Review and publish through a PR as appropriate. Browser local drafts are not GitHub commits.

## Planned

An authenticated execution API or local AI worker, semantic deduplication, source-grounded AI candidate generation, and controlled model A/B experiments remain future work. API access must be configured separately with explicit budget and credentials held outside the public site.
