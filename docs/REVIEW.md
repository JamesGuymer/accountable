# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

The spec is `docs/spec.md` and the area files in `docs/specs/`. Read `docs/spec.md`, then the area file for every part of the product that the change touches, whether or not the change edits that file.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches the spec and plan.md:** the change does what those documents say, with nothing missing and nothing extra.
- **Code the spec doesn't describe:** flag any code that does something the spec doesn't describe, so that one of the two is corrected. Search every area file before you flag it.
- **Follows the standards:** the code in the change keeps to `docs/STANDARDS.md`.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data, breaks a rule in AGENTS.md or adds behavior that the spec doesn't describe.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.
