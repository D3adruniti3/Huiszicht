import { LitElement, html, css } from "https://cdn.jsdelivr.net/npm/lit@3/+esm";

const VERSION = "1.2.0";

const DEFAULT_CONFIG = {
  type: "custom:huiszicht-card",
  title: "Huiszicht",
  subtitle: "Woningoverzicht",
  rooms: [
    { name: "Woonkamer", x: 0, y: 0, w: 1, h: 1, color: "#557c9e" },
    { name: "Keuken", x: 1, y: 0, w: 1, h: 1, color: "#668d83" },
    { name: "Slaapkamer", x: 0, y: 1, w: 1, h: 1, color: "#8877a6" },
    { name: "Badkamer", x: 1, y: 1, w: 1, h: 1, color: "#4c8d9b" },
    { name: "Garage", x: 0, y: 2, w: 2, h: 1, color: "#777f8d" }
  ],
  devices: [],
  energy: {},
  server: {},
  links: []
};

class HuiszichtCard extends LitElement {
  static properties = {
    hass: {},
    _config: { state: true },
    _edit: { state: true },
    _draft: { state: true }
  };

  constructor() {
    super();
    this._config = { ...DEFAULT_CONFIG };
    this._edit = false;
    this._draft = null;
  }

  setConfig(config) {
    if (!config) throw new Error("Huiszicht: configuratie ontbreekt");

    this._config = {
      ...DEFAULT_CONFIG,
      ...config,
      rooms: config.rooms || DEFAULT_CONFIG.rooms,
      devices: config.devices || [],
      energy: config.energy || {},
      server: config.server || {},
      links: config.links || []
    };
  }

  getCardSize() {
    return 6;
  }

  _state(entity) {
    return entity && this.hass?.states?.[entity]
      ? this.hass.states[entity]
      : null;
  }

  _format(entity, suffix = "") {
    const state = this._state(entity);
    if (!state) return "—";

    if (["unknown", "unavailable"].includes(state.state)) {
      return "Niet beschikbaar";
    }

    return `${state.state}${suffix ? ` ${suffix}` : ""}`;
  }

  _toggle(device) {
    const domain = device.entity?.split(".")[0];

    if (!domain || !this.hass) return;

    const toggleDomains = [
      "light",
      "switch",
      "input_boolean",
      "fan",
      "humidifier",
      "siren"
    ];

    if (toggleDomains.includes(domain)) {
      this.hass.callService(domain, "toggle", {
        entity_id: device.entity
      });
      return;
    }

    if (domain === "cover") {
      const state = this._state(device.entity)?.state;

      this.hass.callService(
        "cover",
        state === "open" ? "close_cover" : "open_cover",
        { entity_id: device.entity }
      );
      return;
    }

    if (domain === "lock") {
      const state = this._state(device.entity)?.state;

      this.hass.callService(
        "lock",
        state === "locked" ? "unlock" : "lock",
        { entity_id: device.entity }
      );
      return;
    }

    this.dispatchEvent(new CustomEvent("hass-more-info", {
      bubbles: true,
      composed: true,
      detail: { entityId: device.entity }
    }));
  }

  _startEdit() {
    this._draft = JSON.parse(JSON.stringify(this._config));
    this._edit = true;
  }

  _update(section, index, key, value) {
    const next = { ...this._draft };

    if (section === "root") {
      next[key] = value;
    } else {
      next[section] = [...next[section]];
      next[section][index] = {
        ...next[section][index],
        [key]: value
      };
    }

    this._draft = next;
  }

  _add(section, item) {
    this._draft = {
      ...this._draft,
      [section]: [...this._draft[section], item]
    };
  }

  _remove(section, index) {
    this._draft = {
      ...this._draft,
      [section]: this._draft[section].filter((_, i) => i !== index)
    };
  }

  _field(label, value, callback, type = "text") {
    return html`
      <label class="field">
        <span>${label}</span>
        <input
          .type=${type}
          .value=${value ?? ""}
          @input=${e => callback(e.target.value)}
        />
      </label>
    `;
  }

  _save() {
    this._config = this._draft;
    this._edit = false;
    this._draft = null;

    this.dispatchEvent(new CustomEvent("config-changed", {
      bubbles: true,
      composed: true,
      detail: { config: this._config }
    }));
  }

