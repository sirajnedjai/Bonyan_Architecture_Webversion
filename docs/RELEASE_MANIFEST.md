# BONYAN Web V1 — proposed release manifest

**Draft only.** [WEB_V1_CANDIDATE_FILES.txt](WEB_V1_CANDIDATE_FILES.txt) is an automatically assembled candidate path list, not a file-by-file approved manifest. Review all pre-existing modified and untracked source, migrations and tests before staging. The current base commit is `a9fc4a114486eef43df1017a172efb9f633674b3`; the intended changes are not yet captured in a commit.

## Include after review

Application source and configuration templates under `backend/app`, `backend/bootstrap`, `backend/config`, `backend/database`, `backend/public`, `backend/resources`, `backend/routes`, `frontend/src` and `frontend/public`; configured feature tests; the four release documents and candidate list; `backend/composer.json`, `backend/composer.lock`, `frontend/package.json` and `frontend/package-lock.json`; required build/test configuration; and five storage placeholders. The candidate list has 745 paths, including the four newly added administrator support source/test files. Review the five untracked November 2026 migrations and previously untracked application files individually.

## Exclude or separately review

Exclude `audit-evidence`, local environment files, dependency directories, compiled output, runtime storage other than placeholders, generated caches and build-info files, logs, database dumps, synthetic fixtures, credentials and test secrets. The previously untracked `backend/tests/mysql`, `frontend/tests/e2e` and `frontend/vite.phase4.config.mjs` contain environment-specific test machinery and require separate review before inclusion. The archive excludes 180 previously tracked design-reference files and older documentation; those files remain in the parent Git tree, so the proposed commit tree will differ from the archive unless separately reviewed and changed.

Ten confirmed runtime or generated files have been removed from the Git index with local file state preserved, as authorized. These staged removals affect only the proposed next tree; they do not erase the existing parent commit or remote history. No application source changes have been staged and no commit or tag was created.

The targeted review counted three tracked non-placeholder session blobs, two tracked test-storage files, and three generated cache/build-info files in the reachable commit; the two generated Vite configuration outputs have also been untracked. Historical session blobs contain CSRF and authentication-session markers, and the accessible remote main points to that same commit. Limited pattern scans did not identify a specific exposed application key or private key; they are not a comprehensive secrets or private-data audit. `vite.config.ts` is explicitly selected by frontend scripts. History remediation and rotation require separate approval.

The pre-existing local state of the two test-storage files was preserved. Do not confuse removing a future tree entry with removing it from the existing reachable commit.

## Reproduction procedure to verify after review

1. Export the approved revision to a clean isolated directory; inspect its file list for runtime and sensitive data. Do not use the current active database.
2. Provision a fresh disposable database and restricted credentials. Configure an isolated application environment, a key, database-backed sessions, safe mail and the browser-facing `FRONTEND_URL`. Verify database identity and privileges before any migration.
3. In the clean backend, install the locked Composer dependencies with `composer install --no-interaction`, then run migrations only against the verified disposable database. Use the project's isolated PHPUnit settings for tests.
4. In the clean frontend, run `npm ci`, `npm test`, `npm run lint`, and `npm run build`. Record tool versions and results. An export of the proposed working-tree files installed locked Composer and npm dependencies from copied offline caches, built the frontend and passed targeted backend tests. This is not a clean checkout of an approved revision; its manifest still needs review.
5. Repeat the documented security, workflow and MariaDB checks against the candidate. Real deployment and any active-database migration require a separate reviewed plan.

## Proposed Git actions after explicit founder approval

Review the full diff and candidate path list, stage only the reviewed paths, inspect the staged tree and diff, create a release commit, and create an annotated `v1.0.0-rc1` tag on that exact commit. Push or publish only if separately authorized. Ten authorized removals are already staged; no application source is staged and no commit, tag or push has been performed.

After explicit authorization and after the staged tree has been independently checked for runtime and sensitive files, the proposed final commands are:

```bash
git --literal-pathspecs add --pathspec-from-file=docs/WEB_V1_CANDIDATE_FILES.txt
git diff --cached --check
git diff --cached --stat
git commit -m "Prepare BONYAN Web V1.0.0-RC1"
git tag -a v1.0.0-rc1 -m "BONYAN Web V1.0.0-RC1"
```
