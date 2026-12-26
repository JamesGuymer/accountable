The build has not yet started. `docs/intent.md` and `docs/spec.md` are agreed, and the layout is approved: `docs/mockups/4-day-book-board.html`, described under "Layout" in the spec. `docs/plan.md` is agreed, with the spec IDs each phase and test covers. Next: build it, starting with Phase 1.

If the repo is in a Dropbox folder on a Mac, Dropbox should ignore the installed libraries and the database. If one of these folders is deleted, create it again and run this from the repo's root:

```sh
xattr -w 'com.apple.fileprovider.ignore#P' 1 node_modules frontend/node_modules .venv backend/data
```
