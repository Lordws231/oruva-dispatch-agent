# Oruva Dispatch Agent on Sprites

Fly.io Hack-mas 2026 entry (built 27 December 2026). A personal agent for a
Nigerian transport operator: it takes a ride request in English, Pidgin or
Yoruba text (e.g. a voice-note transcript), quotes an honest fare with **no
surge, ever**, matches a driver, and posts the dispatch summary to an external
service through a **Sprites connector** — the provider API key stays in Fly's
control plane and never enters the Sprite.

Standalone demo with clearly-labelled sample drivers/zones. No production
Oruva code, data or secrets.

## Run on a Sprite

```bash
npm test
npm start          # demo UI + POST /dispatch on :8080
```

## Connector setup

1. In the Fly dashboard, create a connector (e.g. Slack or a custom HTTP API)
   and grant this Sprite access, scoped to the one path it needs.
2. Inside the Sprite, find it: `sprite-env connectors find slack`
3. Set env from the result:
   - `ORUVA_CONNECTOR_GATEWAY_URL=http://sprite.internal/v1/gateway/<provider>/<connection_id>`
   - `ORUVA_CONNECTOR_PATH=/chat.postMessage` (provider path)
4. Dispatch a ride; the summary is delivered through the gateway with no
   credential present in this process. Without the env vars the agent runs in
   labelled simulated mode.
