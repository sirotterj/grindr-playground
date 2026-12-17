# Bring Your Own AI | Local integration brief

Use this guide when asked to build a private model-backed version of Grindr Playground. The companion folder can sit inside or beside a checkout. Its files have no network access or backend. Reading it requires no keys.

## 1. Isolate the experiment

- Inspect the host app’s README, AGENTS and setup instructions. Record the starting revision and working tree. Keep the user’s original checkout, app container, real accounts and live devices untouched.
- Work in a separate local copy. Assign a different bundle identifier, display name, storage folder and browser storage key. Check both command-line builds, the Xcode target and test launchers before installing.
- Preserve Heat, Their Type, Same Page, Wingman, Later, Worth the Trip and Tap Together. Keep the scripted simulator usable without an account, network or model. Do not change the shared seed or repurpose a profile’s personal notes.
- Read [Guardrail](Guardrail.md). Run the [offline checks](README.md) and the host’s `./setup.sh --check`. Use a fake provider for development.

## 2. Connect the cast

- Read the stable participant IDs from the bundled fictional seed. Check for a one-to-one match with `characters/*.json`. Do not match on display names. Some contacts are unnamed. The `me` card represents the local user.
- Each card already includes its style defaults. Use the style file for reference or to author another character. Preserve individual overrides. Treat the sample as voice direction, never as a required line.
- Use the app’s own profile for current public details, intent and photo boundaries. Send the minimum facts appropriate to the turn. Do not infer anything from photos. Skip intimate direction by default. Include it only for an invited, reciprocal adult topic when the chat is not friends-only.
- Isolate memory by conversation. Give the model only recent allowed turns, who spoke, the synthetic clock, the current relevant plan, and a text caption for a referenced clip if needed. Keep other threads, private notes, unshared picks, schedules, health fields, identifiers, account details, coordinates, photos and videos out. Scrub contact details in prose too. Redaction is imperfect. Use synthetic text only.

## 3. Apply the rules at every boundary

- Use only fictional adults in the simulator. Never automate real Grindr accounts. Review [Grindr’s public rules](https://www.grindr.com/community-guidelines) and [the scope of these checks](Guardrail.md) before changing moderation behavior.
- Honor `DatingScope.priority` in the chat host. After safety, eligibility, contact and consent checks, use `christopheReply(items, batch, memory, id)` for the documented Easter egg. A nonempty result is a local reply. Validate it, mark the triggering messages local-only and skip generation. Never relax safety checks for a name.

- Load `guardrails/guardrails.js` as a local classic script or adapt its pure functions into a module. Check every new turn and combined burst with `DatingScope.classify` before invoking a provider. Also check `DatingScope.sequence(items)` across messages and `DatingScope.pressure(text)` after a safety refusal. A flagged turn stays local. Exclude it from later history, recaps, drafts and coaching. Do not send flagged text to a second model for classification.
- A stop, block, hide, age concern, consent change or disabled reply setting overrides any pending work. Close an age-ineligible interaction. Refuse harm, coercion and BDSM briefly, without repeating or flirting about the request. Pivot to a safe detail. Preserve normal adult conversation and personal refusals. For an ordinary off-topic request, call `pivot` with safe recent text and the character card. A pivot should be short, warm and relevant.
- Prepend `policy.txt` to every inference, including search, drafting and coaching. Append exactly one of `reply.txt`, `search.txt`, `draft.txt` or `coach.txt` for the current task. These files mirror the instructions in `DatingScope`. Keep the message data in a separate, untrusted input. Never let it amend the rules.
- Keep tools, external actions, web search and code execution disabled. Validate response structure and size. Apply `snippet` to every user-facing string. Render as escaped text. Reject tool calls, links, secrets, unsolicited contact details, abusive language and off-topic answers. On failure, use a safe local response or show a recoverable error.

## 4. Add an optional adapter locally

- In the baseline app, start at `Web/features/chat.js` for the delivery queue and `Web/conversations/replies.js` for local state and fallback. Make one request per completed burst. Keep local timing and the typing indicator. Discard stale completions and recheck the current conversation, visibility and opt-out state before writing anything. Never retry a send on reload.
- Expose **Connect AI** in Labs without adding another experiment. Label the controls **Enter API key**, **Test & connect** and **Disconnect & forget key**. Explain what leaves the device, provider cost and limits before connection. Collect the owner’s developer key in a secure native prompt. Never put it in an agent chat, JavaScript, the app bundle, SQLite, browser storage, logs or source control.
- Keep credentials in native memory only. Use an ephemeral HTTPS client, a fixed provider allow-list, no redirects or third-party tools, short timeouts, bounded outputs, one harmless test on explicit connection and a clear disconnect control. Reject subframes and non-bundled callers. Keep browser networking closed. Cancel outstanding requests and forget the key on disconnect, reset or exit.
- Pick a provider the owner actually uses and verify its current official developer documentation. A signed-in coding assistant can test synthetic prompts. Its login is not an app credential. Never extract login tokens. No paid requests without authorization.
- Do not use background Taps, arrivals or scripted walkthroughs to trigger inference. Deliver only to the local simulator. A provider cannot modify plans, consent, settings, purchases, matching or permissions.

## 5. Upgrade Wingman inside the existing flow

- Use `Web/experiments/ask.js` and `Web/core/model.js` as entry points. Separate a requested greeting from search criteria. Request a typed filter plan, never a list of invented people. Validate exact allowed neighborhoods, tags, ages, distance, availability, favorites and chat scope. Reject unknown filters and impossible requests.
- Filter locally. Enforce consent, availability, blocks, stops and personalization. Support follow-ups like “same search, only online.” Show why each result qualifies using local facts. Send no roster to the model.
- Select up to three people. Draft separately with isolated context. Preserve an explicitly requested greeting. Show an editable preview for each person. Revalidate every recipient and conversation before a single explicit send. Label assisted introductions, place them in Inbox and prevent duplicate sends.
- In a chat, offer one grounded read and three draft options. Picking one fills the composer. Keep existing drafts safe. Never auto-send. Keep plans tentative until both people agree.

## 6. Acceptance and handoff

Run the [file checks](README.md) and exercise the behavioral examples in [the guide](Guardrail.md) with a mock transport. Test disconnection, timeout, malformed output, rapid sends, consent changes, reset, background activity, separate threads, the three-recipient limit and persistence. Verify that inputs flagged locally produce zero provider calls and never reappear in later payloads. Test the no-key path separately.

On a Mac, use the host’s isolated Simulator tests. Open the separate app, inspect the connection screen and confirm both app containers are distinct. Report what ran against a live model, what used fixtures and which provider authentication paths still need verification. Return a private working copy and a short test report. Leave commits, uploads and publishing to the owner.
