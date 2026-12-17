# How we built Grindr Playground

The test for this build was whether someone could start with a glance at a grid tile, move through a profile and end up in a conversation that still made sense. We used AI-assisted coding to reconstruct visible interactions. We had no access to Grindr’s source code, accounts database or ranking models.

The [illustrated product briefs](prds/README.md) show what each feature does, why we chose it and how to evaluate it.

## 1. Follow the interactions

We walked the app through iPhone Mirroring, then compared screenshots and motion references with the same screens in Simulator. We traced how a person moves from Browse to a profile, a Tap, a message and a return to the grid. We also checked the less visible paths through filters, edit fields, account settings, albums, Right Now and Edge.

A few corrections show what the comparisons caught.

| Observation | Change in the prototype |
| --- | --- |
| A profile photo advances vertically. The controls sit halfway up the right edge. | Swipe the photo to advance its bar. Scroll the details separately. Keep the album and Insights actions in the rail. |
| A compact profile summary carries fewer fields than the full profile. | Keep height, weight and body type beside the ruler, separated by pipes. Move the rest into icon-led sections. |
| The profile Tap and the activity icon have different artwork. | Give the profile a filled, moving flame and a send sequence. Keep the activity silhouette in the tab bar. |
| An inactive filter can remember a value. | Store a remembered range separately from the active query. The editor takes one relationship status. Browse accepts several. |
| A conversation has a direction and a history. | Keep sent messages yellow on the right and replies blue on the left, with compact corners, tails and receipts. Link the last-chat badge to that thread. |
| For You lets people write without leaving a recommendation. | Dim the profile on focus. Save the message to that person, then advance to another badged profile. Check that a delayed reply stays in the right thread. |
| Right Now can start immediately. | Keep the active state, timer and exit visible in the local simulation. A demo post never leaves the app. |

## 2. Build one fictional neighborhood

The cast contains 200 adults, including the local owner. Each profile has a stable ID, a gallery and its own preferences. The grid, filters, map, inbox, media previews and experiments read those records. A change of neighborhood reassigns IDs to distance slots and reorders the grid. Chats and blocks follow people across all 14 location choices.

OpenAI image generation produced the fictional portrait pairs. Higgsfield generated five vertical Heat videos of about eight seconds each. We kept the clips and matched gallery stills to their subjects. A sixth video sits in the fictional owner’s library. The finished media ships with the app.

Small portraits looked fine in Browse and blurred when opened. We replaced 350 low-resolution frames and refreshed related shots with the same fictional person. All 411 photos now start at 1,024 pixels tall or more. Each Heat gallery includes a frame from its video. We replayed the upgrade with all 411 old image references, including quoted photos, to check that chats kept the right person.

We chose Bedford Avenue and North 7th Street in Williamsburg as a fictional origin. We bundled New York streets and parks and drew the activity overlays separately. No device location is requested. [Asset notes](Assets.md) cover the photos, map and motion work.

## 3. Make each experiment answer a question

The [research](Research.md) informed seven working experiments. We kept one baseline and added a Labs switch for each idea. The first launch points to the flask. A short pulse helps someone find a feature in context. Baseline restores paused filters, ends an active pair and keeps conversations.

| Decision | Why it matters |
| --- | --- |
| Put Heat in ordinary Browse and attach a labeled still to a reply. | Someone can react to a particular moment and keep talking after leaving the clip. |
| Explain Their Type with the fields that matched. | Eligibility alone does not mean someone has shown interest. |
| Keep Same Page out of first contact. | After eight messages with three each way, a shared choice can help people ask what comes next. Sending clears the prompt and moves a private reminder to the profile. |
| Separate Wingman search from sending. | Reading a profile should leave the shortlist intact. An introduction goes only to the people the user approves. |
| Start Later with private times. | Finding an overlap takes fewer steps. A changed time or a decline needs a different reply. |
| Offer places inside Worth the Trip conversations. | Someone can choose a public spot without disclosing an itinerary. |
| Put Tap Together invitations in chat. | Partners can accept or decline in the place they already talk. The double flame marks a successful joint Tap. |

## 4. Organize the implementation

We reviewed Grindr’s [ViewConfigurable source](https://github.com/grindrllc/view-configurable), [component design article](https://www.grindr.com/blog/viewconfigurable---a-better-way-to-build-swiftui-components) and [command-line preview workflow](https://www.grindr.com/blog/claude-cant-see-xcode-previews----heres-how-we-fixed-it). We also looked at engineers’ personal projects, including [Kyle Genoe’s fixture helper](https://github.com/kgenoe/arch) and [Daniel Ordóñez’s testing example](https://github.com/daordonez11/TDDdataProcessing). Personal projects give clues about individual practice. They cannot establish a team standard.

We separated the Swift host, reusable WebKit controls, feature modules, conversation rules and SQLite fixtures. Each person has one stable ID. The app stores changes to the cast alongside local edits, keeping generated records out of routine writes. The same three-recipient action went from four writes totaling 1,026,783 characters to one of 28,812. This measures serialized data, not runtime speed.

## 5. Check what a reviewer will experience

We ran the normal app and a disposable test target in Xcode’s iPhone 17 Pro Max Simulator. Screenshots caught soft portraits, a sheet that moved on every selection, album placeholders and a crowded profile composer. A clean installation caught the missing Home Screen artwork. Both iPhone build paths now compile the same icon catalog.

The final code review checked transitions between features. A custom message or an invitation now clears a pending Same Page card. An edited friendship boundary takes precedence over an earlier suggestion. A stop message cancels pending replies immediately. We also locked the test database during launch to check that the app waits for the existing session instead of creating a replacement.

The [review results](Final-review.md) distinguish automated checks from human evidence. The [visual audit](Visual-review.md) identifies approximations. Only the synthetic Simulator screens appear in the [illustrated briefs](prds/README.md).
