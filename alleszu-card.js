/*
 * Alles zu? Card for Home Assistant
 *
 * One glance before you leave or go to bed: are all doors, windows, gates and
 * locks closed? The card finds them on its own by device class (or by a label
 * you choose), says "All closed" in green or names what is open and for how
 * long, and lists everything as small chips below.
 *
 * It only shows: a tap opens the usual Home Assistant dialog, nothing is
 * locked or unlocked from the card itself.
 *
 * License: MIT
 */

const VERSION = "2026.12.03";

const DEFAULTS = {
  title: "",
  label: [],
  include: [],
  exclude: [],
  show_all: true,
  locks: true,
  colors: { ok: "#43a047", open: "#e53935", unknown: "#8a8a8a" },
};

const SENSOR_KINDS = { door: "door", window: "window", opening: "window", garage_door: "gate", lock: "lock" };
const COVER_KINDS = { garage: "gate", gate: "gate", door: "door", window: "window" };
const KIND_ORDER = ["door", "window", "gate", "lock"];
const ICONS = {
  door: ["mdi:door-closed", "mdi:door-open"],
  window: ["mdi:window-closed-variant", "mdi:window-open-variant"],
  gate: ["mdi:garage", "mdi:garage-open"],
  lock: ["mdi:lock", "mdi:lock-open-variant"],
};
const BAD = ["unavailable", "unknown"];

/* Texte: Deutsch, sonst Englisch */
const I18N = {
  de: {
    all_closed: "Alles zu", open_one: "1 offen", open_n: "{n} offen", nothing: "Keine Türen, Fenster oder Schlösser gefunden.",
    unknown_one: "1 ohne Meldung", unknown_n: "{n} ohne Meldung", checked: "{n} geprüft",
    door: "Türen", window: "Fenster", gate: "Tore", lock: "Schlösser",
    open: "offen", unlocked: "nicht abgeschlossen", closed: "zu", locked: "abgeschlossen", no_report: "keine Meldung",
    since_min: "seit {n} min", since_h: "seit {n} h", since_d: "seit {n} Tagen", just_now: "gerade eben",
    description: "Sind alle Türen, Fenster, Tore und Schlösser zu? Ein Blick genügt – die Karte findet sie von selbst.",
    labels: {
      title: "Überschrift (optional)",
      label: "Nur Geräte mit diesem Etikett (leer = alle Türen, Fenster, Tore und Schlösser)",
      include: "Zusätzlich aufnehmen",
      exclude: "Weglassen",
      locks: "Schlösser mit anzeigen",
      show_all: "Alle Geräte als Liste darunter zeigen",
    },
  },
  en: {
    all_closed: "All closed", open_one: "1 open", open_n: "{n} open", nothing: "No doors, windows or locks found.",
    unknown_one: "1 not reporting", unknown_n: "{n} not reporting", checked: "{n} checked",
    door: "Doors", window: "Windows", gate: "Gates", lock: "Locks",
    open: "open", unlocked: "unlocked", closed: "closed", locked: "locked", no_report: "not reporting",
    since_min: "for {n} min", since_h: "for {n} h", since_d: "for {n} days", just_now: "just now",
    description: "Are all doors, windows, gates and locks closed? One glance – the card finds them on its own.",
    labels: {
      title: "Title (optional)",
      label: "Only devices with this label (empty = all doors, windows, gates and locks)",
      include: "Also include",
      exclude: "Leave out",
      locks: "Show locks as well",
      show_all: "List all devices below",
    },
  },
};

const langOf = (hass) => {
  const l = (hass && (hass.locale?.language || hass.language)) || "en";
  return String(l).toLowerCase().startsWith("de") ? "de" : "en";
};
/* Farben landen in style-Attributen: nur Hex-Werte zulassen, sonst Standard */
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const isHex = (v) => typeof v === "string" && HEX.test(v);
function hexColors(colors, defaults) {
  const out = {};
  for (const [k, v] of Object.entries(colors || {})) {
    if (isHex(v)) out[k] = v;
    else if (defaults[k] !== undefined) out[k] = defaults[k];
  }
  return out;
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ""));
const list = (v) => (Array.isArray(v) ? v : v ? [v] : []).filter((x) => typeof x === "string" && x);

