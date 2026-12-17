# Local setup

Open the project folder in Claude Code or another coding agent on a Mac. Xcode supplies the iPhone Simulator. If starting from a link, first run these commands in a folder where you keep projects.

```sh
git clone https://github.com/sirotterj/grindr-playground.git
cd grindr-playground
./setup.sh --ios
```

If the agent already has the repository open, give it this request.

> Read README.md, AGENTS.md and SETUP.md. Explain the seven working use cases. Run ./setup.sh --ios and confirm the demo opens to Browse. Point out Labs at the top right and walk me through Same Page and Later. Preserve my session.

## Requirements

Use a Mac with full Xcode selected, an installed iOS 17 or newer iPhone Simulator runtime, and Python 3.9 or newer. The scripts call `xcrun`, Swift and the system frameworks. Node 18 or newer is only needed for the logic tests. The included SQLite seed, web snapshot, photos, video and map are complete. The app needs no external drive or separate media archive. The OpenAI portraits and Higgsfield Heat videos are already bundled. Launch needs no account, network, package install or API key.

### If the Simulator doesn’t open

1. Run `xcrun --sdk iphonesimulator --show-sdk-path` and `xcrun simctl list devices available`. If the SDK is missing, open full Xcode to finish first-run setup. When Xcode is installed at its default path, `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer ./setup.sh --ios` selects it for this launch only.
2. If no iPhone is listed, install an iOS runtime in Xcode Settings and add an iPhone in Devices and Simulators. The launcher prefers an already booted Pro Max or an iPhone 17 Pro Max and accepts other iPhones on iOS 17 or later.
3. If validation names a missing file, check that you have a full checkout including `Web/media/`. Run `python3 -B Tests/verify.py` to recheck it. All assets are ordinary Git files. No separate generation step is required.

### First launch

On first launch, tap the yellow tip or the flask at the top right of Browse to open Labs. Dismiss the hint with ×. The flask stays available on later launches. See [the demo paths](docs/Experiments.md).

| Command | Result |
| --- | --- |
| `./setup.sh --ios` | Check files, compile for the local Simulator, install and launch. This is the default. |
| `./setup.sh --mac` | Build and open a standalone Mac window. Its session is separate. |
| `./setup.sh --check` | Check SQLite, file references, source dimensions, both sizes of each photo, app state, conversations, experiments and recovery from interrupted saves. |
| `node Tests/activity-timing.cjs` | Run the foreground scheduler at normal speed in the Node test harness. Allow two minutes for one message and one Tap. |
| `./setup.sh --render-tests` | Run a separate iPhone test app with a fresh synthetic session. Inspect `build/TestReports/checks.txt` and its PNGs. Relaunch with `--ios` afterward. |
| `./setup.sh --reinstall-test` | Compile the release client. In a disposable Simulator install, verify a relaunch, uninstall, reinstall and compare data and assets. This leaves the normal demo untouched. |
| `./setup.sh --reseed` | After editing the fictional cast, regenerate the bundled SQLite file, web snapshot and image previews. Existing app sessions stay separate. |

**For a quiet walkthrough**, turn off **My Profile → Demo controls → Incoming activity**. It is on by default. Switching it back on starts a fresh 30–60 second countdown. Only the foreground app schedules arrivals.

**If saving is delayed**, keep the app open and free space on the Mac if storage is full. The native app holds the latest changes in memory and retries after 1, 2, 4, 8, 16 and then every 30 seconds. Wait for **Changes saved** before closing or reinstalling. An unsaved change can be lost if you force quit.

**If Restoring your demo appears**, the app is waiting for the existing database to open safely. It retries every two seconds without starting a blank session.

**If launch fails**, check `xcode-select -p` and `xcrun simctl list devices available`. Install an iPhone runtime through Xcode Settings → Components if none is present. The launcher favors a booted Pro Max. The reference run used an iPhone 17 Pro Max on iOS 26.5. The app also has a shared **Playground** scheme in `Playground.xcodeproj`. Choose an iPhone Simulator destination.

## Start again

To keep the installation and clear the fictional account, use **My Profile → Demo controls → Reset demo data**. This erases local edits. **Baseline** turns off experiments, ends any Tap Together invitation or link, clears Their Type and restores paused filters. Chats stay in place.

For a full reinstall, use **Delete App** on **Grindr Playground** inside Simulator, then run `./setup.sh --ios` from a fresh copy of the project. This also erases local edits. The app rebuilds from the included sources and copies the bundled seed on first launch. A normal update with `--ios` preserves the existing session. The Mac app has its own separate session.

For verification, prefer `./setup.sh --reinstall-test`. It gives a copy of the compiled app a random test identifier. It checks all files inside Web, changes only the test database, relaunches, then removes and reinstalls that test copy. It removes its temporary installation on exit.

## Where to make changes

| Area | Files |
| --- | --- |
| Native window, persistence and image decoder | `Native/Playground.swift`, `Native/SessionStore.swift`, `Native/Portraits.swift` |
| Authored people, galleries, attributes and experimental opt-ins | `Database/seed.py`, `cast.py`, `galleries.py`, `right_now.py`, `conversations.py`, `details.py`, `experiments.py` and `schema.sql` in that folder |
| Bundled, read-only starting state | `Web/data/demo.sqlite`, `seed.js`, `previews.js` and `nyc.js` in that folder |
| Components, navigation and session migrations | `Web/core/` |
| Baseline screens, toggles and new flows | `Web/features/`, `Web/features/experiments.js` and `Web/experiments/` |
| Reply behavior and persona rules | `Web/conversations/` |
| Visual styles and local inputs | `Web/styles/` and `Web/media/` |

Run the checks after changes. Keep generated data out of source formatters. Use the stable profile ID for every cross-screen reference. Keep device screenshots, real records, app container files and signing credentials out of the project. The SQLite session copy lives under Application Support in each installation. It is never an input to a build.
