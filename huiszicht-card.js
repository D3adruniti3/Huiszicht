/* Huiszicht — an independent, open-source Home Assistant dashboard card.
 * Copyright (c) 2026 Huiszicht contributors. MIT licensed.
 */
const CARD_VERSION = '1.0.0';

const DEFAULTS = {
  title: 'Mijn woning',
  subtitle: 'Alles in en rond je huis',
  rooms: [
    { name: 'Woonkamer', x: 18, y: 22, w: 30, h: 29, icon: '🛋️' },
    { name: 'Keuken', x: 50, y: 22, w: 31, h: 29, icon: '🍳' },
    { name: 'Slaapkamer', x: 18, y: 54, w: 30, h: 28, icon: '🛏️' },
    { name: 'Badkamer', x: 50, y: 54, w: 31, h: 28, icon: '🚿' },
  ],
};

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = (v) => Number.isFinite(Number(v)) ? Number(v) : null;
const fmt = (v, digits = 0) => v === null ? '—' : new Intl.NumberFormat(undefined, { maximumFractionDigits: digits }).format(v);
const domainOf = (id = '') => id.split('.')[0];
const safeHttpUrl = (value) => { try { const u = new URL(value, window.location.origin); return ['http:', 'https:'].includes(u.protocol) ? u.href : ''; } catch { return ''; } };

class HuiszichtCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = null;
    this._hass = null;
    this._busy = new Set();
    this._onClick = this._onClick.bind(this);
  }

  setConfig(config) {
    if (!config) throw new Error('Huiszicht: configuratie ontbreekt.');
    this._config = { ...DEFAULTS, ...config };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  getCardSize() { return 8; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: 8, min_rows: 5 }; }

  static getConfigElement() { return document.createElement('huiszicht-card-editor'); }
  static getStubConfig() { return { title: 'Mijn woning', subtitle: 'Alles in en rond je huis', rooms: DEFAULTS.rooms, entities: [], energy: {}, cameras: [], links: [] }; }

  _state(entity) { return entity && this._hass?.states?.[entity] ? this._hass.states[entity] : null; }
  _value(entity) { return this._state(entity)?.state ?? 'unknown'; }
  _attr(entity, attr) { return this._state(entity)?.attributes?.[attr]; }
  _friendly(entity, fallback) { return this._attr(entity, 'friendly_name') || fallback || entity; }

  _render() {
    if (!this.shadowRoot || !this._config) return;
    const c = this._config;
    const energy = c.energy || {};
    const power = num(this._value(energy.power));
    const solar = num(this._value(energy.solar));
    const battery = num(this._value(energy.battery));
    const inside = num(this._value(energy.indoor_temperature));
    const online = c.server?.entity ? this._value(c.server.entity) === 'on' : null;
    const devices = Array.isArray(c.entities) ? c.entities : [];
    const cameras = Array.isArray(c.cameras) ? c.cameras : [];
    const links = Array.isArray(c.links) ? c.links : [];
    const rooms = Array.isArray(c.rooms) && c.rooms.length ? c.rooms : DEFAULTS.rooms;

    const roomSvg = rooms.map((r, i) => {
      const x = Number(r.x ?? 10), y = Number(r.y ?? 10), w = Number(r.w ?? 30), h = Number(r.h ?? 25);
      const active = devices.some(d => d.room === r.name && ['on','heat','cool'].includes(this._value(d.entity)));
      return `<g class="room" data-room="${esc(r.name)}" tabindex="0" role="group" aria-label="${esc(r.name)}">
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.5" class="room-shape ${active ? 'room-active' : ''}" />
        <text x="${x+w/2}" y="${y+h/2-1}" class="room-icon">${esc(r.icon || '⌂')}</text>
        <text x="${x+w/2}" y="${y+h/2+5}" class="room-label">${esc(r.name)}</text>
      </g>`;
    }).join('');

    const deviceMarkup = devices.map((d, i) => {
      const s = this._state(d.entity);
      const state = s?.state ?? 'unavailable';
      const isOn = ['on','heat','cool','auto','heat_cool'].includes(state);
      const domain = domainOf(d.entity);
      const canToggle = ['light','switch','input_boolean','fan'].includes(domain);
      const icon = d.icon || (domain === 'light' ? '💡' : domain === 'climate' ? '🌡️' : domain === 'switch' ? '🔌' : '⌂');
      return `<button class="device-row ${isOn ? 'is-on' : ''}" data-action="device" data-entity="${esc(d.entity)}" ${canToggle ? '' : 'data-passive="true"'} aria-label="${esc(d.name || this._friendly(d.entity))}: ${esc(state)}">
        <span class="device-icon">${esc(icon)}</span><span class="device-copy"><b>${esc(d.name || this._friendly(d.entity))}</b><small>${esc(d.room || domain)} · ${esc(state)}</small></span>
        <span class="state-dot ${isOn ? 'dot-on' : ''}"></span>
      </button>`;
    }).join('') || '<p class="muted">Voeg apparaten toe via de configuratie van deze kaart.</p>';

    const cameraMarkup = cameras.map(cam => {
      const st = this._state(cam.entity);
      const image = st?.attributes?.entity_picture;
      return `<button class="camera" data-action="camera" data-entity="${esc(cam.entity)}">
        ${image ? `<img loading="lazy" src="${esc(image)}" alt="${esc(cam.name || this._friendly(cam.entity))}">` : '<span class="camera-placeholder">📷</span>'}
        <span>${esc(cam.name || this._friendly(cam.entity))}</span>
      </button>`;
    }).join('') || '<p class="muted">Nog geen camera’s ingesteld.</p>';

    const linkMarkup = links.map(link => { const url = safeHttpUrl(link.url); return url ? `<a class="quick-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><span>${esc(link.icon || '↗')}</span>${esc(link.name || link.url)}</a>` : ''; }).join('');
    const serverMarkup = c.server ? `<section class="panel server-panel"><div class="section-heading"><div><p class="eyebrow">TECHNIEK</p><h2>${esc(c.server.name || 'Server')}</h2></div><span class="pill ${online ? 'good' : online === false ? 'bad' : ''}">${online === null ? 'Geen statusbron' : online ? 'Online' : 'Offline'}</span></div>${linkMarkup}</section>` : '';

    this.shadowRoot.innerHTML = `
      <style>${this._styles()}</style>
      <main class="shell">
        <header class="hero"><div><p class="eyebrow">HUISZICHT · HOME ASSISTANT</p><h1>${esc(c.title)}</h1><p class="subtitle">${esc(c.subtitle)}</p></div><div class="live"><i></i> Live verbonden</div></header>
        <section class="metrics">
          <article class="metric"><span class="metric-icon">⚡</span><small>Netvermogen</small><strong>${fmt(power, 0)} <em>W</em></strong></article>
          <article class="metric"><span class="metric-icon">☀️</span><small>Zonne-opbrengst</small><strong>${fmt(solar, 0)} <em>W</em></strong></article>
          <article class="metric"><span class="metric-icon">🔋</span><small>Batterij</small><strong>${fmt(battery, 0)} <em>W</em></strong></article>
          <article class="metric"><span class="metric-icon">🌡️</span><small>Binnentemperatuur</small><strong>${fmt(inside, 1)} <em>°C</em></strong></article>
        </section>
        <div class="main-grid">
          <section class="panel home-panel"><div class="section-heading"><div><p class="eyebrow">OVERZICHT</p><h2>Mijn huis</h2></div><span class="hint">Tik op een apparaat om te bedienen</span></div>
            <div class="house-wrap"><svg viewBox="0 0 100 100" role="img" aria-label="Schematische plattegrond van de woning"><path class="house-outline" d="M10 18 L50 4 L90 18 L90 88 L10 88 Z"/>${roomSvg}</svg></div>
          </section>
          <section class="panel devices-panel"><div class="section-heading"><div><p class="eyebrow">BEDIENING</p><h2>Apparaten</h2></div><span class="count">${devices.length}</span></div><div class="device-list">${deviceMarkup}</div></section>
        </div>
        <section class="panel camera-panel"><div class="section-heading"><div><p class="eyebrow">BEVEILIGING</p><h2>Camera’s</h2></div></div><div class="camera-grid">${cameraMarkup}</div></section>
        ${serverMarkup}
        <footer>Huiszicht ${CARD_VERSION} · Open source · Gegevens blijven in je eigen Home Assistant</footer>
      </main>`;
    this.shadowRoot.removeEventListener('click', this._onClick);
    this.shadowRoot.addEventListener('click', this._onClick);
  }

  async _onClick(event) {
    const button = event.target.closest('[data-action]');
    if (!button || !this._hass) return;
    const entity = button.dataset.entity;
    const action = button.dataset.action;
    if (!entity) return;
    if (action === 'camera') {
      const state = this._state(entity);
      const picture = state?.attributes?.entity_picture;
      if (picture) window.open(this._hass.hassUrl(picture), '_blank', 'noopener');
      else this._hass.callService('camera', 'play_stream', { entity_id: entity });
      return;
    }
    if (action !== 'device' || button.dataset.passive === 'true' || this._busy.has(entity)) return;
    const domain = domainOf(entity);
    const state = this._value(entity);
    const service = ['on','heat','cool','auto','heat_cool'].includes(state) ? 'turn_off' : 'turn_on';
    const serviceDomain = domain === 'input_boolean' ? 'input_boolean' : domain;
    if (!['light','switch','input_boolean','fan'].includes(serviceDomain)) return;
    this._busy.add(entity);
    button.disabled = true;
    try { await this._hass.callService(serviceDomain, service, { entity_id: entity }); }
    finally { this._busy.delete(entity); button.disabled = false; }
  }

  _styles() { return `
    :host{display:block;color:var(--primary-text-color);font-family:var(--paper-font-body1_-_font-family,Roboto,Arial,sans-serif)}
    *{box-sizing:border-box}.shell{--hz-accent:var(--accent-color,#79a9a0);--hz-panel:var(--ha-card-background,var(--card-background-color,#20272b));--hz-muted:var(--secondary-text-color,#9ba8aa);padding:clamp(12px,2vw,24px);border-radius:24px;background:var(--primary-background-color,#111719);display:grid;gap:16px}
    .hero,.section-heading{display:flex;align-items:center;justify-content:space-between;gap:12px}.hero h1{font-size:clamp(25px,4vw,38px);letter-spacing:-.04em;margin:3px 0}.subtitle,.muted,.hint{color:var(--hz-muted);font-size:13px;margin:0}.eyebrow{font-size:10px;letter-spacing:.16em;font-weight:800;color:var(--hz-accent);margin:0 0 5px}.live,.pill,.count{font-size:11px;border:1px solid var(--divider-color,#394448);border-radius:30px;padding:7px 10px;color:var(--hz-muted);white-space:nowrap}.live i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#65bd8c;margin-right:6px;box-shadow:0 0 10px #65bd8c}
    .metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.metric,.panel{background:var(--hz-panel);border:1px solid var(--divider-color,#303b3e);border-radius:18px;padding:16px;min-width:0}.metric{display:grid;gap:7px}.metric-icon{font-size:19px}.metric small{font-size:11px;color:var(--hz-muted)}.metric strong{font-size:clamp(19px,2.4vw,26px);font-weight:750;letter-spacing:-.04em}.metric em{font-size:12px;color:var(--hz-muted);font-style:normal;font-weight:500}.main-grid{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(270px,.7fr);gap:16px}.panel h2{font-size:18px;margin:0;letter-spacing:-.025em}.house-wrap{max-width:620px;margin:10px auto 0}.house-wrap svg{width:100%;height:auto;display:block}.house-outline{fill:rgba(121,169,160,.035);stroke:var(--hz-accent);stroke-width:1.2;stroke-linejoin:round}.room-shape{fill:var(--secondary-background-color,rgba(255,255,255,.035));stroke:var(--divider-color,#59676a);stroke-width:.7;transition:fill .2s}.room-active{fill:rgba(121,169,160,.2);stroke:var(--hz-accent)}.room-icon{font-size:5px;text-anchor:middle;dominant-baseline:middle}.room-label{font-size:3.2px;text-anchor:middle;fill:var(--primary-text-color);font-weight:650}.device-list{display:grid;gap:5px;margin-top:12px;max-height:430px;overflow:auto}.device-row{border:0;background:transparent;color:inherit;display:flex;align-items:center;gap:10px;text-align:left;padding:9px 7px;border-radius:12px;width:100%;cursor:pointer}.device-row:hover{background:var(--secondary-background-color,rgba(255,255,255,.05))}.device-row:disabled{opacity:.55}.device-icon{width:34px;height:34px;display:grid;place-items:center;border-radius:11px;background:var(--secondary-background-color,rgba(255,255,255,.06));font-size:17px}.device-copy{display:grid;gap:3px;flex:1;min-width:0}.device-copy b{font-size:13px;font-weight:650}.device-copy small{font-size:10px;color:var(--hz-muted)}.state-dot{width:8px;height:8px;border-radius:50%;background:var(--disabled-text-color,#667174)}.dot-on{background:#75c99a;box-shadow:0 0 8px #75c99a}.camera-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin-top:12px}.camera{overflow:hidden;padding:0;border:1px solid var(--divider-color,#394448);border-radius:13px;background:var(--secondary-background-color,rgba(255,255,255,.04));color:inherit;text-align:left;cursor:pointer}.camera img,.camera-placeholder{width:100%;height:100px;object-fit:cover;display:grid;place-items:center;background:var(--secondary-background-color);font-size:26px}.camera span:last-child{display:block;padding:9px;font-size:12px}.server-panel .section-heading{margin-bottom:12px}.pill.good{color:#75c99a;border-color:#397653}.pill.bad{color:#e58b83;border-color:#80443e}.quick-link{display:inline-flex;align-items:center;gap:8px;margin:0 8px 6px 0;padding:9px 12px;border:1px solid var(--divider-color,#394448);border-radius:12px;color:var(--primary-text-color);text-decoration:none;font-size:12px}.quick-link:hover{border-color:var(--hz-accent)}footer{text-align:center;color:var(--hz-muted);font-size:10px;padding:3px}
    @media(max-width:720px){.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.main-grid{grid-template-columns:1fr}.hint{display:none}.shell{border-radius:16px;padding:10px}.panel{padding:13px}.hero{align-items:flex-start}.live{font-size:0}.live i{margin:0}}
  `; }
}

class HuiszichtCardEditor extends HTMLElement {
  setConfig(config) { this._config = config; this.render(); }
  set hass(hass) { this._hass = hass; this.render(); }
  render() {
    if (!this._config || !this._hass || this._done) return;
    this._done = true;
    this.innerHTML = `<div style="padding:12px;border:1px solid var(--divider-color);border-radius:12px">Huiszicht wordt geconfigureerd via YAML. Voeg <code>entities</code>, <code>energy</code>, <code>cameras</code> en eventueel <code>server</code> toe. Zie de README voor voorbeelden.</div>`;
  }
}

if (!customElements.get('huiszicht-card')) customElements.define('huiszicht-card', HuiszichtCard);
if (!customElements.get('huiszicht-card-editor')) customElements.define('huiszicht-card-editor', HuiszichtCardEditor);
window.customCards = window.customCards || [];
if (!window.customCards.some(card => card.type === 'huiszicht-card')) window.customCards.push({ type: 'huiszicht-card', name: 'Huiszicht', description: 'Een lokaal, interactief woningdashboard voor Home Assistant.', preview: true });
console.info(`%c HUISZICHT %c ${CARD_VERSION} `, 'background:#79a9a0;color:#101719;font-weight:bold', 'background:#20272b;color:#fff');