/* Welche Art ist das – Tür, Fenster, Tor, Schloss? null = gehört nicht dazu */
function kindOf(id, state) {
  const dom = id.split(".")[0], dc = state.attributes.device_class;
  if (dom === "binary_sensor") return SENSOR_KINDS[dc] || null;
  if (dom === "lock") return "lock";
  if (dom === "cover") return COVER_KINDS[dc] || null;
  return null;
}

/* Etiketten einer Entität: eigene und die ihres Geräts */
function labelsOf(h, id) {
  const e = h.entities && h.entities[id];
  if (!e) return [];
  const d = e.device_id && h.devices && h.devices[e.device_id];
  return [...(e.labels || []), ...((d && d.labels) || [])];
}

function buildItems(h, c) {
  const labels = list(c.label), exclude = new Set(list(c.exclude)), include = list(c.include);
  const out = [], seen = new Set();
  const add = (id, forced) => {
    const s = h.states[id];
    if (!s || seen.has(id) || exclude.has(id)) return;
    const kind = kindOf(id, s) || (forced ? "door" : null);
    if (!kind || (kind === "lock" && !c.locks && !forced)) return;
    seen.add(id);
    out.push({ id, kind });
  };
  for (const id of Object.keys(h.states).sort()) {
    const dom = id.split(".")[0];
    if (dom !== "binary_sensor" && dom !== "lock" && dom !== "cover") continue;
    const e = h.entities && h.entities[id];
    if (e && (e.hidden || e.entity_category)) continue;
    if (labels.length && !labelsOf(h, id).some((l) => labels.includes(l))) continue;
    add(id, false);
  }
  for (const id of include) add(id, true);
  return out;
}

const STYLE = `
  :host { display: block; }
  ha-card { padding: 14px 16px; }
  .head { display: flex; align-items: center; gap: 12px; }
  .badge { flex: none; width: 44px; height: 44px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; }
  .badge ha-icon { --mdc-icon-size: 26px; }
  .txt { min-width: 0; flex: 1; }
  .big { font-size: 1.25rem; font-weight: 500; line-height: 1.25; }
  .sub { font-size: 0.85rem; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .title { font-size: 0.85rem; color: var(--secondary-text-color); }
  .opens { margin-top: 10px; display: flex; flex-direction: column; gap: 4px; }
  .o { all: unset; cursor: pointer; display: flex; align-items: center; gap: 10px; padding: 7px 10px; border-radius: 10px; background: color-mix(in srgb, var(--az-open) 16%, transparent); }
  .o ha-icon { --mdc-icon-size: 20px; color: var(--az-open); flex: none; }
  .o .n { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .o .w { color: var(--secondary-text-color); font-size: 0.82rem; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .groups { margin-top: 12px; display: flex; flex-direction: column; gap: 8px; }
  .g { display: flex; align-items: flex-start; gap: 8px; }
  .g .k { flex: none; width: 6.6em; padding-top: 4px; font-size: 0.76rem; color: var(--secondary-text-color); text-transform: uppercase; letter-spacing: 0.04em; }
  .chips { display: flex; flex-wrap: wrap; gap: 5px; min-width: 0; }
  .c { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px 3px 6px; border-radius: 999px; font-size: 0.82rem; background: var(--secondary-background-color); color: var(--secondary-text-color); white-space: nowrap; }
  .c ha-icon { --mdc-icon-size: 15px; color: var(--az-ok); }
  .c.open { background: color-mix(in srgb, var(--az-open) 18%, transparent); color: var(--primary-text-color); }
  .c.open ha-icon { color: var(--az-open); }
  .c.na { opacity: 0.6; }
  .c.na ha-icon { color: var(--az-unknown); }
  .c:hover, .o:hover { filter: brightness(1.2); }
  .empty { color: var(--secondary-text-color); font-size: 0.92rem; padding: 6px 0; }
`;

class AllesZuCard extends HTMLElement {
  static getConfigElement() {
    return document.createElement("alleszu-card-editor");
  }

