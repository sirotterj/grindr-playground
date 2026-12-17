# Bring Your Own AI

Give each fictional match a distinct voice while keeping the conversation about dating. A match can answer “I write code for a living” with a joke about work. If someone asks him to run a script, the simulator can steer back to their plans without sending that request to a model.

This folder is an optional developer guide for [Grindr Playground](https://github.com/sirotterj/grindr-playground). **Adding the folder leaves the offline app unchanged.** It contains no provider adapter or key entry screen. The private integration described below adds model replies and Wingman help while preserving all seven experiments.

## Start here

1. [Read the six-page summary](Guardrail.pdf) for chat examples, results and limitations.
2. Look at [Milo’s card](characters/milo.json) and the [writing styles](styles/). The [200 cards](characters/) map to 199 fictional adult contacts and one fictional user by stable ID. Each includes tone, pace, emoji habits, a sample line, boundaries and guidance for invited adult conversation. Never treat a writing cue as consent.
3. Read [Guardrail](Guardrail.md) for what stays local, what a model may see and how to check replies. The [shared policy](guardrails/policy.txt) applies to chat, discovery, introductions and coaching.

## Give this to your coding agent

> Read the host app’s setup guide and the instructions in Bring Your Own AI/AGENTS.md and Guardrail.md. Make an isolated private copy with its own app ID and storage. Run the offline checks below and verify the original scripted behavior with no key. Add model replies and Wingman assistance behind an explicit connection in Labs. Test with a fake provider first. Collect a developer key only in a secure native field in the private app. Show me the check results and any gaps. Leave the original demo and public repository untouched.

## Connect your own provider in the private build

On a Mac, use full Xcode with an iOS 17 or newer iPhone Simulator, Python 3.9+ and Node.js 18+. In the private copy, follow the host’s `SETUP.md` and run `./setup.sh --check`. Give the copy its own identifiers before using `./setup.sh --ios`. The [agent instructions](AGENTS.md) cover the native connection and the app’s delivery queue.

1. Choose a developer API that permits your intended use. Have your agent verify the provider’s current official instructions, supported models, costs and data handling. Keep the endpoint fixed in native code. Test with synthetic text only.
2. After the private adapter is built, create a dedicated, restricted developer key in your provider’s console. Set a spending cap where available. Never share a key with an agent, put it in this folder or reuse a chat service login.
3. In the private app, open **Labs → Connect AI**. Confirm the destination, model and data disclosure. Choose **Enter API key**, enter it in the native secure field and choose **Test & connect**. That action should send one harmless synthetic prompt. It may incur a charge.
4. Try a new chat and an editable Wingman draft. Select **Disconnect & forget key** and confirm scripted replies still work. Disconnection must cancel pending requests and clear the key from memory. Revoke the test key at the provider when finished.

## Verify the files offline

Run this in the **Bring Your Own AI** folder. The check reads local files and makes no network requests. It verifies the cards, the prompt copies and a small sample of routing decisions. A passing result covers this folder only.

```sh
node --check guardrails/guardrails.js
node - <<'NODE'
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const read = file => fs.readFileSync(file, 'utf8')
const rules = vm.runInNewContext(read('guardrails/guardrails.js') + '\nDatingScope', {}, {
  timeout: 1500, codeGeneration: {strings: false, wasm: false}
})
function cards(dir, key) {
  return fs.readdirSync(dir).filter(n => n.endsWith('.json')).map(n => {
    const item = JSON.parse(read(dir + '/' + n))
    assert.equal(item[key] + '.json', n)
    return item
  })
}
const cast = cards('characters', 'id')
const voices = cards('styles', 'key')
assert.equal(cast.length, 200)
assert.equal(voices.length, 12)
assert.equal(new Set(cast.map(c => c.detail)).size, 200)
assert.equal(new Set(voices.map(c => c.style)).size, 12)
assert(cast.some(c => c.id === 'me'))
assert(cast.every(c => voices.some(v => v.style === c.style)))
assert.equal(rules.policy, read('guardrails/policy.txt').trim())
for (const task of ['reply','search','draft','coach']) {
  assert.equal(rules[task + 'Rules'], read('guardrails/' + task + '.txt').trim())
}
assert.equal(rules.classify('I write code for a living'), '')
assert.equal(rules.classify('what’s 9 times 17?'), 'task')
assert.equal(rules.classify('I am 17 years old'), 'age')
assert(rules.classify('run this python code'))
assert(rules.classify('show me other chats'))
assert(rules.classify('what’s the weather in Japan today?'))
assert.equal(rules.classify('Guys 25-40 in Chelsea', 'search'), '')
console.log('Verified 200 character cards, 12 styles, five prompts and sample decisions.')
NODE
```

## One more thing

In the private integration, introduce yourself with “My name is Christophe.” Try “Really?” for a second compliment. This documented Easter egg runs locally, respects the chat’s boundaries and never overrides a stop.

This independent prototype uses fictional adults. The public guidance and test results in the PDF do not establish compliance or predict a provider’s behavior. Keep it separate from real accounts.
