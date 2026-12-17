# Grindr Playground

**Can a better first message lead to a real plan?** This independent [Ski Hacker House](https://hackerhouse.grindr.com/) prototype puts seven experiments inside a working recreation of Grindr’s Browse, profiles, maps and messaging. It runs locally in Apple’s iPhone Simulator. Every person and conversation is fictional.

[Executive summary (PDF)](docs/Executive-summary.pdf) · [Run the app](SETUP.md) · [Research](docs/Research.md) · [Product briefs](docs/prds/README.md) · [How it was built](docs/How-this-was-built.md) · [Test results](docs/Final-review.md)

<p align="center">
  <img src="docs/screens/first-launch.png" width="30%" alt="Browse on first launch with a tip pointing to the Labs flask" />
  <img src="docs/screens/match.png" width="30%" alt="Same Page reveals that both people want a date" />
  <img src="docs/screens/later.png" width="30%" alt="Later drafts an invitation for a time both people are free" />
</p>

## Ask an agent to launch it

Give an agent with access to this repository the following instruction on a Mac with Xcode, an iOS 17+ iPhone Simulator and Python 3.9+.

> Open https://github.com/sirotterj/grindr-playground and clone it if needed. Read AGENTS.md and SETUP.md. Run `./setup.sh --ios` from its root. Verify Browse opens in the iPhone Simulator. Show me the Labs flask at top right and walk me through Same Page and Later. Keep any existing demo session.

The launcher verifies the bundled data and media, compiles the app, boots an iPhone Simulator, installs the app and opens it. [Setup and troubleshooting](SETUP.md) covers the Mac build and automated checks.

## Why build the whole flow?

A photo can catch your eye without giving you anything to say. A good chat can stall because neither guy knows what the other wants. Even when both want to meet, finding a time can take another day of messages.

The prototype lets a reviewer follow one person through all three moments. A Heat reply quotes a labeled still from the clip in his chat. A shared choice gives either person a way to ask what happens next. A scheduling suggestion uses their overlapping availability. The same photos, history, filters and boundaries follow the person across screens.

The product question is whether people start more two-way conversations, make more plans and come back. Longer watch time or more automated messages alone cannot answer it. The [research notes](docs/Research.md) explain the evidence and what still needs testing with people.

## Try it in two minutes

On a Mac with Xcode and an iPhone Simulator runtime, open **Start Simulator.command** or run `./setup.sh --ios`. No account, API keys or media downloads are required. A coding agent can follow [AGENTS.md](AGENTS.md) and [SETUP.md](SETUP.md).

1. On Browse, tap the **Labs flask at the top right**. The first launch points to it. Tap a feature name to jump in, or flip a switch to see where it fits. Orange highlights mark the controls.
2. Switch on **Later**, then tap **Same Page**. In Inbox, choose **Pick** next to Milo. Use **See all** if needed. Choose **Go on a date** and **Be friends**. Save. Milo shares only the date.
3. Write your own message or edit the suggestion. Send it. The chat card disappears. Open Milo’s profile to see the private match just above My Tags.
4. In his chat, tap **Later**, choose tomorrow from **7 PM–9 PM**, then **Find a time**. Send the editable invitation and read his reply. The remaining hours stay private.
5. Return to Browse. In Labs, choose **Baseline** to hide the experiments and keep the conversation. **Reset demo data** in My Profile → Demo controls erases local edits.

## Seven use cases in Labs

The numbers follow the order in Labs. Each link opens its illustrated product brief.

| Labs | When someone wants to… | What the experiment does | What to measure |
| --- | --- | --- | --- |
| 01 | Start with something better than “hey” | [Heat](docs/prds/heat.pdf) adds an eight-second moment to a grid tile. Reply privately about the clip or send a Tap. | New chats with a human reply in 24 hours and seven-day return |
| 01 | Know where to start looking | [Their Type](docs/prds/their-type.pdf) shows who lists a matching age range and tribe, with the reason on each profile. | Replies and whether people understand the signal |
| 01 | Ask if a flirtation could be a date | [Same Page](docs/prds/same-page.pdf) reveals only choices two people share in an established chat. | Continued conversations and privacy comprehension |
| 02 | Find someone nearby in a spare minute | [Wingman](docs/prds/wingman.pdf) turns a request into a shortlist. Review the recipients and text before sending separate greetings. | Two-way chats per search and unwanted contact per recipient |
| 02 | Meet despite different schedules | [Later](docs/prds/later.pdf) finds a shared time and drafts a question in the existing chat. | Plans both people confirm |
| 03 | Meet people before a trip | [Worth the Trip](docs/prds/worth-the-trip.pdf) matches dates and interests, then offers local spots in chat. | Conversations that continue after arrival |
| 03 | Reach out with a partner | [Tap Together](docs/prds/tap-together.pdf) sends one joint Tap when both partners choose the same person. | Recipient replies and whether everyone understands who can see the pick |

[Try every flow](docs/Experiments.md) · [Review the eight baseline areas](docs/prds/README.md#core-app)

## What’s in the repository

- **The app.** A Swift host runs a local WebKit interface. SQLite stores each installation’s edits separately from the seed. The shared Xcode scheme, launcher and Mac build are included.
- **The world behind it.** Python builds the sample database and matching browser data. It contains 200 fictional adults including the owner, 18 conversations, 52 Right Now posts and 14 New York locations. One profile starts blocked, leaving 198 available contacts.
- **Media and maps.** OpenAI image generation supplied fictional portraits. Higgsfield generated the five Heat videos. The project bundles 411 gallery photos and previews, the clips, a sample video, artwork, fonts and a New York street map. [Asset notes](docs/Assets.md) explain provenance.
- **Evidence.** The [process](docs/How-this-was-built.md), [visual review](docs/Visual-review.md), 15 illustrated briefs and [repeatable tests](docs/Final-review.md) link decisions to what reviewers can try.

The gAI features use local rules and scripts. All sends, purchases, location changes and replies stay in the demo. No Grindr backend or live AI service is connected. The tests establish how the prototype behaves. They cannot establish engagement lift or demand.