  static getStubConfig() {
    return {};
  }

  setConfig(config) {
    if (!config) throw new Error("config");
    const c = { ...DEFAULTS, ...config };
    for (const k of ["label", "include", "exclude"]) c[k] = list(c[k]);
    c.colors = hexColors({ ...DEFAULTS.colors, ...(config.colors || {}) }, DEFAULTS.colors);
    this._config = c;
    this._sig = "";
    if (this._hass) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._config) this._render();
  }

  connectedCallback() {
    /* „seit 12 min“ läuft weiter, auch wenn sich nichts ändert */
    this._timer = this._timer || setInterval(() => { this._sig = ""; if (this._hass && this._config) this._render(); }, 60000);
  }

  disconnectedCallback() {
    clearInterval(this._timer);
    this._timer = null;
  }

  getCardSize() {
    return 3;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, min_rows: 1 };
  }

  get _t() {
    return I18N[langOf(this._hass)];
  }

  /* offen? true / false / null = keine Meldung */
  _open(it) {
    const s = this._hass.states[it.id];
    if (!s || BAD.includes(s.state)) return null;
    const dom = it.id.split(".")[0];
    if (dom === "lock") return s.state !== "locked" && s.state !== "locking";
    if (dom === "cover") return s.state !== "closed";
    return s.state === "on";
  }

  _name(id) {
    const s = this._hass.states[id];
    return (s && s.attributes.friendly_name) || id;
  }

  _since(id) {
    const t = this._t, s = this._hass.states[id];
    const ms = s && s.last_changed ? Date.now() - new Date(s.last_changed).getTime() : NaN;
    if (!Number.isFinite(ms)) return "";
    const min = Math.floor(ms / 60000);
    if (min < 1) return t.just_now;
    if (min < 90) return fill(t.since_min, { n: min });
    if (min < 48 * 60) return fill(t.since_h, { n: Math.round(min / 60) });
    return fill(t.since_d, { n: Math.round(min / 1440) });
  }

  _render() {
    const h = this._hass, c = this._config;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card></ha-card>`;
      this.shadowRoot.querySelector("ha-card").addEventListener("click", (ev) => {
        const b = ev.target.closest("[data-info]");
        if (b) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: b.dataset.info }, bubbles: true, composed: true }));
      });
    }
    /* Liste nur neu suchen, wenn sich die Menge der Entitäten ändert */
    const count = Object.keys(h.states).length;
    if (!this._items || this._itemsFor !== h.entities || this._count !== count) {
      this._items = buildItems(h, c);
      this._itemsFor = h.entities;
      this._count = count;
    }
    const items = this._items.map((it) => ({ ...it, open: this._open(it) }));
    const sig = langOf(h) + "|" + Math.floor(Date.now() / 60000) + "|" + items.map((i) => i.id + (i.open === null ? "?" : i.open ? 1 : 0) + (h.states[i.id]?.last_changed || "")).join(",");
    if (sig === this._sig) return;
    this._sig = sig;

    const t = this._t;
    const card = this.shadowRoot.querySelector("ha-card");
    card.style.setProperty("--az-ok", c.colors.ok);
    card.style.setProperty("--az-open", c.colors.open);
    card.style.setProperty("--az-unknown", c.colors.unknown);
    if (!items.length) { card.innerHTML = `<div class="empty">${esc(t.nothing)}</div>`; return; }

    const open = items.filter((i) => i.open === true).sort((a, b) => new Date(h.states[b.id].last_changed) - new Date(h.states[a.id].last_changed));
    const na = items.filter((i) => i.open === null);
    const state = open.length ? "open" : na.length ? "unknown" : "ok";
    const big = open.length ? (open.length === 1 ? t.open_one : fill(t.open_n, { n: open.length })) : t.all_closed;
    const sub = [fill(t.checked, { n: items.length })];
    if (na.length) sub.push(na.length === 1 ? t.unknown_one : fill(t.unknown_n, { n: na.length }));
    const icon = state === "open" ? "mdi:alert" : state === "unknown" ? "mdi:help" : "mdi:check-bold";
    let html = `<div class="head"><div class="badge" style="background:${esc(c.colors[state])}"><ha-icon icon="${icon}"></ha-icon></div>`
      + `<div class="txt">${c.title ? `<div class="title">${esc(c.title)}</div>` : ""}<div class="big">${esc(big)}</div><div class="sub">${esc(sub.join(" · "))}</div></div></div>`;

    if (open.length) {
      html += `<div class="opens">` + open.map((i) => `<button class="o" data-info="${esc(i.id)}"><ha-icon icon="${ICONS[i.kind][1]}"></ha-icon>`
        + `<span class="n">${esc(this._name(i.id))}</span><span class="w">${esc(i.kind === "lock" ? t.unlocked : t.open)} · ${esc(this._since(i.id))}</span></button>`).join("") + `</div>`;
    }
    if (c.show_all) {
      html += `<div class="groups">`;
      for (const k of KIND_ORDER) {
        const g = items.filter((i) => i.kind === k).sort((a, b) => this._name(a.id).localeCompare(this._name(b.id)));
        if (!g.length) continue;
        html += `<div class="g"><div class="k">${esc(t[k])}</div><div class="chips">` + g.map((i) => {
          const word = i.open === null ? t.no_report : i.kind === "lock" ? (i.open ? t.unlocked : t.locked) : i.open ? t.open : t.closed;
          return `<button class="c ${i.open === null ? "na" : i.open ? "open" : ""}" data-info="${esc(i.id)}" title="${esc(word)}">`
            + `<ha-icon icon="${i.open === null ? "mdi:help-circle-outline" : ICONS[i.kind][i.open ? 1 : 0]}"></ha-icon>${esc(this._name(i.id))}</button>`;
        }).join("") + `</div></div>`;
      }
      html += `</div>`;
    }
    card.innerHTML = html;
  }
}

/* ---------- Einstellungsdialog ---------- */

const kinds = [{ domain: "binary_sensor" }, { domain: "lock" }, { domain: "cover" }];
const SCHEMA = [
  { name: "title", selector: { text: {} } },
  { name: "label", selector: { label: { multiple: true } } },
  { name: "exclude", selector: { entity: { multiple: true, filter: kinds } } },
  { name: "include", selector: { entity: { multiple: true, filter: kinds } } },
  { name: "locks", selector: { boolean: {} } },
  { name: "show_all", selector: { boolean: {} } },
];

class AllesZuCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = { ...config };
    this._draw();
  }

  set hass(hass) {
    this._hass = hass;
    this._draw();
  }

  _draw() {
    if (!this._hass || !this._config) return;
    const t = I18N[langOf(this._hass)];
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        const v = ev.detail.value || {};
        const config = { ...this._config };
        for (const s of SCHEMA) {
          const x = v[s.name];
          if (x == null || x === "" || (Array.isArray(x) && !x.length) || x === DEFAULTS[s.name]) delete config[s.name];
          else config[s.name] = x;
        }
        this._config = config;
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
    }
    const c = this._config;
    this._form.hass = this._hass;
    this._form.schema = SCHEMA;
    this._form.computeLabel = (s) => t.labels[s.name] || s.name;
    this._form.data = { title: c.title || "", label: list(c.label), exclude: list(c.exclude), include: list(c.include), locks: c.locks !== false, show_all: c.show_all !== false };
  }
}

if (!customElements.get("alleszu-card")) customElements.define("alleszu-card", AllesZuCard);
if (!customElements.get("alleszu-card-editor")) customElements.define("alleszu-card-editor", AllesZuCardEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "alleszu-card")) {
  window.customCards.push({
    type: "alleszu-card",
    name: "Alles zu?",
    description: I18N[String(navigator.language || "en").toLowerCase().startsWith("de") ? "de" : "en"].description,
    preview: true,
    documentationURL: "https://github.com/orohde/alleszu-card",
  });
}

console.info(`%c ALLESZU-CARD %c ${VERSION} `, "background:#43a047;color:#fff;font-weight:700", "background:#333;color:#fff");
