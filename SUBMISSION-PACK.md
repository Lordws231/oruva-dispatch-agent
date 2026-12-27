# Fly.io Hack-mas submission pack (deadline: before midnight PST 1 Jan 2027 = 2 Jan 09:00 WAT)

Agent built + tested locally 27 Dec 2026 (4/4 tests). Remaining steps need the
live browser / founder Fly.io account — no card, no fee:

1. Create public GitHub repo `Lordws231/oruva-dispatch-agent` in browser
   (connector create_repository = 403, same as Stellar demo), push these files:
   README.md, package.json, src/agent.js, src/server.js, test/agent.test.js.
2. Fly.io account (admin@oruva.com.ng, free plan, NO card), create a Sprite,
   clone repo, `npm test && npm start`.
3. Create one Sprites connector (Slack/custom HTTP), grant Sprite access,
   set ORUVA_CONNECTOR_GATEWAY_URL + ORUVA_CONNECTOR_PATH from
   `sprite-env connectors find <provider>`, dispatch one sample ride and
   screenshot/record the delivered summary.
4. Post demo on LinkedIn/X tagging @flydotio (X text to Esther per rule).
5. Submit Google form linked from https://fly.io/hackmas/ ("send us a link"):
   code link = repo, demo link = social post, description below.

Description (2 sentences): "Oruva Dispatch Agent is a personal agent for a
Nigerian transport operator, running on a Fly Sprite: it takes ride requests
in English, Pidgin or Yoruba, quotes an honest no-surge fare, matches a
driver, and posts the dispatch through a Sprites connector so the provider
key never enters the Sprite. Standalone demo with labelled sample data."
