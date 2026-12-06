# Unity Wright MAS

A local desktop app for making **Unity 2D** games with a multi-agent system (MAS). You describe a
game idea; agents write the game design document, plan the work and build the game in Unity, while
you review the changes, playtest and give feedback.

The app is an Electron shell around [DeepSeek Harness (dsh)](https://github.com/deepseek-ai/deepseek-harness):
dsh is the agent runtime, and the MAS (Planner, Orchestrator, specialized agents) runs on top of it
as dsh plugins. Models are bring-your-own-key: any Anthropic- or OpenAI-compatible API.

> **Status:** early scaffold. `v0.0.0` only proves that the build, CI and release pipeline work
> and that the embedded dsh runtime starts.

## Install a release

Download the installer for your OS from
[Releases](https://github.com/MinhQuang02/unity-wright-mas/releases). Builds are **not code-signed**:

- **Windows** (`*-win-x64.exe`): SmartScreen shows "Windows protected your PC" → **More info** →
  **Run anyway**.
- **macOS** (`*-mac-arm64.dmg` for Apple Silicon, `*-mac-x64.dmg` for Intel): after dragging the
  app to Applications, macOS may say the app "is damaged". Clear the download quarantine flag:

  ```sh
  xattr -cr "/Applications/Unity Wright MAS.app"
  ```

## Development

Requirements: Node.js 24 (see `.nvmrc`) and pnpm via Corepack.

```sh
corepack enable
pnpm install
pnpm dev          # run the desktop app with hot reload
pnpm check        # lint + typecheck + test + build for every project (Nx)
pnpm e2e          # package the app and run the Playwright smoke test
pnpm format       # format everything with Prettier
```

### Repository layout

```
apps/desktop/          Electron app (electron-vite, React, Tailwind, shadcn/ui; electron-builder)
packages/
  contract/            zod schemas shared by the app, the dsh runtime and plugins
  dsh-runtime/         the pinned dsh runtime the app ships, plus helpers to locate and load it
  plugin-mas/          Planner/Orchestrator + Task DAG (dsh plugin)        [placeholder]
  plugin-context/      layered context assembly per agent (dsh plugin)      [placeholder]
  plugin-unity/        tools for driving the Unity Editor (dsh plugin)      [placeholder]
  plugin-checkpoint/   checkpoints in a shadow git repo (dsh plugin)        [placeholder]
  store/               SQLite for the MAS tables (better-sqlite3 + Drizzle) [placeholder]
profiles/mas-game/     dsh profile: dsh-base + this project's plugins       [placeholder]
unity/com.mas.tools/   Unity Editor package (C#), targets Unity 6.3 LTS     [placeholder]
```

## Contributing

`main` is protected: every change goes through a pull request and needs a green CI (`ci-ok` and
`pr-title`) before anyone can merge it. PRs are squash-merged, so the **PR title** must follow
[Conventional Commits](https://www.conventionalcommits.org/) (`feat: ...`, `fix: ...`,
`chore: ...`); it becomes the commit message and drives the changelog.

Releases are automated with [release-please](https://github.com/googleapis/release-please): merging
to `main` keeps a Release PR up to date; merging that Release PR tags `vX.Y.Z`, builds the Windows
and macOS installers and publishes the GitHub Release.

## License

[MIT](LICENSE)