  _editor() {
    const c = this._draft;

    return html`
      <ha-card>
        <div class="editor">
          <h2>Huiszicht configureren</h2>

          ${this._field("Titel", c.title,
            v => this._update("root", 0, "title", v))}

          ${this._field("Ondertitel", c.subtitle,
            v => this._update("root", 0, "subtitle", v))}

          <h3>Kamers</h3>

          ${c.rooms.map((room, i) => html`
            <div class="edit-row">
              ${this._field("Naam", room.name,
                v => this._update("rooms", i, "name", v))}
              ${this._field("X", room.x,
                v => this._update("rooms", i, "x", Number(v)), "number")}
              ${this._field("Y", room.y,
                v => this._update("rooms", i, "y", Number(v)), "number")}
              ${this._field("Breedte", room.w,
                v => this._update("rooms", i, "w", Number(v)), "number")}
              ${this._field("Hoogte", room.h,
                v => this._update("rooms", i, "h", Number(v)), "number")}

              <button class="danger"
                @click=${() => this._remove("rooms", i)}>
                Verwijderen
              </button>
            </div>
          `)}

          <button class="secondary"
            @click=${() => this._add("rooms", {
              name: "Nieuwe kamer",
              x: 0,
              y: c.rooms.length,
              w: 1,
              h: 1,
              color: "#607d8b"
            })}>
            + Kamer toevoegen
          </button>

          <h3>Apparaten</h3>

          ${c.devices.map((device, i) => html`
            <div class="edit-row">
              ${this._field("Naam", device.name,
                v => this._update("devices", i, "name", v))}
              ${this._field("Entiteit-ID", device.entity,
                v => this._update("devices", i, "entity", v))}
              ${this._field("Kamer", device.room,
                v => this._update("devices", i, "room", v))}
              ${this._field("Icoon", device.icon,
                v => this._update("devices", i, "icon", v))}

              <button class="danger"
                @click=${() => this._remove("devices", i)}>
                Verwijderen
              </button>
            </div>
          `)}

          <button class="secondary"
            @click=${() => this._add("devices", {
              name: "Nieuw apparaat",
              entity: "",
              room: c.rooms[0]?.name || "",
              icon: "●"
            })}>
            + Apparaat toevoegen
          </button>

          <h3>Energie</h3>

          ${this._field("Netvermogen", c.energy.power,
            v => this._update("energy", 0, "power", v))}
          ${this._field("Zonnepanelen", c.energy.solar,
            v => this._update("energy", 0, "solar", v))}
          ${this._field("Batterij", c.energy.battery,
            v => this._update("energy", 0, "battery", v))}

          <h3>Server</h3>

          ${this._field("Status-entiteit", c.server.entity,
            v => this._update("server", 0, "entity", v))}
          ${this._field("Naam", c.server.name,
            v => this._update("server", 0, "name", v))}
          ${this._field("Beheer-URL", c.server.url,
            v => this._update("server", 0, "url", v))}

          <h3>Links</h3>

          ${c.links.map((link, i) => html`
            <div class="edit-row">
              ${this._field("Naam", link.name,
                v => this._update("links", i, "name", v))}
              ${this._field("URL", link.url,
                v => this._update("links", i, "url", v))}
              ${this._field("Icoon", link.icon,
                v => this._update("links", i, "icon", v))}

              <button class="danger"
                @click=${() => this._remove("links", i)}>
                Verwijderen
              </button>
            </div>
          `)}

          <button class="secondary"
            @click=${() => this._add("links", {
              name: "Nieuwe link",
              url: "http://",
              icon: "↗"
            })}>
            + Link toevoegen
          </button>

          <div class="actions">
            <button class="secondary"
              @click=${() => {
                this._edit = false;
                this._draft = null;
              }}>
              Annuleren
            </button>
            <button @click=${this._save}>
              Opslaan
            </button>
          </div>
        </div>
      </ha-card>
    `;
  }

  render() {
    if (!this.hass) return html``;
    if (this._edit) return this._editor();

    const c = this._config;
    const rooms = c.rooms || [];

    const maxX = Math.max(
      2,
      ...rooms.map(r => Number(r.x || 0) + Number(r.w || 1))
    );

    const maxY = Math.max(
      2,
      ...rooms.map(r => Number(r.y || 0) + Number(r.h || 1))
    );

    const server = this._state(c.server?.entity);
    const online = server &&
      !["off", "unavailable", "unknown"].includes(server.state);

    return html`
      <ha-card>
        <header class="header">
          <div>
            <h2>${c.title}</h2>
            <p>${c.subtitle}</p>
          </div>
          <button class="secondary" @click=${this._startEdit}>
            ⚙ Bewerken
          </button>
        </header>

        <main class="body">
          <h3>Woning</h3>

          <div class="floorplan"
            style=${`--cols:${maxX};--rows:${maxY}`}>
            ${rooms.map(room => html`
              <section class="room"
                style=${`
                  grid-column:${Number(room.x) + 1}/span ${Number(room.w) || 1};
                  grid-row:${Number(room.y) + 1}/span ${Number(room.h) || 1};
                  --room:${room.color || "#607d8b"};
                `}>
                <strong>${room.name}</strong>

                ${c.devices
                  .filter(device => device.room === room.name)
                  .map(device => html`
                    <button class="device"
                      @click=${() => this._toggle(device)}>
                      <span>${device.icon || "●"}</span>
                      <small>${device.name}</small>
                      <em>${this._state(device.entity)?.state || "—"}</em>
                    </button>
                  `)}
              </section>
            `)}
          </div>

          <h3>Energie</h3>

          <div class="metrics">
            <div class="metric">
              <span>Netvermogen</span>
              <strong>${this._format(c.energy?.power, "W")}</strong>
            </div>
            <div class="metric">
              <span>Zonnepanelen</span>
              <strong>${this._format(c.energy?.solar, "W")}</strong>
            </div>
            <div class="metric">
              <span>Batterij</span>
              <strong>${this._format(c.energy?.battery, "W")}</strong>
            </div>
          </div>

          ${c.server?.entity ? html`
            <section class="server">
              <span class="dot ${online ? "online" : "offline"}"></span>
              <strong>${c.server.name || "Server"}</strong>
              <small>${server?.state || "Niet beschikbaar"}</small>
              ${c.server.url ? html`
                <a href=${c.server.url} target="_blank" rel="noopener">
                  Beheer openen ↗
                </a>
              ` : ""}
            </section>
          ` : ""}

          ${c.links?.length ? html`
            <h3>Snelle links</h3>
            <div class="links">
              ${c.links.map(link => html`
                <a href=${link.url} target="_blank" rel="noopener">
                  ${link.icon || "↗"} ${link.name}
                </a>
              `)}
            </div>
          ` : ""}

          <footer>Huiszicht ${VERSION}</footer>
        </main>
      </ha-card>
    `;
  }

