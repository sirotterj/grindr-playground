# Working with Grindr Playground

Read [README.md](README.md) first. The [one-page summary](docs/Executive-summary.pdf) is the quickest overview for a reviewer. It explains the user problems, the seven experiments, and the measures behind them. [SETUP.md](SETUP.md) is the runbook. Use [the walkthrough](docs/Experiments.md) to demonstrate a feature and [the research](docs/Research.md) to explain its rationale.

## Run and verify

- For a launch request, work from a normal full checkout. On a Mac with full Xcode, an iOS 17+ iPhone Simulator and Python 3.9+, run `./setup.sh --ios` from this directory. A normal install preserves saved work. Confirm Browse opens and the flask is at the top right. The yellow hint appears on first launch.
- If launch fails, follow the troubleshooting steps in [SETUP.md](SETUP.md). Use the included seed and media as checked in. Never regenerate them just to start the app.
- Run `./setup.sh --check` with Node 18+ for data, behavior, persistence and image checks. Use `./setup.sh --render-tests` and `./setup.sh --reinstall-test` for separate Simulator targets. Read `build/TestReports/checks.txt`. Relaunch with `./setup.sh --ios`.
- The application is offline. Use the synthetic seed and the included media. Leave any live phone, real accounts, messages, purchases and settings alone. Do not reset a tester’s session as part of verification.

## Change the right source

| Work | Location |
| --- | --- |
| App lifecycle, SQLite and image decoding | `Native/` |
| Source of truth for the fictional cast and conversations | `Database/` |
| State, routes and shared controls | `Web/core/` |
| Core screens and Labs registry | `Web/features/`, especially `experiments.js` |
| Experiment flows and matching | `Web/experiments/` |
| Simulated replies and boundaries | `Web/conversations/` |
| Layout, motion and icon symbols | `Web/styles/` and `Web/index.html` |
| Bundled media, generated data and map | `Web/media/` and `Web/data/` |
| Test harnesses, verification and asset preparation | `Tests/` and `Tools/` |

Edit authored data in `Database/`. Run `./setup.sh --reseed` after changing the seed or gallery assignments. Check generated changes before staging. Keep each person’s ID stable across grid, photo, video, chat and maps. Keep permission to search separate from permission to send.

Keep the README and briefs limited to working features. Distinguish a proposed measure from a measured result. Exclude real screenshots, application containers, personal paths, credentials, build products and per-user Xcode settings from version control.
