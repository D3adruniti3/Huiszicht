# Huiszicht 1.1.0

Open-source custom Lovelace card for Home Assistant. Includes an isometric 3D-style house overview, a graphical card editor, device controls, energy metrics, server status and quick links.

- MIT licensed
- No cloud, tracking, external APIs or external JavaScript dependencies
- Responsive for desktop, tablet and phone

> The house is an editable isometric schematic (2.5D), not a photogrammetric or fully navigable 3D model of your property.

## Install manually

1. Copy `huiszicht-card.js` to `/config/www/huiszicht-card.js`.
2. Home Assistant → Settings → Dashboards → Resources.
3. Add `/local/huiszicht-card.js` as **JavaScript Module**.
4. Refresh the browser.
5. Add a card and select **Huiszicht**, or use:

```yaml
type: custom:huiszicht-card
title: Mijn woning
subtitle: Energie, comfort en bediening
rooms:
  - {name: Woonkamer, x: 0, y: 0, w: 1, h: 1, color: "#557c9e"}
  - {name: Keuken, x: 1, y: 0, w: 1, h: 1, color: "#668d83"}
  - {name: Slaapkamer, x: 0, y: 1, w: 1, h: 1, color: "#8877a6"}
  - {name: Badkamer, x: 1, y: 1, w: 1, h: 1, color: "#4c8d9b"}
  - {name: Garage, x: 0, y: 2, w: 2, h: 1, color: "#777f8d"}
devices:
  - {name: Woonkamerlamp, entity: light.woonkamer, room: Woonkamer, icon: "💡"}
energy:
  power: sensor.garage_p1_meter_vermogen
  battery: sensor.gecombineerd_batterijvermogen
server:
  entity: binary_sensor.diensten_omv_server
  name: OMV-server
  url: http://10.13.13.3
links:
  - {name: OMV-beheer, url: "http://10.13.13.3", icon: "🖥️"}
  - {name: Jellyfin, url: "http://10.13.13.3:8096", icon: "▶️"}
  - {name: Immich, url: "http://10.13.13.3:2283", icon: "📷"}
```

## Graphical editor

Open the card's visual editor to add/remove rooms and devices, edit labels, entity IDs, room assignment, icons, room position and dimensions, energy sensors, server status and quick links. These are card settings only; the editor does not create HA entities or automations.

## Controls

| Domain | Action |
|---|---|
| `light`, `switch`, `input_boolean`, `fan`, `humidifier`, `siren` | Toggle |
| `cover` | Open/close |
| `lock` | Lock/unlock |
| Other | Open more-info |

Device actions send Home Assistant service calls immediately. Configure only devices you intend to control from the dashboard.

## Room layout

`x` = column, `y` = row, `w` = width, `h` = depth. Use non-negative row/column values.

## Limitations

- Isometric 2.5D schematic, not a fully navigable 3D engine.
- Device markers are schematic and currently arranged automatically within the selected room.
- Entities are entered manually; there is no automatic entity discovery.
- Not yet validated against every HA frontend version or custom theme.

## Development

Single JavaScript module; Home Assistant supplies Lit. No build step.

## License

MIT. See `LICENSE`.
