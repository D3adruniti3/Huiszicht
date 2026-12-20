# Huiszicht

**An independent, open-source Home Assistant home dashboard card.** Huiszicht brings home status, energy, devices, cameras and server shortcuts together in one responsive Lovelace card. It runs in your Home Assistant frontend and uses your existing authenticated connection.

> Huiszicht is an independent project. It is not affiliated with, endorsed by, or derived from the source code of other home-dashboard projects.

## Features

- Responsive layout for phones, tablets and desktop dashboards.
- Schematic, configurable room map (original SVG/CSS rendering; no external 3D assets).
- Live energy tiles: grid power, solar power, battery power and indoor temperature.
- Device list with direct controls for `light`, `switch`, `input_boolean` and `fan` entities.
- Camera preview tiles using Home Assistant camera entities.
- Optional server status and links to local services.
- No cloud account, analytics, external JavaScript libraries or remote API.
- All values and actions come from your own Home Assistant instance.

## Requirements

- Home Assistant with Lovelace dashboards.
- A modern browser supported by Home Assistant.
- Existing entities for the functions you want to display. Huiszicht does not install device integrations or create sensors.

## Installation (manual)

1. Copy `huiszicht-card.js` (repository root) to `/config/www/huiszicht-card.js`.
2. In Home Assistant, open **Settings → Dashboards → Resources**.
3. Add `/local/huiszicht-card.js` as a **JavaScript module** resource.
4. Add a **Manual** card to a dashboard and paste the YAML from `examples/dashboard.yaml`.
5. Replace example entity IDs with entities from your own Home Assistant.

After changing the JavaScript file, refresh the browser cache (on iPad, close and reopen the dashboard or clear the site cache if needed).

## Configuration

| Key | Required | Description |
|---|---:|---|
| `title` | No | Dashboard title. |
| `subtitle` | No | Short description under the title. |
| `rooms` | No | Room rectangles in the schematic plan. Coordinates use a 0–100 viewBox. |
| `entities` | No | Devices to show. `entity` is required; `name`, `room`, and `icon` are optional. |
| `energy` | No | Entity IDs for `power`, `solar`, `battery`, and `indoor_temperature`. |
| `cameras` | No | Camera entities and optional display names. |
| `server` | No | Optional server `entity` for online status and a display `name`. |
| `links` | No | Optional local service links with `name`, `url`, and optional `icon`. |

### Device controls

Huiszicht sends `turn_on` / `turn_off` only for `light`, `switch`, `input_boolean` and `fan` entities. Other entity domains are displayed as read-only rows. Climate controls, scripts, locks, covers and alarm panels are intentionally not operated by this first release.

### Camera privacy

Camera images are loaded from the entity's Home Assistant `entity_picture` URL. The card does not record, upload, proxy or store camera footage. Camera access remains subject to Home Assistant permissions and the camera integration.

### Server links

Links are ordinary browser links. Only add trusted URLs on your own network. Huiszicht does not embed credentials or bypass authentication. Avoid publishing private IP addresses, hostnames, tokens, camera URLs or entity names in public examples.

## Development

The card is dependency-free JavaScript. No build step is required. The root `huiszicht-card.js` is the distributable file; `src/huiszicht-card.js` is the source copy. Keep both in sync when contributing, copy the root file to `/config/www/`, then refresh the dashboard.

Before submitting a pull request:

- Test on a current Home Assistant desktop browser and a mobile/tablet browser.
- Confirm missing/unavailable entities render as `—` or `unavailable` without breaking the card.
- Confirm controls call only the expected Home Assistant service.
- Never include access tokens, private URLs, personal addresses or camera snapshots in issues.

## Roadmap

- Visual room editor and drag/drop device placement.
- Native climate, cover and media-player controls with explicit per-domain opt-in.
- Energy history charts and configurable units.
- HACS distribution and automated browser tests.
- Optional Home Assistant translations (Dutch and English).

## License

MIT. See [LICENSE](LICENSE).