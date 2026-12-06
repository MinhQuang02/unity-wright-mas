# Contributing

How to propose changes, name branches and commits, and ship releases in this repository.

## 1. Ground rules

- **Nobody pushes to `main` directly.** GitHub blocks it; every change goes through a pull request (PR).
- A PR **can only be merged when CI is green**: the `ci-ok` and `pr-title` checks must pass. No approval is required, so anyone can merge a green PR, but asking someone to take a look is still encouraged.
- **Exception:** a PR that changes `.github/` (workflows, Dependabot, CODEOWNERS), `pnpm-workspace.yaml` or `release-please-config.json` also needs an approval from a code owner (see `.github/CODEOWNERS`), because these files control CI/CD and release credentials.
- The repository only allows **squash merging**: each PR becomes exactly one commit on `main`, and **the PR title becomes that commit message**.
- Versions, the changelog and releases are **generated automatically from PR titles**. A wrong title means a wrong changelog.

## 2. Making a change

```sh
git switch main && git pull
git switch -c feat/short-description   # new branch from main
# ... make your changes ...
pnpm check                              # lint + typecheck + test + build; must pass before pushing
git push -u origin feat/short-description
```

Then open a PR into `main`, fill in the template (Summary, How to test, Checklist), wait for CI to go green, and merge. The branch is deleted automatically after the merge.

**Branch names:** `<type>/<short-description>`, lowercase, words joined with hyphens, e.g. `feat/task-dag-view`, `fix/dsh-startup-timeout`, `docs/setup-guide`. Once Jira is in use: `feat/<KEY>-123-short-description`.

## 3. PR titles and commit messages (Conventional Commits)

Format:

```
<type>(<scope>): <description>
```

- Write it **in English**. The description starts with a **lowercase** letter, uses the imperative mood (`add`, `fix`, `remove`, …) and has no trailing period.
- `scope` is optional and names the affected area: `desktop`, `contract`, `dsh-runtime`, `plugin-mas`, `plugin-unity`, `store`, `unity`, `ci`, `deps`, …

| Type       | Use it for                                   | Creates a release?                   |
| ---------- | -------------------------------------------- | ------------------------------------ |
| `feat`     | A new feature                                | Yes, bumps **minor** (0.1.0 → 0.2.0) |
| `fix`      | A bug fix                                    | Yes, bumps **patch** (0.1.0 → 0.1.1) |
| `perf`     | A performance improvement                    | Yes (patch)                          |
| `revert`   | Reverting an earlier commit                  | Yes                                  |
| `refactor` | Restructuring code without changing behavior | No                                   |
| `docs`     | Documentation only                           | No                                   |
| `test`     | Adding or fixing tests                       | No                                   |
| `build`    | Build system or dependencies                 | No                                   |
| `ci`       | GitHub Actions workflows                     | No                                   |
| `chore`    | Other maintenance                            | No                                   |
| `style`    | Formatting or whitespace, no logic change    | No                                   |

Good:

```
feat(desktop): add session list sidebar
fix(dsh-runtime): retry the handshake after a timeout
docs: add local setup guide
ci: cache the pnpm store on macOS runners
```

Bad: `Update code` (no type), `feat: Add sidebar` (uppercase description), `fixed bug` (not a valid type).

**Breaking changes:** add `!` after the type, e.g. `feat(contract)!: rename DesktopApi methods`. It must be in the **title**, because the PR description is not part of the squash commit.

> Commits inside your branch can be named freely, since only the PR title survives the squash. Following the same convention still keeps the branch history readable.

## 4. Releases

1. Whenever a `feat`, `fix` or `perf` lands on `main`, a bot opens or updates a PR named **`chore(main): release x.y.z`** with the new changelog and version.
2. To ship, **merge that PR** (its CI must be green too).
3. The bot then tags `vX.Y.Z`, builds the Windows x64, macOS arm64 and macOS x64 installers (about 10 minutes) and publishes them on the [Releases](https://github.com/MinhQuang02/unity-wright-mas/releases) page.

Do not create `v*` tags yourself (GitHub blocks it) and do not edit `CHANGELOG.md` by hand.

## 5. Local setup

- Node.js **24** (see `.nvmrc`). Run `corepack enable` once, then `pnpm install`.
- **Commit with your GitHub no-reply email**, since commit history is public. Find it in GitHub → Settings → Emails (tick "Keep my email addresses private"), then run `git config user.email "<id>+<username>@users.noreply.github.com"` in the repository.
- Use **pnpm** only; do not add packages with npm or yarn.
- Common commands: `pnpm dev` (run the app) · `pnpm check` (check everything) · `pnpm e2e` (package the app and run the smoke test) · `pnpm format`.
- On commit, a hook runs ESLint and Prettier on staged files. If it fails, fix the problem; **do not use `--no-verify`**.

## 6. Don'ts

- **Never commit** secrets, API keys, `.env` or `.pem` files, or personal information: this repository is public.
- Never commit Unity's `Library/`, `Temp/` or `Logs/` folders, or assets bought from the Unity Asset Store. Use only self-made or CC0 assets.
- **Do not upgrade `electron` or `@deepseek-ai/*` on their own.** Electron is pinned to a build that dsh supports, so it is only upgraded together with dsh.
- If a new package needs to run a build script, pnpm blocks it. Mention it in the PR so it can be reviewed and added to `allowBuilds` in `pnpm-workspace.yaml`.
- Do not force-push to or delete `main` (GitHub blocks both).
