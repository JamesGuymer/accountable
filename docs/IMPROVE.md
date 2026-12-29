# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. The stages often have a session each, so read the branch's commits and the earlier sessions too. Claude Code keeps its sessions in `~/.claude/projects/`. Add the review's findings to `docs/STATUS.md`.
2. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead. The findings in `docs/STATUS.md` show whether an earlier change had the same mistake.
3. Try out a new check before relying on it. See it fail on the mistake before you fix the mistake, run it against an earlier change to look for false alarms, and make sure that it can work on GitHub's runner.
4. Remove anything out of date.
5. Improve this file, so that the next round makes a better change. Keep this as the last step.
