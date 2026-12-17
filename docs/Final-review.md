# Release review · 16 December 2026

The release contains seven playable experiments and the underlying app. All checks use a synthetic account. The [demo guide](Experiments.md) gives a short path through each feature.

## What the walkthroughs changed

Three independent agent reviews used five fictional perspectives. These were usability walkthroughs. They provide hypotheses for research with consenting adults.

| Perspective | Where the experience got in the way | Change to try |
| --- | --- | --- |
| Looking now | A request to browse could feel like permission to contact someone. | Search for hosts, inspect a profile and go back. Select a recipient, review the draft and approve before sending. |
| Traveling for friendship | A friendly request could lead to a flirty invitation. | Set a friends-only boundary. Check the introduction and the suggested spots in that chat. |
| Planning a second date | Editing a time could leave a reply tied to the old suggestion. | Change the invitation to 9 PM. The reply follows the edit. Leaving chat preserves the draft. |
| Browsing with a partner | A canceled invite could still look pending. | Cancel the invite in chat. Check that it closes and that a one-sided pick produces no joint Tap. |
| Careful about privacy | Interruptions could hide a draft or blur the difference between a status and an unread count. | Keep typing during an arrival. Look for the new message in Inbox and check both indicators. |

## What we verified

| Check | Result |
| --- | --- |
| iPhone 17 Pro Max Simulator, iOS 26.5 | 256 checks, including first launch, Labs order, typed searches, recommendation refill, profile badges and joint Tap routing. |
| Conversations | 1,397 scripted simulations and 8,334 turns across 198 available contacts. Fresh sends, edited boundaries, stop requests, blocking and saved drafts have regression tests. |
| Time and travel | 1,860 shared windows across calendar boundaries and daylight saving transitions. New York time stayed consistent under Tokyo and Honolulu host time zones. Six cities and eight interests produced 48 travel paths. |
| Activity | 40 mixed arrivals and 260 unattended cycles. A normal-speed run delivered one Tap after 39.7 seconds and one message 59.5 seconds later. |
| Media | 200 fictional adults, 411 gallery entries, 822 render checks, 61 albums, five Higgsfield Heat clips and one sample video. The SQLite and browser fixtures agree across 19 views. |
| Recovery | An exclusive lock at launch preserved the existing session. Separate checks covered write contention, simulated disk-full retries, migration and clean installation. |
| Bundle | Both Simulator build paths use the same app icon. The Xcode Release build and Mac build check their signatures. The reinstall test compares the installed Web directory byte for byte. |

## Clean checkout

We launched `./setup.sh --ios` from a fresh Git clone in a directory with a space in its name. The normal launcher built, signed and opened the app on an iPhone 17 Pro Max Simulator. The separate reinstall check compared the installed Web directory byte for byte and checked the app icon. The checkout stayed clean. A separate media audit decoded all 1,155 frames in the six videos.

## Limits

The app simulates replies, search, placement, purchasing and account settings. Test runs verify state transitions and layout. They do not demonstrate a commercial lift, recipient comfort, model quality or exact parity with every version of Grindr. The research and product briefs describe how to evaluate those questions.

[Reproduce the checks](../SETUP.md) · [Process](How-this-was-built.md) · [Visual review](Visual-review.md) · [Research](Research.md)