  static styles = css`
    :host {
      display: block;
      color: var(--primary-text-color);
    }

    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 18px;
    }

    h2 { margin: 0; }
    h3 { margin: 18px 0 10px; }
    p { color: var(--secondary-text-color); }

    button {
      border: 0;
      border-radius: 9px;
      padding: 9px 12px;
      background: var(--primary-color);
      color: white;
      cursor: pointer;
      font: inherit;
    }

    .secondary {
      background: var(--secondary-background-color);
      color: var(--primary-text-color);
    }

    .body { padding: 0 16px 16px; }

    .floorplan {
      display: grid;
      grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
      grid-template-rows: repeat(var(--rows), minmax(120px, auto));
      gap: 8px;
      padding: 10px;
      border-radius: 14px;
      background: var(--secondary-background-color);
    }

    .room {
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 0;
      padding: 12px;
      border-radius: 10px;
      background: color-mix(
        in srgb,
        var(--room) 25%,
        var(--card-background-color)
      );
      border: 1px solid var(--room);
    }

    .device {
      display: flex;
      align-items: center;
      gap: 8px;
      background: var(--card-background-color);
      color: var(--primary-text-color);
      text-align: left;
      border: 1px solid var(--divider-color);
    }

    .device small { flex: 1; }
    .device em {
      font-size: .75rem;
      font-style: normal;
    }

    .metrics {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
      gap: 8px;
    }

    .metric {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 12px;
      border-radius: 10px;
      background: var(--secondary-background-color);
    }

    .metric span, small {
      color: var(--secondary-text-color);
      font-size: .8rem;
    }

    .server {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 9px;
      padding: 13px;
      margin-top: 15px;
      border: 1px solid var(--divider-color);
      border-radius: 10px;
    }

    .dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
    }

    .online { background: #35a56b; }
    .offline { background: #d05a5a; }

    .links {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
      gap: 8px;
    }

    .links a {
      padding: 12px;
      border-radius: 9px;
      background: var(--secondary-background-color);
      color: var(--primary-color);
      text-decoration: none;
    }

    footer {
      text-align: right;
      color: var(--secondary-text-color);
      font-size: .7rem;
      margin-top: 14px;
    }

    .editor { padding: 18px; }
    .field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin: 7px 0;
    }

    .field span {
      font-size: .75rem;
      color: var(--secondary-text-color);
    }

    input {
      box-sizing: border-box;
      width: 100%;
      padding: 9px;
      border: 1px solid var(--divider-color);
      border-radius: 8px;
      background: var(--card-background-color);
      color: var(--primary-text-color);
      font: inherit;
    }

    .edit-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
      gap: 8px;
      align-items: end;
      padding: 8px 0;
      border-bottom: 1px solid var(--divider-color);
    }

    .danger { background: #a33b3b; }
    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 18px;
    }

    @media (max-width: 600px) {
      .header { padding: 14px; }
      .body { padding: 0 12px 14px; }
      .floorplan {
        grid-template-rows: repeat(var(--rows), minmax(100px, auto));
      }
    }
  `;
}

if (!customElements.get("huiszicht-card")) {
  customElements.define("huiszicht-card", HuiszichtCard);
}

window.customCards = window.customCards || [];
window.customCards.push({
  type: "huiszicht-card",
  name: "Huiszicht",
  description: "Visueel woningoverzicht voor Home Assistant"
});
