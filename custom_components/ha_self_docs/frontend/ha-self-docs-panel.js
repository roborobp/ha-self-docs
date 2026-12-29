import { escapeHtml, renderMarkdown } from "./markdown.js?v=0.3.0";

const STYLES = `
  :host {
    display: block;
    min-height: 100vh;
    background: var(--primary-background-color, #111318);
    color: var(--primary-text-color, #e5e7eb);
    font-family: var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif);
    --sd-surface: var(--card-background-color, #1c1f26);
    --sd-surface-alt: var(--secondary-background-color, #252933);
    --sd-border: var(--divider-color, rgba(255, 255, 255, 0.12));
    --sd-accent: var(--primary-color, #03a9f4);
    --sd-muted: var(--secondary-text-color, #9ca3af);
    --sd-danger: var(--error-color, #ef4444);
    --sd-radius: var(--ha-card-border-radius, 12px);
    box-sizing: border-box;
  }

  *, *::before, *::after {
    box-sizing: border-box;
  }

  .header {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 0 16px;
    height: 56px;
    background: var(--app-header-background-color, var(--sd-surface));
    color: var(--app-header-text-color, var(--primary-text-color));
    border-bottom: 1px solid var(--sd-border);
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .title {
    font-size: 20px;
    font-weight: 500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin: 0;
  }

  .version-pill {
    font-size: 11px;
    padding: 2px 7px;
    border-radius: 999px;
    background: var(--sd-surface-alt);
    color: var(--sd-muted);
    border: 1px solid var(--sd-border);
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .container {
    max-width: 1180px;
    margin: 0 auto;
    padding: 16px 20px 64px;
  }

  .tabs {
    display: flex;
    gap: 6px;
    margin-bottom: 16px;
    border-bottom: 1px solid var(--sd-border);
    padding-bottom: 8px;
  }

  .tab {
    border: none;
    background: transparent;
    color: var(--sd-muted);
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    padding: 8px 14px;
    border-radius: 8px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    transition: background 0.15s ease, color 0.15s ease;
  }

  .tab:hover {
    background: var(--sd-surface-alt);
    color: var(--primary-text-color);
  }

  .tab.active {
    background: color-mix(in srgb, var(--sd-accent) 18%, transparent);
    color: var(--sd-accent);
  }

  .count-badge {
    font-size: 11px;
    padding: 1px 7px;
    border-radius: 999px;
    background: var(--sd-surface-alt);
    color: var(--sd-muted);
  }

  .tab.active .count-badge {
    background: color-mix(in srgb, var(--sd-accent) 26%, transparent);
    color: var(--sd-accent);
  }

  .btn {
    border: 1px solid var(--sd-border);
    background: var(--sd-surface);
    color: var(--primary-text-color);
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    padding: 7px 13px;
    border-radius: 8px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
  }

  .btn:hover {
    background: var(--sd-surface-alt);
  }

  .btn-primary {
    background: var(--sd-accent);
    border-color: var(--sd-accent);
    color: #fff;
  }

  .btn-primary:hover {
    filter: brightness(1.08);
    background: var(--sd-accent);
  }

  .btn-danger {
    color: var(--sd-danger);
    border-color: color-mix(in srgb, var(--sd-danger) 40%, transparent);
  }

  .btn-danger:hover {
    background: color-mix(in srgb, var(--sd-danger) 14%, transparent);
  }

  .btn-sm {
    font-size: 12px;
    padding: 4px 9px;
    border-radius: 6px;
  }

  .btn-icon {
    padding: 4px 8px;
    font-size: 13px;
    background: transparent;
    border: 1px solid transparent;
    color: var(--sd-muted);
    border-radius: 6px;
    cursor: pointer;
  }

  .btn-icon:hover {
    background: var(--sd-surface-alt);
    color: var(--primary-text-color);
  }

  .btn-icon.pinned {
    color: var(--sd-accent);
  }

  .btn-icon.danger:hover {
    color: var(--sd-danger);
  }

  .btn-icon.promote:hover {
    color: #22c55e;
  }

  .filter-bar {
    background: var(--sd-surface);
    border: 1px solid var(--sd-border);
    border-radius: var(--sd-radius);
    padding: 12px 14px;
    margin-bottom: 18px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .filter-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }

  .search-input {
    flex: 1 1 240px;
    min-width: 180px;
    padding: 8px 12px;
    border-radius: 8px;
    border: 1px solid var(--sd-border);
    background: var(--sd-surface-alt);
    color: var(--primary-text-color);
    font: inherit;
    font-size: 14px;
  }

  .select-input, .text-input, .textarea-input {
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid var(--sd-border);
    background: var(--sd-surface-alt);
    color: var(--primary-text-color);
    font: inherit;
    font-size: 14px;
  }

  .search-input:focus, .select-input:focus, .text-input:focus, .textarea-input:focus {
    outline: 2px solid color-mix(in srgb, var(--sd-accent) 55%, transparent);
    border-color: var(--sd-accent);
  }

  .chip-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }

  .chip {
    border: 1px solid var(--sd-border);
    background: var(--sd-surface-alt);
    color: var(--primary-text-color);
    font: inherit;
    font-size: 12px;
    padding: 3px 9px;
    border-radius: 999px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  .chip:hover {
    border-color: var(--sd-accent);
  }

  .chip.active {
    background: color-mix(in srgb, var(--sd-accent) 20%, transparent);
    border-color: var(--sd-accent);
    color: var(--sd-accent);
  }

  .chip-entity {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px;
    background: color-mix(in srgb, var(--sd-accent) 10%, transparent);
    border-color: color-mix(in srgb, var(--sd-accent) 30%, transparent);
    color: var(--sd-accent);
  }

  .chip-entity.is-missing {
    border-color: color-mix(in srgb, var(--sd-danger) 55%, transparent);
    color: var(--sd-danger);
    background: color-mix(in srgb, var(--sd-danger) 10%, transparent);
  }

  .chip-entity.is-warn {
    border-color: color-mix(in srgb, #f59e0b 55%, transparent);
  }

  .entity-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  .entity-dot.ok {
    background: #22c55e;
  }

  .entity-dot.warn {
    background: #f59e0b;
  }

  .entity-dot.missing {
    background: var(--sd-danger);
  }

  .import-summary {
    background: var(--sd-surface-alt);
    border: 1px solid var(--sd-border);
    border-radius: 8px;
    padding: 10px 12px;
    font-size: 13px;
    margin-bottom: 12px;
  }

  .radio-group {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 12px;
  }

  .radio-option {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 9px 11px;
    border: 1px solid var(--sd-border);
    border-radius: 8px;
    background: var(--sd-surface-alt);
    cursor: pointer;
    font-size: 13px;
  }

  .radio-option strong {
    display: block;
    margin-bottom: 2px;
  }

  .radio-option small {
    color: var(--sd-muted);
    font-size: 12px;
  }

  .cat-badge {
    font-size: 11px;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 6px;
    background: color-mix(in srgb, var(--sd-accent) 16%, transparent);
    color: var(--sd-accent);
    white-space: nowrap;
  }

  .prio-badge {
    font-size: 11px;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 999px;
    white-space: nowrap;
  }

  .prio-high {
    background: color-mix(in srgb, var(--sd-danger) 18%, transparent);
    color: var(--sd-danger);
  }

  .prio-medium {
    background: color-mix(in srgb, #f59e0b 18%, transparent);
    color: #f59e0b;
  }

  .prio-low {
    background: var(--sd-surface-alt);
    color: var(--sd-muted);
    border: 1px solid var(--sd-border);
  }

  .status-badge {
    font-size: 11px;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 6px;
    background: color-mix(in srgb, #14b8a6 18%, transparent);
    color: #14b8a6;
    white-space: nowrap;
  }

  .group-block {
    background: var(--sd-surface);
    border: 1px solid var(--sd-border);
    border-radius: var(--sd-radius);
    margin-bottom: 14px;
    overflow: hidden;
  }

  .group-block > summary {
    list-style: none;
    cursor: pointer;
    padding: 12px 16px;
    font-size: 15px;
    font-weight: 600;
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: var(--sd-surface);
    user-select: none;
  }

  .group-block > summary::-webkit-details-marker {
    display: none;
  }

  .group-block > summary:hover {
    background: var(--sd-surface-alt);
  }

  .group-meta {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--sd-muted);
    font-size: 12px;
    font-weight: 400;
  }

  .group-chevron {
    display: inline-block;
    font-size: 13px;
    color: var(--sd-muted);
    transition: transform 0.15s ease;
  }

  .group-block[open] > summary .group-chevron {
    transform: rotate(90deg);
  }

  .group-items {
    border-top: 1px solid var(--sd-border);
    padding: 10px 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .section-heading {
    margin: 20px 0 10px;
    font-size: 14px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--sd-muted);
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .entry-card {
    background: var(--sd-surface);
    border: 1px solid var(--sd-border);
    border-radius: 10px;
    overflow: hidden;
  }

  .group-items .entry-card {
    background: color-mix(in srgb, var(--sd-surface-alt) 55%, var(--sd-surface));
  }

  .entry-card.is-pinned {
    border-color: color-mix(in srgb, var(--sd-accent) 45%, transparent);
  }

  .entry-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    padding: 12px 14px;
    cursor: pointer;
  }

  .entry-title-wrap {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    min-width: 0;
    flex: 1;
  }

  .entry-title {
    font-size: 15px;
    font-weight: 500;
    line-height: 1.35;
  }

  .entry-date {
    font-size: 12px;
    color: var(--sd-muted);
  }

  .entry-actions {
    display: flex;
    align-items: center;
    gap: 2px;
    flex-shrink: 0;
  }

  .entry-body {
    padding: 0 14px 14px;
    border-top: 1px solid var(--sd-border);
  }

  .md {
    font-size: 14px;
    line-height: 1.55;
    padding-top: 10px;
    word-break: break-word;
  }

  .md p { margin: 0 0 8px; }
  .md p:last-child { margin-bottom: 0; }
  .md h1, .md h2, .md h3, .md h4 { margin: 12px 0 6px; font-weight: 600; }
  .md h1 { font-size: 18px; }
  .md h2 { font-size: 16px; }
  .md h3 { font-size: 15px; }
  .md h4 { font-size: 14px; }
  .md ul, .md ol { margin: 6px 0 10px; padding-left: 22px; }
  .md li { margin: 3px 0; }
  .md code {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12.5px;
    padding: 1px 5px;
    border-radius: 4px;
    background: var(--sd-surface-alt);
    border: 1px solid var(--sd-border);
  }
  .md pre {
    margin: 8px 0;
    padding: 10px 12px;
    border-radius: 8px;
    background: var(--sd-surface-alt);
    border: 1px solid var(--sd-border);
    overflow-x: auto;
  }
  .md pre code {
    padding: 0;
    border: none;
    background: transparent;
    font-size: 12.5px;
    line-height: 1.45;
  }
  .md blockquote {
    margin: 8px 0;
    padding: 6px 12px;
    border-left: 3px solid var(--sd-accent);
    background: var(--sd-surface-alt);
    border-radius: 0 6px 6px 0;
    color: var(--sd-muted);
  }
  .md hr {
    border: none;
    border-top: 1px solid var(--sd-border);
    margin: 12px 0;
  }
  .sd-table-wrap {
    overflow-x: auto;
    margin: 8px 0;
  }
  .md table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
  }
  .md th, .md td {
    padding: 6px 10px;
    border: 1px solid var(--sd-border);
    text-align: left;
  }
  .md th {
    background: var(--sd-surface-alt);
    font-weight: 600;
  }
  .sd-link {
    color: var(--sd-accent);
    text-decoration: none;
  }
  .sd-link:hover {
    text-decoration: underline;
  }

  .meta-footer {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px dashed var(--sd-border);
    font-size: 12px;
  }

  .meta-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }

  .meta-label {
    color: var(--sd-muted);
    font-weight: 500;
    margin-right: 2px;
  }

  .empty-state {
    background: var(--sd-surface);
    border: 1px dashed var(--sd-border);
    border-radius: var(--sd-radius);
    padding: 40px 20px;
    text-align: center;
    color: var(--sd-muted);
  }

  .banner-error {
    background: color-mix(in srgb, var(--sd-danger) 15%, var(--sd-surface));
    border: 1px solid color-mix(in srgb, var(--sd-danger) 45%, transparent);
    color: var(--primary-text-color);
    padding: 10px 14px;
    border-radius: 8px;
    margin-bottom: 14px;
    font-size: 13px;
  }

  .toast {
    position: fixed;
    right: 20px;
    bottom: 20px;
    z-index: 60;
    background: var(--sd-surface);
    border: 1px solid var(--sd-accent);
    color: var(--primary-text-color);
    padding: 10px 16px;
    border-radius: 10px;
    font-size: 13px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  }

  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 50;
    background: rgba(0, 0, 0, 0.6);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }

  .modal {
    width: 100%;
    max-width: 760px;
    max-height: 92vh;
    overflow-y: auto;
    background: var(--sd-surface);
    border: 1px solid var(--sd-border);
    border-radius: 14px;
    padding: 20px;
    box-shadow: 0 18px 48px rgba(0, 0, 0, 0.5);
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 14px;
  }

  .modal-header h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 500;
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 12px;
    margin-bottom: 12px;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-bottom: 12px;
  }

  .field label {
    font-size: 12px;
    font-weight: 500;
    color: var(--sd-muted);
  }

  .textarea-input {
    min-height: 180px;
    resize: vertical;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13px;
    line-height: 1.5;
  }

  .editor-tabs {
    display: flex;
    gap: 6px;
    margin-bottom: 6px;
  }

  .preview-box {
    min-height: 180px;
    padding: 10px 12px;
    border-radius: 8px;
    border: 1px solid var(--sd-border);
    background: var(--sd-surface-alt);
  }

  .modal-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 16px;
    padding-top: 12px;
    border-top: 1px solid var(--sd-border);
  }

  .checkbox-label {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    cursor: pointer;
  }

  .ac-wrap {
    position: relative;
  }

  .ac-input-row {
    display: flex;
    gap: 6px;
  }

  .ac-input-row .text-input {
    flex: 1;
    min-width: 0;
  }

  .ac-menu {
    position: absolute;
    left: 0;
    right: 0;
    bottom: calc(100% + 4px);
    z-index: 30;
    max-height: 220px;
    overflow-y: auto;
    background: var(--sd-surface);
    border: 1px solid var(--sd-accent);
    border-radius: 10px;
    box-shadow: 0 -10px 28px rgba(0, 0, 0, 0.45);
    padding: 4px;
  }

  .ac-item {
    width: 100%;
    border: none;
    background: transparent;
    color: var(--primary-text-color);
    font: inherit;
    text-align: left;
    padding: 7px 9px;
    border-radius: 7px;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .ac-item:hover,
  .ac-item.active {
    background: color-mix(in srgb, var(--sd-accent) 18%, transparent);
  }

  .ac-item-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 13px;
    font-weight: 500;
  }

  .ac-item-sub {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px;
    color: var(--sd-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .ac-state {
    font-size: 11px;
    padding: 1px 6px;
    border-radius: 999px;
    background: var(--sd-surface-alt);
    color: var(--sd-muted);
    flex-shrink: 0;
  }

  .selected-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 6px;
    min-height: 24px;
  }

  .chip-removable {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    max-width: 100%;
    cursor: default;
  }

  .chip-removable span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 240px;
  }

  .chip-remove {
    border: none;
    background: transparent;
    color: inherit;
    cursor: pointer;
    padding: 0 2px;
    font-size: 12px;
    opacity: 0.75;
    line-height: 1;
  }

  .chip-remove:hover {
    opacity: 1;
    color: var(--sd-danger);
  }

  @media (max-width: 680px) {
    .container { padding: 12px 12px 60px; }
    .version-pill { display: none; }
    .header-actions .hide-mobile { display: none; }
  }
`;

function todayLocal() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseTagsInput(raw) {
  return String(raw ?? "")
    .split(",")
    .map((t) => t.trim().replace(/^#/, "").toLowerCase())
    .filter(Boolean);
}

function parseEntitiesInput(raw) {
  return String(raw ?? "")
    .split(/[\n,]+/)
    .map((e) => e.trim())
    .filter(Boolean);
}

function parseLinksInput(raw) {
  return String(raw ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      if (line.includes("|")) {
        const idx = line.indexOf("|");
        const label = line.slice(0, idx).trim();
        const url = line.slice(idx + 1).trim();
        return { label: label || url, url };
      }
      return { label: line, url: line };
    })
    .filter((l) => l.url);
}

class HaSelfDocsPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._panel = null;
    this._narrow = false;
    this._unsubEvents = null;
    this._loading = false;
    this._error = "";
    this._toast = "";
    this._toastTimer = null;
    this._searchTimer = null;

    this._data = {
      changelog: [],
      docs: [],
      roadmap: [],
      categories: [],
      doc_sections: [],
      roadmap_statuses: ["In Progress", "Idea", "Blocked", "Done"],
      roadmap_priorities: ["High", "Medium", "Low"],
    };

    this._tab = "changelog"; // "changelog" | "docs" | "roadmap"
    this._search = "";
    this._categoryFilter = "";
    this._sectionFilter = "";
    this._statusFilter = "";
    this._priorityFilter = "";
    this._tagFilter = "";
    this._pinnedOnly = false;
    this._expandedIds = new Set();
    this._openDocSections = new Set(); // docs sections start collapsed by default
    this._changelogDateState = new Map(); // explicit open/close overrides for changelog dates
    this._roadmapStatusState = new Map(); // explicit open/close overrides for roadmap statuses
    this._modal = null; // { kind, isEdit, item, preview }
    this._importModal = null; // { filename, payload, counts, mode }
    this._onGlobalKeyDown = this._handleGlobalKeyDown.bind(this);
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first && hass) {
      this._loadData();
      this._subscribeEvents();
    }
    const menuBtn = this.shadowRoot.querySelector("ha-menu-button");
    if (menuBtn) {
      menuBtn.hass = hass;
      menuBtn.narrow = this._narrow;
    }
  }

  set panel(panel) {
    this._panel = panel;
    this._render();
  }

  set narrow(narrow) {
    this._narrow = Boolean(narrow);
    const menuBtn = this.shadowRoot.querySelector("ha-menu-button");
    if (menuBtn) menuBtn.narrow = this._narrow;
  }

  connectedCallback() {
    this._render();
    window.addEventListener("keydown", this._onGlobalKeyDown);
    if (this._hass && !this._unsubEvents) {
      this._subscribeEvents();
    }
  }

  disconnectedCallback() {
    window.removeEventListener("keydown", this._onGlobalKeyDown);
    if (this._unsubEvents) {
      Promise.resolve(this._unsubEvents).then((unsub) => {
        if (typeof unsub === "function") unsub();
      });
      this._unsubEvents = null;
    }
    if (this._toastTimer) clearTimeout(this._toastTimer);
    if (this._searchTimer) clearTimeout(this._searchTimer);
  }

  _handleGlobalKeyDown(e) {
    if (e.key === "Escape") {
      if (this._importModal) {
        e.preventDefault();
        this._importModal = null;
        this._render();
        return;
      }
      if (this._modal) {
        if (this._modal.ac?.field) {
          e.preventDefault();
          this._hideAcMenu();
          return;
        }
        e.preventDefault();
        this._modal = null;
        this._render();
        return;
      }
      return;
    }

    if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (this._modal || this._importModal) return;
      const target = e.composedPath ? e.composedPath()[0] : e.target;
      const tag = target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }
      const searchEl = this.shadowRoot.getElementById("search-input");
      if (searchEl) {
        e.preventDefault();
        searchEl.focus();
        searchEl.select();
      }
    }
  }

  _getEntityHealth(entityId) {
    if (!this._hass?.states) {
      return { cls: "", dot: "", tooltip: "Open More Info" };
    }
    const stateObj = this._hass.states[entityId];
    if (!stateObj) {
      return {
        cls: "is-missing",
        dot: "missing",
        tooltip: "Missing from Home Assistant (renamed or removed) — Click for More Info",
      };
    }
    if (stateObj.state === "unavailable" || stateObj.state === "unknown") {
      return {
        cls: "is-warn",
        dot: "warn",
        tooltip: `State: ${stateObj.state} — Click for More Info`,
      };
    }
    return {
      cls: "",
      dot: "ok",
      tooltip: `State: ${stateObj.state} — Click for More Info`,
    };
  }

  async _exportJson() {
    try {
      const res = await this._hass.callWS({ type: "ha_self_docs/export_json" });
      const blob = new Blob([JSON.stringify(res.backup || {}, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ha-self-docs-backup-${todayLocal()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      this._showToast("Exported JSON backup");
    } catch (err) {
      this._error = err?.message || String(err);
      this._render();
    }
  }

  async _handleImportFile(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const inner = parsed && typeof parsed.data === "object" && parsed.data ? parsed.data : parsed;
      const hasAnyList =
        inner &&
        (Array.isArray(inner.changelog) ||
          Array.isArray(inner.docs) ||
          Array.isArray(inner.roadmap));
      if (!hasAnyList) {
        throw new Error("Invalid backup JSON: expected changelog, docs, or roadmap array.");
      }
      this._importModal = {
        filename: file.name,
        payload: parsed,
        counts: {
          changelog: Array.isArray(inner.changelog) ? inner.changelog.length : 0,
          docs: Array.isArray(inner.docs) ? inner.docs.length : 0,
          roadmap: Array.isArray(inner.roadmap) ? inner.roadmap.length : 0,
        },
        mode: "merge",
      };
      this._error = "";
      this._render();
    } catch (err) {
      this._error = err?.message || String(err);
      this._render();
    }
  }

  async _confirmImportJson() {
    if (!this._importModal) return;
    const { payload, mode } = this._importModal;
    try {
      const res = await this._hass.callWS({
        type: "ha_self_docs/import_json",
        payload,
        mode,
      });
      const c = res?.imported || { changelog: 0, docs: 0, roadmap: 0 };
      this._importModal = null;
      this._showToast(
        `Imported ${c.changelog} changelog, ${c.docs} docs, ${c.roadmap} roadmap (${mode})`
      );
    } catch (err) {
      this._error = err?.message || String(err);
      this._importModal = null;
      this._render();
    }
  }

  _renderImportModal() {
    if (!this._importModal) return "";
    const { filename, counts, mode } = this._importModal;
    return `
      <div class="modal-backdrop" id="import-backdrop">
        <div class="modal" role="dialog" aria-modal="true" aria-label="Import JSON Backup" style="max-width:520px;">
          <div class="modal-header">
            <h2>Import JSON Backup</h2>
            <button class="btn-icon" id="import-close" aria-label="Close">✕</button>
          </div>
          <div class="import-summary">
            <strong>${escapeHtml(filename)}</strong><br />
            Found <strong>${counts.changelog}</strong> changelog entries,
            <strong>${counts.docs}</strong> reference docs, and
            <strong>${counts.roadmap}</strong> roadmap items.
          </div>
          <div class="radio-group">
            <label class="radio-option">
              <input type="radio" name="import-mode" value="merge" ${mode === "merge" ? "checked" : ""} />
              <div>
                <strong>Merge (Recommended)</strong>
                <small>Keeps existing items, adds new ones, and updates items with matching IDs.</small>
              </div>
            </label>
            <label class="radio-option">
              <input type="radio" name="import-mode" value="replace" ${mode === "replace" ? "checked" : ""} />
              <div>
                <strong>Replace all existing data</strong>
                <small>Overwrites all current changelog entries, docs, and roadmap items with this backup.</small>
              </div>
            </label>
          </div>
          <div class="modal-footer" style="justify-content:flex-end;">
            <button type="button" class="btn" id="import-cancel">Cancel</button>
            <button type="button" class="btn ${mode === "replace" ? "btn-danger" : "btn-primary"}" id="import-confirm">
              ${mode === "replace" ? "Replace & Import" : "Merge & Import"}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  _subscribeEvents() {
    if (!this._hass?.connection?.subscribeEvents) return;
    this._unsubEvents = this._hass.connection.subscribeEvents(() => {
      this._loadData();
    }, "ha_self_docs_updated");
  }

  _showToast(message) {
    this._toast = message;
    this._render();
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this._toast = "";
      this._render();
    }, 2800);
  }

  async _loadData() {
    if (!this._hass) return;
    this._loading = true;
    this._error = "";
    try {
      const res = await this._hass.callWS({ type: "ha_self_docs/get_all" });
      this._data = {
        changelog: res.changelog || [],
        docs: res.docs || [],
        roadmap: res.roadmap || [],
        categories: res.categories || [],
        doc_sections: res.doc_sections || [],
        roadmap_statuses: res.roadmap_statuses || ["In Progress", "Idea", "Blocked", "Done"],
        roadmap_priorities: res.roadmap_priorities || ["High", "Medium", "Low"],
      };
    } catch (err) {
      this._error = err?.message || String(err);
    } finally {
      this._loading = false;
      this._render();
    }
  }

  _getAllTagsForActiveTab() {
    const items =
      this._tab === "changelog"
        ? this._data.changelog
        : this._tab === "docs"
          ? this._data.docs
          : this._data.roadmap;
    const counts = new Map();
    for (const item of items) {
      for (const tag of item.tags || []) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }

  _getFilteredChangelog() {
    const q = this._search.trim().toLowerCase();
    return this._data.changelog.filter((e) => {
      if (this._pinnedOnly && !e.pinned) return false;
      if (this._categoryFilter && e.category !== this._categoryFilter) return false;
      if (this._tagFilter && !(e.tags || []).includes(this._tagFilter)) return false;
      if (q) {
        const hay = [
          e.title,
          e.body,
          e.category,
          e.date,
          ...(e.tags || []),
          ...(e.entities || []),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  _getFilteredDocs() {
    const q = this._search.trim().toLowerCase();
    return this._data.docs.filter((d) => {
      if (this._pinnedOnly && !d.pinned) return false;
      if (this._sectionFilter && d.section !== this._sectionFilter) return false;
      if (this._tagFilter && !(d.tags || []).includes(this._tagFilter)) return false;
      if (q) {
        const hay = [
          d.title,
          d.content,
          d.section,
          ...(d.tags || []),
          ...(d.entities || []),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  _getFilteredRoadmap() {
    const q = this._search.trim().toLowerCase();
    return this._data.roadmap.filter((item) => {
      if (this._pinnedOnly && !item.pinned) return false;
      if (this._statusFilter && item.status !== this._statusFilter) return false;
      if (this._priorityFilter && item.priority !== this._priorityFilter) return false;
      if (this._tagFilter && !(item.tags || []).includes(this._tagFilter)) return false;
      if (q) {
        const hay = [
          item.title,
          item.notes,
          item.status,
          item.priority,
          item.category,
          ...(item.tags || []),
          ...(item.entities || []),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  _hasActiveFilters() {
    return Boolean(
      this._search.trim() ||
        this._tagFilter ||
        this._pinnedOnly ||
        (this._tab === "changelog"
          ? this._categoryFilter
          : this._tab === "docs"
            ? this._sectionFilter
            : this._statusFilter || this._priorityFilter)
    );
  }

  _clearFilters() {
    this._search = "";
    this._categoryFilter = "";
    this._sectionFilter = "";
    this._statusFilter = "";
    this._priorityFilter = "";
    this._tagFilter = "";
    this._pinnedOnly = false;
    this._render();
  }

  _openMoreInfo(entityId) {
    this.dispatchEvent(
      new CustomEvent("hass-more-info", {
        bubbles: true,
        composed: true,
        detail: { entityId },
      })
    );
  }

  _navigateInternal(path) {
    window.history.pushState(null, "", path);
    window.dispatchEvent(new Event("location-changed"));
  }

  async _exportMarkdown() {
    try {
      const res = await this._hass.callWS({ type: "ha_self_docs/export_markdown" });
      const blob = new Blob([res.markdown || ""], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ha-self-docs-${todayLocal()}.md`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      this._showToast("Exported Markdown file");
    } catch (err) {
      this._error = err?.message || String(err);
      this._render();
    }
  }

  async _togglePin(kind, item) {
    try {
      if (kind === "changelog") {
        await this._hass.callWS({
          type: "ha_self_docs/update_changelog",
          entry_id: item.id,
          pinned: !item.pinned,
        });
      } else if (kind === "docs") {
        await this._hass.callWS({
          type: "ha_self_docs/save_doc",
          doc_id: item.id,
          title: item.title,
          content: item.content || "",
          section: item.section || "General",
          tags: item.tags || [],
          entities: item.entities || [],
          edit_links: item.edit_links || [],
          pinned: !item.pinned,
        });
      } else {
        await this._hass.callWS({
          type: "ha_self_docs/update_roadmap",
          item_id: item.id,
          pinned: !item.pinned,
        });
      }
    } catch (err) {
      this._error = err?.message || String(err);
      this._render();
    }
  }

  async _deleteItem(kind, item) {
    const label =
      kind === "changelog"
        ? "changelog entry"
        : kind === "docs"
          ? "reference doc"
          : "roadmap item";
    if (!window.confirm(`Delete this ${label}?\n\n"${item.title}"`)) return;
    try {
      await this._hass.callWS(
        kind === "changelog"
          ? { type: "ha_self_docs/delete_changelog", entry_id: item.id }
          : kind === "docs"
            ? { type: "ha_self_docs/delete_doc", doc_id: item.id }
            : { type: "ha_self_docs/delete_roadmap", item_id: item.id }
      );
      this._expandedIds.delete(item.id);
      this._showToast(`Deleted ${label}`);
    } catch (err) {
      this._error = err?.message || String(err);
      this._render();
    }
  }

  async _promoteRoadmap(item) {
    if (!window.confirm(`Log "${item.title}" to today's Changelog and mark it Done?`)) return;
    try {
      await this._hass.callWS({
        type: "ha_self_docs/promote_roadmap",
        item_id: item.id,
        mark_done: true,
      });
      this._showToast("Logged to Changelog & marked Done");
    } catch (err) {
      this._error = err?.message || String(err);
      this._render();
    }
  }

  _openModal(kind, item = null) {
    const isEdit = Boolean(item);
    this._modal = {
      kind,
      isEdit,
      preview: false,
      entityQuery: "",
      linkQuery: "",
      ac: { field: null, index: 0, items: [] },
      draft: {
        id: item?.id || "",
        title: item?.title || "",
        date: item?.date || todayLocal(),
        category: item?.category || this._data.categories[0] || "Automation",
        section: item?.section || this._data.doc_sections[0] || "General",
        isCustomCategory: false,
        customCategory: "",
        isCustomSection: false,
        customSection: "",
        status: item?.status || "Idea",
        priority: item?.priority || "Medium",
        tags: (item?.tags || []).join(", "),
        entities: [...(item?.entities || [])],
        edit_links: (item?.edit_links || []).map((l) => ({
          label: l.label || l.url,
          url: l.url,
        })),
        body:
          kind === "changelog"
            ? item?.body || ""
            : kind === "docs"
              ? item?.content || ""
              : item?.notes || "",
        pinned: Boolean(item?.pinned),
      },
    };
    this._render();
  }

  _getEntitySuggestions(query, excludeList = []) {
    const states = Object.values(this._hass?.states || {});
    const q = String(query || "").trim().toLowerCase();
    const exclude = new Set(excludeList.map((e) => String(e).toLowerCase()));
    const matches = [];
    for (const s of states) {
      const entityId = s?.entity_id || "";
      if (!entityId || exclude.has(entityId.toLowerCase())) continue;
      const name = String(s.attributes?.friendly_name || entityId);
      const idLow = entityId.toLowerCase();
      const nameLow = name.toLowerCase();
      let rank = 0;
      if (q) {
        if (nameLow.startsWith(q) || idLow.startsWith(q)) rank = 0;
        else if (idLow.includes(`.${q}`)) rank = 1;
        else if (nameLow.includes(q) || idLow.includes(q)) rank = 2;
        else continue;
      }
      matches.push({
        entity_id: entityId,
        name,
        state: String(s.state ?? ""),
        rank,
      });
    }
    matches.sort(
      (a, b) => a.rank - b.rank || a.name.localeCompare(b.name) || a.entity_id.localeCompare(b.entity_id)
    );
    return matches.slice(0, q ? 10 : 8);
  }

  _getLinkSuggestions(query, excludeUrls = []) {
    const q = String(query || "").trim().toLowerCase();
    const exclude = new Set(excludeUrls.map((u) => String(u).toLowerCase()));
    const candidates = [];

    for (const s of Object.values(this._hass?.states || {})) {
      const entityId = s?.entity_id || "";
      const friendly = String(s.attributes?.friendly_name || entityId);
      if (entityId.startsWith("automation.") && s.attributes?.id !== undefined) {
        const autoId = String(s.attributes.id);
        candidates.push({
          label: friendly,
          url: `/config/automation/edit/${encodeURIComponent(autoId)}`,
          kind: "Automation",
          search: `${friendly} ${entityId} automation`,
        });
      } else if (entityId.startsWith("script.")) {
        const slug = entityId.slice(7);
        candidates.push({
          label: friendly,
          url: `/config/script/edit/${encodeURIComponent(slug)}`,
          kind: "Script",
          search: `${friendly} ${entityId} script`,
        });
      } else if (entityId.startsWith("scene.") && s.attributes?.id !== undefined) {
        const sceneId = String(s.attributes.id);
        candidates.push({
          label: friendly,
          url: `/config/scene/edit/${encodeURIComponent(sceneId)}`,
          kind: "Scene",
          search: `${friendly} ${entityId} scene`,
        });
      }
    }

    for (const [urlPath, panel] of Object.entries(this._hass?.panels || {})) {
      if (panel?.component_name === "lovelace") {
        const title = String(panel.title || urlPath);
        candidates.push({
          label: `${title} Dashboard`,
          url: `/${urlPath}`,
          kind: "Dashboard",
          search: `${title} ${urlPath} dashboard`,
        });
      }
    }

    const shortcuts = [
      ["Helpers", "/config/helpers"],
      ["Automations", "/config/automation/dashboard"],
      ["Scripts", "/config/script/dashboard"],
      ["Scenes", "/config/scene/dashboard"],
      ["Integrations", "/config/integrations/dashboard"],
      ["Devices", "/config/devices/dashboard"],
      ["Entities", "/config/entities"],
      ["Areas, Labels & Zones", "/config/areas/dashboard"],
      ["Dashboards", "/config/lovelace/dashboards"],
      ["Blueprints", "/config/blueprint/dashboard"],
      ["Logs", "/config/logs"],
      ["Backups", "/config/backup"],
      ["Energy", "/config/energy"],
    ];
    for (const [label, url] of shortcuts) {
      candidates.push({
        label,
        url,
        kind: "Settings",
        search: `${label} ${url} config settings`,
      });
    }

    const matches = [];
    const seenUrls = new Set();
    for (const c of candidates) {
      const urlLow = c.url.toLowerCase();
      if (exclude.has(urlLow) || seenUrls.has(urlLow)) continue;
      seenUrls.add(urlLow);
      const labelLow = c.label.toLowerCase();
      const searchLow = c.search.toLowerCase();
      let rank = 0;
      if (q) {
        if (labelLow.startsWith(q)) rank = 0;
        else if (labelLow.includes(q) || urlLow.includes(q)) rank = 1;
        else if (searchLow.includes(q)) rank = 2;
        else continue;
      }
      matches.push({ ...c, rank });
    }
    matches.sort((a, b) => a.rank - b.rank || a.label.localeCompare(b.label));
    return matches.slice(0, q ? 10 : 8);
  }

  _addEntityValues(rawList) {
    if (!this._modal) return;
    const existing = new Set(this._modal.draft.entities.map((e) => e.toLowerCase()));
    for (const raw of rawList) {
      const cleaned = String(raw || "").trim();
      if (cleaned && !existing.has(cleaned.toLowerCase())) {
        existing.add(cleaned.toLowerCase());
        this._modal.draft.entities.push(cleaned);
      }
    }
  }

  _addLinkItem(linkObj) {
    if (!this._modal || !linkObj?.url) return;
    const url = String(linkObj.url).trim();
    const label = String(linkObj.label || url).trim() || url;
    if (!url) return;
    const exists = this._modal.draft.edit_links.some(
      (l) => l.url.toLowerCase() === url.toLowerCase()
    );
    if (!exists) {
      this._modal.draft.edit_links.push({ label, url });
    }
  }

  _renderEntityChipItems() {
    if (!this._modal?.draft.entities.length) return "";
    return this._modal.draft.entities
      .map(
        (ent) => `
          <span class="chip chip-entity chip-removable" title="${escapeHtml(ent)}">
            <span>${escapeHtml(ent)}</span>
            <button type="button" class="chip-remove" aria-label="Remove ${escapeHtml(ent)}" data-remove-entity="${escapeHtml(ent)}">✕</button>
          </span>
        `
      )
      .join("");
  }

  _renderLinkChipItems() {
    if (!this._modal?.draft.edit_links.length) return "";
    return this._modal.draft.edit_links
      .map(
        (lnk, idx) => `
          <span class="chip chip-removable" title="${escapeHtml(lnk.url)}">
            <span>${escapeHtml(lnk.label)}</span>
            <button type="button" class="chip-remove" aria-label="Remove ${escapeHtml(lnk.label)}" data-remove-link-idx="${idx}">✕</button>
          </span>
        `
      )
      .join("");
  }

  _refreshModalChips() {
    const root = this.shadowRoot;
    const entWrap = root.getElementById("m-entity-chips");
    if (entWrap) {
      entWrap.innerHTML = this._renderEntityChipItems();
      entWrap.querySelectorAll("[data-remove-entity]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const target = btn.dataset.removeEntity;
          this._modal.draft.entities = this._modal.draft.entities.filter((e) => e !== target);
          this._refreshModalChips();
        });
      });
    }
    const lnkWrap = root.getElementById("m-link-chips");
    if (lnkWrap) {
      lnkWrap.innerHTML = this._renderLinkChipItems();
      lnkWrap.querySelectorAll("[data-remove-link-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.removeLinkIdx);
          if (!Number.isNaN(idx)) {
            this._modal.draft.edit_links.splice(idx, 1);
            this._refreshModalChips();
          }
        });
      });
    }
  }

  _hideAcMenu(field) {
    if (!this._modal) return;
    if (!field || this._modal.ac.field === field) {
      this._modal.ac = { field: null, index: 0, items: [] };
    }
    const ids = field === "entity" ? ["m-entity-menu"] : field === "link" ? ["m-link-menu"] : ["m-entity-menu", "m-link-menu"];
    for (const id of ids) {
      const el = this.shadowRoot.getElementById(id);
      if (el) {
        el.hidden = true;
        el.innerHTML = "";
      }
    }
  }

  _updateEntityMenu(query = "") {
    if (!this._modal) return;
    const menu = this.shadowRoot.getElementById("m-entity-menu");
    if (!menu) return;
    const items = this._getEntitySuggestions(query, this._modal.draft.entities);
    if (!items.length) {
      this._hideAcMenu("entity");
      return;
    }
    const activeIdx = this._modal.ac.field === "entity" ? Math.min(this._modal.ac.index, items.length - 1) : 0;
    this._modal.ac = { field: "entity", index: activeIdx, items };
    menu.innerHTML = items
      .map(
        (it, idx) => `
          <button type="button" class="ac-item ${idx === activeIdx ? "active" : ""}" data-ac-entity-idx="${idx}">
            <div class="ac-item-top">
              <span>${escapeHtml(it.name)}</span>
              <span class="ac-state">${escapeHtml(it.state)}</span>
            </div>
            <div class="ac-item-sub">${escapeHtml(it.entity_id)}</div>
          </button>
        `
      )
      .join("");
    menu.hidden = false;
    menu.querySelectorAll("[data-ac-entity-idx]").forEach((btn) => {
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        const picked = this._modal?.ac.items[Number(btn.dataset.acEntityIdx)];
        if (!picked) return;
        this._commitEntitySelection(picked.entity_id);
      });
    });
    menu.querySelector(".ac-item.active")?.scrollIntoView({ block: "nearest" });
  }

  _updateLinkMenu(query = "") {
    if (!this._modal) return;
    const menu = this.shadowRoot.getElementById("m-link-menu");
    if (!menu) return;
    const items = this._getLinkSuggestions(
      query,
      this._modal.draft.edit_links.map((l) => l.url)
    );
    if (!items.length) {
      this._hideAcMenu("link");
      return;
    }
    const activeIdx = this._modal.ac.field === "link" ? Math.min(this._modal.ac.index, items.length - 1) : 0;
    this._modal.ac = { field: "link", index: activeIdx, items };
    menu.innerHTML = items
      .map(
        (it, idx) => `
          <button type="button" class="ac-item ${idx === activeIdx ? "active" : ""}" data-ac-link-idx="${idx}">
            <div class="ac-item-top">
              <span>${escapeHtml(it.label)}</span>
              <span class="ac-state">${escapeHtml(it.kind)}</span>
            </div>
            <div class="ac-item-sub">${escapeHtml(it.url)}</div>
          </button>
        `
      )
      .join("");
    menu.hidden = false;
    menu.querySelectorAll("[data-ac-link-idx]").forEach((btn) => {
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        const picked = this._modal?.ac.items[Number(btn.dataset.acLinkIdx)];
        if (!picked) return;
        this._commitLinkSelection(picked);
      });
    });
    menu.querySelector(".ac-item.active")?.scrollIntoView({ block: "nearest" });
  }

  _commitEntitySelection(entityId) {
    this._addEntityValues([entityId]);
    this._modal.entityQuery = "";
    const input = this.shadowRoot.getElementById("m-entity-input");
    if (input) {
      input.value = "";
      input.focus();
    }
    this._hideAcMenu("entity");
    this._refreshModalChips();
  }

  _commitLinkSelection(linkObj) {
    this._addLinkItem(linkObj);
    this._modal.linkQuery = "";
    const input = this.shadowRoot.getElementById("m-link-input");
    if (input) {
      input.value = "";
      input.focus();
    }
    this._hideAcMenu("link");
    this._refreshModalChips();
  }

  _commitRawEntityInput() {
    const input = this.shadowRoot.getElementById("m-entity-input");
    const raw = input?.value ?? this._modal?.entityQuery ?? "";
    const parsed = parseEntitiesInput(raw);
    if (!parsed.length) return;
    this._addEntityValues(parsed);
    this._modal.entityQuery = "";
    if (input) {
      input.value = "";
      input.focus();
    }
    this._hideAcMenu("entity");
    this._refreshModalChips();
  }

  _commitRawLinkInput() {
    const input = this.shadowRoot.getElementById("m-link-input");
    const raw = (input?.value ?? this._modal?.linkQuery ?? "").trim();
    if (!raw) return;
    const parsed = parseLinksInput(raw);
    if (!parsed.length) return;
    for (const lnk of parsed) this._addLinkItem(lnk);
    this._modal.linkQuery = "";
    if (input) {
      input.value = "";
      input.focus();
    }
    this._hideAcMenu("link");
    this._refreshModalChips();
  }

  async _saveModal() {
    if (!this._modal) return;
    const { kind, isEdit, draft } = this._modal;
    const title = draft.title.trim();
    if (!title) {
      this._showToast("Title is required");
      return;
    }

    // Commit any typed but un-submitted entity or link text before saving
    const pendingEnt = parseEntitiesInput(this._modal.entityQuery);
    if (pendingEnt.length) {
      this._addEntityValues(pendingEnt);
      this._modal.entityQuery = "";
    }
    const pendingLinkRaw = String(this._modal.linkQuery || "").trim();
    if (
      pendingLinkRaw &&
      (pendingLinkRaw.includes("|") ||
        pendingLinkRaw.startsWith("/") ||
        pendingLinkRaw.startsWith("http://") ||
        pendingLinkRaw.startsWith("https://"))
    ) {
      for (const lnk of parseLinksInput(pendingLinkRaw)) this._addLinkItem(lnk);
      this._modal.linkQuery = "";
    }

    const payload = {
      title,
      tags: parseTagsInput(draft.tags),
      entities: [...draft.entities],
      edit_links: draft.edit_links.map((l) => ({ label: l.label, url: l.url })),
      pinned: Boolean(draft.pinned),
    };

    const resolvedCategory = draft.isCustomCategory
      ? draft.customCategory.trim() || "Other"
      : draft.category.trim() || "Other";
    const resolvedSection = draft.isCustomSection
      ? draft.customSection.trim() || "General"
      : draft.section.trim() || "General";

    try {
      if (kind === "changelog") {
        payload.date = draft.date.trim() || todayLocal();
        payload.category = resolvedCategory;
        payload.body = draft.body;
        if (isEdit) {
          await this._hass.callWS({
            type: "ha_self_docs/update_changelog",
            entry_id: draft.id,
            ...payload,
          });
        } else {
          await this._hass.callWS({
            type: "ha_self_docs/add_changelog",
            ...payload,
          });
        }
        this._showToast(isEdit ? "Updated changelog entry" : "Added changelog entry");
      } else if (kind === "docs") {
        payload.section = resolvedSection;
        payload.content = draft.body;
        if (draft.id) payload.doc_id = draft.id;
        await this._hass.callWS({
          type: "ha_self_docs/save_doc",
          ...payload,
        });
        this._showToast(isEdit ? "Updated reference doc" : "Saved reference doc");
      } else {
        payload.status = draft.status.trim() || "Idea";
        payload.priority = draft.priority.trim() || "Medium";
        payload.category = resolvedCategory;
        payload.notes = draft.body;
        if (isEdit) {
          await this._hass.callWS({
            type: "ha_self_docs/update_roadmap",
            item_id: draft.id,
            ...payload,
          });
        } else {
          await this._hass.callWS({
            type: "ha_self_docs/add_roadmap",
            ...payload,
          });
        }
        this._showToast(isEdit ? "Updated roadmap item" : "Added roadmap item");
      }
      this._modal = null;
      this._render();
    } catch (err) {
      this._error = err?.message || String(err);
      this._render();
    }
  }

  _renderEntryCard(kind, item, forceExpanded = false, showContext = false) {
    const isExpanded = forceExpanded || this._expandedIds.has(item.id);
    const bodyText =
      kind === "changelog" ? item.body : kind === "docs" ? item.content : item.notes;
    const prioClass =
      kind === "roadmap"
        ? `prio-${String(item.priority || "medium").toLowerCase().replace(/[^a-z]/g, "")}`
        : "";
    const hasMeta =
      (item.tags && item.tags.length > 0) ||
      (item.entities && item.entities.length > 0) ||
      (item.edit_links && item.edit_links.length > 0);

    return `
      <article class="entry-card ${item.pinned ? "is-pinned" : ""}" data-entry-id="${escapeHtml(item.id)}">
        <div class="entry-header" data-toggle-entry="${escapeHtml(item.id)}">
          <div class="entry-title-wrap">
            ${item.pinned ? `<span title="Pinned">📌</span>` : ""}
            <span class="entry-title">${escapeHtml(item.title)}</span>
            ${
              kind === "changelog"
                ? `<span class="cat-badge">${escapeHtml(item.category || "Other")}</span>`
                : kind === "docs"
                  ? showContext
                    ? `<span class="cat-badge">${escapeHtml(item.section || "General")}</span>`
                    : ""
                  : `
                    <span class="prio-badge ${escapeHtml(prioClass)}">${escapeHtml(item.priority || "Medium")}</span>
                    <span class="cat-badge">${escapeHtml(item.category || "Other")}</span>
                    ${showContext ? `<span class="status-badge">${escapeHtml(item.status || "Idea")}</span>` : ""}
                  `
            }
            ${
              kind === "changelog" && (forceExpanded || showContext)
                ? `<span class="entry-date">${escapeHtml(item.date)}</span>`
                : ""
            }
          </div>
          <div class="entry-actions">
            ${
              kind === "roadmap" && item.status !== "Done"
                ? `<button class="btn-icon promote" title="Complete & Log to Changelog" data-action="promote" data-kind="${kind}" data-id="${escapeHtml(item.id)}">✅</button>`
                : ""
            }
            <button class="btn-icon ${item.pinned ? "pinned" : ""}" title="${item.pinned ? "Unpin" : "Pin"}" data-action="pin" data-kind="${kind}" data-id="${escapeHtml(item.id)}">📌</button>
            <button class="btn-icon" title="Edit" data-action="edit" data-kind="${kind}" data-id="${escapeHtml(item.id)}">✏️</button>
            <button class="btn-icon danger" title="Delete" data-action="delete" data-kind="${kind}" data-id="${escapeHtml(item.id)}">🗑️</button>
            <span class="btn-icon" aria-hidden="true">${isExpanded ? "▾" : "▸"}</span>
          </div>
        </div>
        ${
          isExpanded
            ? `
          <div class="entry-body">
            ${bodyText ? `<div class="md">${renderMarkdown(bodyText)}</div>` : ""}
            ${
              hasMeta
                ? `
              <div class="meta-footer">
                ${
                  item.tags?.length
                    ? `<div class="meta-row"><span class="meta-label">Tags:</span>${item.tags
                        .map(
                          (t) =>
                            `<button class="chip ${this._tagFilter === t ? "active" : ""}" data-tag-chip="${escapeHtml(t)}">#${escapeHtml(t)}</button>`
                        )
                        .join("")}</div>`
                    : ""
                }
                ${
                  item.entities?.length
                    ? `<div class="meta-row"><span class="meta-label">Entities:</span>${item.entities
                        .map((ent) => {
                          const h = this._getEntityHealth(ent);
                          return `<button class="chip chip-entity ${h.cls}" title="${escapeHtml(h.tooltip)}" data-entity-chip="${escapeHtml(ent)}">${h.dot ? `<span class="entity-dot ${h.dot}" aria-hidden="true"></span>` : ""}${escapeHtml(ent)}</button>`;
                        })
                        .join("")}</div>`
                    : ""
                }
                ${
                  item.edit_links?.length
                    ? `<div class="meta-row"><span class="meta-label">Links:</span>${item.edit_links
                        .map((lnk) => {
                          const isInternal = String(lnk.url || "").startsWith("/");
                          const url = escapeHtml(lnk.url);
                          return isInternal
                            ? `<a href="${url}" class="sd-link" data-internal-href="${url}">${escapeHtml(lnk.label)}</a>`
                            : `<a href="${url}" class="sd-link" target="_blank" rel="noopener noreferrer">${escapeHtml(lnk.label)}</a>`;
                        })
                        .join(" · ")}</div>`
                    : ""
                }
              </div>
            `
                : ""
            }
          </div>
        `
            : ""
        }
      </article>
    `;
  }

  _getVisibleChangelogDates() {
    const items = this._getFilteredChangelog();
    const dates = new Set();
    for (const entry of items) {
      dates.add(entry.date || "Undated");
    }
    return [...dates].sort((a, b) => b.localeCompare(a));
  }

  _getVisibleDocSections() {
    const docs = this._getFilteredDocs();
    const sections = new Set();
    for (const doc of docs) {
      sections.add(doc.section || "General");
    }
    return [
      ...this._data.doc_sections.filter((s) => sections.has(s)),
      ...[...sections].filter((s) => !this._data.doc_sections.includes(s)),
    ];
  }

  _getVisibleRoadmapStatuses() {
    const items = this._getFilteredRoadmap();
    const statuses = new Set();
    for (const item of items) {
      statuses.add(item.status || "Idea");
    }
    return [
      ...this._data.roadmap_statuses.filter((s) => statuses.has(s)),
      ...[...statuses].filter((s) => !this._data.roadmap_statuses.includes(s)),
    ];
  }

  _isChangelogDateOpen(date, idx, filtering) {
    if (filtering) return true;
    if (this._changelogDateState.has(date)) return this._changelogDateState.get(date);
    return idx < 2;
  }

  _isDocSectionOpen(section, filtering) {
    return filtering || this._openDocSections.has(section);
  }

  _isRoadmapStatusOpen(status, filtering) {
    if (filtering) return true;
    if (this._roadmapStatusState.has(status)) return this._roadmapStatusState.get(status);
    return status === "In Progress";
  }

  _areAllGroupsExpanded() {
    if (this._tab === "changelog") {
      const dates = this._getVisibleChangelogDates();
      if (!dates.length) return false;
      return dates.every((date, idx) => this._isChangelogDateOpen(date, idx, false));
    }
    if (this._tab === "docs") {
      const sections = this._getVisibleDocSections();
      if (!sections.length) return false;
      return sections.every((sec) => this._isDocSectionOpen(sec, false));
    }
    const statuses = this._getVisibleRoadmapStatuses();
    if (!statuses.length) return false;
    return statuses.every((st) => this._isRoadmapStatusOpen(st, false));
  }

  _toggleAllGroups() {
    const expand = !this._areAllGroupsExpanded();
    if (this._tab === "changelog") {
      for (const date of this._getVisibleChangelogDates()) {
        this._changelogDateState.set(date, expand);
      }
    } else if (this._tab === "docs") {
      for (const sec of this._getVisibleDocSections()) {
        if (expand) this._openDocSections.add(sec);
        else this._openDocSections.delete(sec);
      }
    } else {
      for (const st of this._getVisibleRoadmapStatuses()) {
        this._roadmapStatusState.set(st, expand);
      }
    }
    this._render();
  }

  _renderChangelogTab() {
    const items = this._getFilteredChangelog();
    if (!items.length) {
      return `
        <div class="empty-state">
          <p>${this._hasActiveFilters() ? "No changelog entries match your current filters." : "No changelog entries yet. Click <strong>+ New Entry</strong> to log your first change."}</p>
        </div>
      `;
    }

    const filtering = this._hasActiveFilters();
    const pinned = items.filter((e) => e.pinned);
    const byDate = new Map();
    for (const entry of items) {
      const d = entry.date || "Undated";
      if (!byDate.has(d)) byDate.set(d, []);
      byDate.get(d).push(entry);
    }
    const dates = [...byDate.keys()].sort((a, b) => b.localeCompare(a));

    const pinnedHtml =
      pinned.length && !this._pinnedOnly
        ? `
          <div class="section-heading">Pinned</div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">
            ${pinned.map((e) => this._renderEntryCard("changelog", e, filtering, true)).join("")}
          </div>
        `
        : "";

    const groupsHtml = dates
      .map((date, idx) => {
        const list = byDate.get(date);
        const openAttr = this._isChangelogDateOpen(date, idx, filtering) ? "open" : "";
        return `
          <details class="group-block" data-group-kind="changelog" data-group-key="${escapeHtml(date)}" ${openAttr}>
            <summary>
              <span>${escapeHtml(date)}</span>
              <span class="group-meta">
                <span>${list.length} ${list.length === 1 ? "change" : "changes"}</span>
                <span class="group-chevron" aria-hidden="true">▸</span>
              </span>
            </summary>
            <div class="group-items">
              ${list.map((e) => this._renderEntryCard("changelog", e, filtering)).join("")}
            </div>
          </details>
        `;
      })
      .join("");

    return pinnedHtml + groupsHtml;
  }

  _renderDocsTab() {
    const docs = this._getFilteredDocs();
    if (!docs.length) {
      return `
        <div class="empty-state">
          <p>${this._hasActiveFilters() ? "No reference docs match your current filters." : "No reference docs yet. Click <strong>+ New Doc</strong> to document your automations, helpers, or YAML."}</p>
        </div>
      `;
    }

    const filtering = this._hasActiveFilters();
    const pinned = docs.filter((d) => d.pinned);
    const bySection = new Map();
    for (const doc of docs) {
      const sec = doc.section || "General";
      if (!bySection.has(sec)) bySection.set(sec, []);
      bySection.get(sec).push(doc);
    }

    const orderedSections = [
      ...this._data.doc_sections.filter((s) => bySection.has(s)),
      ...[...bySection.keys()].filter((s) => !this._data.doc_sections.includes(s)),
    ];

    const pinnedHtml =
      pinned.length && !this._pinnedOnly
        ? `
          <div class="section-heading">Pinned</div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">
            ${pinned.map((d) => this._renderEntryCard("docs", d, filtering, true)).join("")}
          </div>
        `
        : "";

    const groupsHtml = orderedSections
      .map((sec) => {
        const list = bySection.get(sec);
        const openAttr = this._isDocSectionOpen(sec, filtering) ? "open" : "";
        return `
          <details class="group-block" data-group-kind="docs" data-group-key="${escapeHtml(sec)}" ${openAttr}>
            <summary>
              <span>${escapeHtml(sec)}</span>
              <span class="group-meta">
                <span>${list.length} ${list.length === 1 ? "doc" : "docs"}</span>
                <span class="group-chevron" aria-hidden="true">▸</span>
              </span>
            </summary>
            <div class="group-items">
              ${list.map((d) => this._renderEntryCard("docs", d, filtering)).join("")}
            </div>
          </details>
        `;
      })
      .join("");

    return pinnedHtml + groupsHtml;
  }

  _renderRoadmapTab() {
    const items = this._getFilteredRoadmap();
    if (!items.length) {
      return `
        <div class="empty-state">
          <p>${this._hasActiveFilters() ? "No roadmap items match your current filters." : "No roadmap items yet. Click <strong>+ New Idea</strong> to capture a future project or track work in progress."}</p>
        </div>
      `;
    }

    const filtering = this._hasActiveFilters();
    const pinned = items.filter((i) => i.pinned);
    const byStatus = new Map();
    for (const item of items) {
      const st = item.status || "Idea";
      if (!byStatus.has(st)) byStatus.set(st, []);
      byStatus.get(st).push(item);
    }

    const orderedStatuses = [
      ...this._data.roadmap_statuses.filter((s) => byStatus.has(s)),
      ...[...byStatus.keys()].filter((s) => !this._data.roadmap_statuses.includes(s)),
    ];

    const pinnedHtml =
      pinned.length && !this._pinnedOnly
        ? `
          <div class="section-heading">Pinned</div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">
            ${pinned.map((i) => this._renderEntryCard("roadmap", i, filtering, true)).join("")}
          </div>
        `
        : "";

    const groupsHtml = orderedStatuses
      .map((st) => {
        const list = byStatus.get(st);
        const openAttr = this._isRoadmapStatusOpen(st, filtering) ? "open" : "";
        return `
          <details class="group-block" data-group-kind="roadmap" data-group-key="${escapeHtml(st)}" ${openAttr}>
            <summary>
              <span>${escapeHtml(st)}</span>
              <span class="group-meta">
                <span>${list.length} ${list.length === 1 ? "item" : "items"}</span>
                <span class="group-chevron" aria-hidden="true">▸</span>
              </span>
            </summary>
            <div class="group-items">
              ${list.map((i) => this._renderEntryCard("roadmap", i, filtering)).join("")}
            </div>
          </details>
        `;
      })
      .join("");

    return pinnedHtml + groupsHtml;
  }

  _renderModal() {
    if (!this._modal) return "";
    const { kind, isEdit, draft, preview } = this._modal;
    const isChangelog = kind === "changelog";
    const isDocs = kind === "docs";
    const kindLabel = isChangelog
      ? "Changelog Entry"
      : isDocs
        ? "Reference Doc"
        : "Roadmap Item";
    const heading = isEdit ? `Edit ${kindLabel}` : `New ${kindLabel}`;

    const allTags = this._getAllTagsForActiveTab().map(([t]) => t);

    return `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(heading)}">
          <div class="modal-header">
            <h2>${escapeHtml(heading)}</h2>
            <button class="btn-icon" id="modal-close" aria-label="Close">✕</button>
          </div>

          <div class="field">
            <label for="m-title">Title</label>
            <input id="m-title" class="text-input" type="text" value="${escapeHtml(draft.title)}" placeholder="e.g. Porch Motion Light Timeout" />
          </div>

          <div class="form-grid">
            ${
              isChangelog
                ? `
              <div class="field">
                <label for="m-date">Date</label>
                <input id="m-date" class="text-input" type="date" value="${escapeHtml(draft.date)}" />
              </div>
              <div class="field">
                <label for="m-category">Category</label>
                <select id="m-category" class="select-input">
                  ${this._data.categories
                    .map(
                      (c) =>
                        `<option value="${escapeHtml(c)}" ${!draft.isCustomCategory && draft.category === c ? "selected" : ""}>${escapeHtml(c)}</option>`
                    )
                    .join("")}
                  <option value="__custom__" ${draft.isCustomCategory ? "selected" : ""}>+ Custom…</option>
                </select>
                ${
                  draft.isCustomCategory
                    ? `<input id="m-category-custom" class="text-input" type="text" value="${escapeHtml(draft.customCategory)}" placeholder="New category name..." style="margin-top:6px;" />`
                    : ""
                }
              </div>
            `
                : isDocs
                  ? `
              <div class="field">
                <label for="m-section">Section</label>
                <select id="m-section" class="select-input">
                  ${this._data.doc_sections
                    .map(
                      (s) =>
                        `<option value="${escapeHtml(s)}" ${!draft.isCustomSection && draft.section === s ? "selected" : ""}>${escapeHtml(s)}</option>`
                    )
                    .join("")}
                  <option value="__custom__" ${draft.isCustomSection ? "selected" : ""}>+ Custom…</option>
                </select>
                ${
                  draft.isCustomSection
                    ? `<input id="m-section-custom" class="text-input" type="text" value="${escapeHtml(draft.customSection)}" placeholder="New section name..." style="margin-top:6px;" />`
                    : ""
                }
              </div>
            `
                  : `
              <div class="field">
                <label for="m-status">Status</label>
                <select id="m-status" class="select-input">
                  ${this._data.roadmap_statuses
                    .map(
                      (s) =>
                        `<option value="${escapeHtml(s)}" ${draft.status === s ? "selected" : ""}>${escapeHtml(s)}</option>`
                    )
                    .join("")}
                </select>
              </div>
              <div class="field">
                <label for="m-priority">Priority</label>
                <select id="m-priority" class="select-input">
                  ${this._data.roadmap_priorities
                    .map(
                      (p) =>
                        `<option value="${escapeHtml(p)}" ${draft.priority === p ? "selected" : ""}>${escapeHtml(p)}</option>`
                    )
                    .join("")}
                </select>
              </div>
              <div class="field">
                <label for="m-category">Category</label>
                <select id="m-category" class="select-input">
                  ${this._data.categories
                    .map(
                      (c) =>
                        `<option value="${escapeHtml(c)}" ${!draft.isCustomCategory && draft.category === c ? "selected" : ""}>${escapeHtml(c)}</option>`
                    )
                    .join("")}
                  <option value="__custom__" ${draft.isCustomCategory ? "selected" : ""}>+ Custom…</option>
                </select>
                ${
                  draft.isCustomCategory
                    ? `<input id="m-category-custom" class="text-input" type="text" value="${escapeHtml(draft.customCategory)}" placeholder="New category name..." style="margin-top:6px;" />`
                    : ""
                }
              </div>
            `
            }
          </div>

          <div class="field">
            <label for="m-tags">Tags (comma-separated)</label>
            <input id="m-tags" class="text-input" type="text" value="${escapeHtml(draft.tags)}" placeholder="lighting, motion, porch" />
            ${
              allTags.length
                ? `<div class="chip-row" style="margin-top:4px;">${allTags
                    .slice(0, 14)
                    .map((t) => `<button type="button" class="chip" data-suggest-tag="${escapeHtml(t)}">+ #${escapeHtml(t)}</button>`)
                    .join("")}</div>`
                : ""
            }
          </div>

          <div class="field">
            <label>${isChangelog ? "Body (Markdown)" : isDocs ? "Content (Markdown)" : "Notes (Markdown)"}</label>
            <div class="editor-tabs">
              <button type="button" class="btn btn-sm ${!preview ? "btn-primary" : ""}" id="tab-write">Write</button>
              <button type="button" class="btn btn-sm ${preview ? "btn-primary" : ""}" id="tab-preview">Preview</button>
            </div>
            ${
              preview
                ? `<div class="preview-box md">${renderMarkdown(draft.body) || "<em>Nothing to preview.</em>"}</div>`
                : `<textarea id="m-body" class="textarea-input" placeholder="Write Markdown notes here. Code blocks and raw Jinja templates render safely.">${escapeHtml(draft.body)}</textarea>`
            }
          </div>

          <div class="form-grid">
            <div class="field">
              <label for="m-entity-input">Related Entities (search HA or paste IDs)</label>
              <div class="ac-wrap">
                <div class="ac-menu" id="m-entity-menu" hidden></div>
                <div class="ac-input-row">
                  <input id="m-entity-input" class="text-input" type="text" autocomplete="off" value="${escapeHtml(this._modal.entityQuery || "")}" placeholder="Search entity name or ID..." />
                  <button type="button" class="btn btn-sm" id="btn-add-entity">Add</button>
                </div>
              </div>
              <div class="selected-chips" id="m-entity-chips">${this._renderEntityChipItems()}</div>
            </div>
            <div class="field">
              <label for="m-link-input">Edit Links (search automations, scripts, dashboards or Label | /url)</label>
              <div class="ac-wrap">
                <div class="ac-menu" id="m-link-menu" hidden></div>
                <div class="ac-input-row">
                  <input id="m-link-input" class="text-input" type="text" autocomplete="off" value="${escapeHtml(this._modal.linkQuery || "")}" placeholder="Search HA item or Label | /url..." />
                  <button type="button" class="btn btn-sm" id="btn-add-link">Add</button>
                </div>
              </div>
              <div class="selected-chips" id="m-link-chips">${this._renderLinkChipItems()}</div>
            </div>
          </div>

          <div class="modal-footer">
            <label class="checkbox-label">
              <input id="m-pinned" type="checkbox" ${draft.pinned ? "checked" : ""} />
              Pin to top
            </label>
            <div style="display:flex;gap:8px;">
              <button type="button" class="btn" id="modal-cancel">Cancel</button>
              <button type="button" class="btn btn-primary" id="modal-save">${isEdit ? "Save Changes" : "Create"}</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  _syncDraftFromForm() {
    if (!this._modal) return;
    const d = this._modal.draft;
    const val = (id) => this.shadowRoot.getElementById(id)?.value;
    if (val("m-title") !== undefined) d.title = val("m-title");
    if (val("m-date") !== undefined) d.date = val("m-date");
    if (val("m-category") !== undefined) {
      if (val("m-category") === "__custom__") {
        d.isCustomCategory = true;
      } else {
        d.isCustomCategory = false;
        d.category = val("m-category");
      }
    }
    if (val("m-category-custom") !== undefined) d.customCategory = val("m-category-custom");
    if (val("m-section") !== undefined) {
      if (val("m-section") === "__custom__") {
        d.isCustomSection = true;
      } else {
        d.isCustomSection = false;
        d.section = val("m-section");
      }
    }
    if (val("m-section-custom") !== undefined) d.customSection = val("m-section-custom");
    if (val("m-status") !== undefined) d.status = val("m-status");
    if (val("m-priority") !== undefined) d.priority = val("m-priority");
    if (val("m-tags") !== undefined) d.tags = val("m-tags");
    if (val("m-body") !== undefined) d.body = val("m-body");
    if (val("m-entity-input") !== undefined) this._modal.entityQuery = val("m-entity-input");
    if (val("m-link-input") !== undefined) this._modal.linkQuery = val("m-link-input");
    const pinEl = this.shadowRoot.getElementById("m-pinned");
    if (pinEl) d.pinned = pinEl.checked;
  }

  _findItem(kind, id) {
    const list =
      kind === "changelog"
        ? this._data.changelog
        : kind === "docs"
          ? this._data.docs
          : this._data.roadmap;
    return list.find((item) => item.id === id) || null;
  }

  _render() {
    const title = this._panel?.config?.title || "Self Docs";
    const version = this._panel?.config?.version || "0.3.0";
    const tags = this._getAllTagsForActiveTab();
    const isChangelog = this._tab === "changelog";
    const isDocs = this._tab === "docs";
    const isRoadmap = this._tab === "roadmap";
    const selectOptions = isChangelog
      ? this._data.categories
      : isDocs
        ? this._data.doc_sections
        : this._data.roadmap_statuses;
    const selectValue = isChangelog
      ? this._categoryFilter
      : isDocs
        ? this._sectionFilter
        : this._statusFilter;
    const newBtnLabel = isChangelog
      ? "+ New Entry"
      : isDocs
        ? "+ New Doc"
        : "+ New Idea";
    const filtering = this._hasActiveFilters();
    const hasGroups =
      (isChangelog
        ? this._getVisibleChangelogDates().length
        : isDocs
          ? this._getVisibleDocSections().length
          : this._getVisibleRoadmapStatuses().length) > 0;

    // Preserve search focus & cursor across live search re-renders
    const activeEl = this.shadowRoot.activeElement;
    const hadSearchFocus = activeEl?.id === "search-input";
    const selStart = hadSearchFocus ? activeEl.selectionStart : null;
    const selEnd = hadSearchFocus ? activeEl.selectionEnd : null;

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <header class="header">
        <div class="header-left">
          <ha-menu-button></ha-menu-button>
          <h1 class="title">${escapeHtml(title)}</h1>
          <span class="version-pill">v${escapeHtml(version)}</span>
        </div>
        <div class="header-actions">
          <button class="btn hide-mobile" id="btn-export" title="Download Markdown export">⬇ .md</button>
          <button class="btn hide-mobile" id="btn-export-json" title="Download JSON backup">⬇ .json</button>
          <button class="btn hide-mobile" id="btn-import-json" title="Import JSON backup">⬆ Import</button>
          <input type="file" id="import-file-input" accept="application/json,.json" hidden />
          <button class="btn btn-primary" id="btn-new">${newBtnLabel}</button>
        </div>
      </header>

      <main class="container">
        ${this._error ? `<div class="banner-error">⚠️ ${escapeHtml(this._error)}</div>` : ""}

        <div class="tabs" role="tablist">
          <button class="tab ${isChangelog ? "active" : ""}" data-tab="changelog" role="tab" aria-selected="${isChangelog}">
            Changelog <span class="count-badge">${this._data.changelog.length}</span>
          </button>
          <button class="tab ${isDocs ? "active" : ""}" data-tab="docs" role="tab" aria-selected="${isDocs}">
            Docs <span class="count-badge">${this._data.docs.length}</span>
          </button>
          <button class="tab ${isRoadmap ? "active" : ""}" data-tab="roadmap" role="tab" aria-selected="${isRoadmap}">
            Roadmap <span class="count-badge">${this._data.roadmap.length}</span>
          </button>
        </div>

        <section class="filter-bar">
          <div class="filter-row">
            <input id="search-input" class="search-input" type="search" value="${escapeHtml(this._search)}" placeholder="Search title, notes, tags, entities... (press /)" />
            <select id="group-filter" class="select-input">
              <option value="">All ${isChangelog ? "Categories" : isDocs ? "Sections" : "Statuses"}</option>
              ${selectOptions
                .map(
                  (opt) =>
                    `<option value="${escapeHtml(opt)}" ${selectValue === opt ? "selected" : ""}>${escapeHtml(opt)}</option>`
                )
                .join("")}
            </select>
            ${
              isRoadmap
                ? `<select id="priority-filter" class="select-input">
                    <option value="">All Priorities</option>
                    ${this._data.roadmap_priorities
                      .map(
                        (p) =>
                          `<option value="${escapeHtml(p)}" ${this._priorityFilter === p ? "selected" : ""}>${escapeHtml(p)}</option>`
                      )
                      .join("")}
                  </select>`
                : ""
            }
            <button class="chip ${this._pinnedOnly ? "active" : ""}" id="btn-pinned-only">📌 Pinned</button>
            ${
              !filtering && hasGroups
                ? `<button class="btn btn-sm" id="btn-toggle-groups">${this._areAllGroupsExpanded() ? "Collapse all" : "Expand all"}</button>`
                : ""
            }
            ${
              filtering
                ? `<button class="btn btn-sm" id="btn-clear-filters">Clear</button>`
                : ""
            }
          </div>
          ${
            tags.length
              ? `<div class="chip-row">
                  ${tags
                    .map(
                      ([t, count]) =>
                        `<button class="chip ${this._tagFilter === t ? "active" : ""}" data-tag-chip="${escapeHtml(t)}">#${escapeHtml(t)} <span style="opacity:.7">${count}</span></button>`
                    )
                    .join("")}
                </div>`
              : ""
          }
        </section>

        ${
          this._loading && !this._data.changelog.length && !this._data.docs.length && !this._data.roadmap.length
            ? `<div class="empty-state">Loading…</div>`
            : isChangelog
              ? this._renderChangelogTab()
              : isDocs
                ? this._renderDocsTab()
                : this._renderRoadmapTab()
        }
      </main>

      ${this._renderModal()}
      ${this._renderImportModal()}
      ${this._toast ? `<div class="toast">${escapeHtml(this._toast)}</div>` : ""}
    `;

    const menuBtn = this.shadowRoot.querySelector("ha-menu-button");
    if (menuBtn && this._hass) {
      menuBtn.hass = this._hass;
      menuBtn.narrow = this._narrow;
    }

    if (hadSearchFocus) {
      const s = this.shadowRoot.getElementById("search-input");
      if (s) {
        s.focus();
        if (selStart !== null && selEnd !== null) s.setSelectionRange(selStart, selEnd);
      }
    }

    this._bindEvents();
  }

  _bindEvents() {
    const root = this.shadowRoot;

    root.getElementById("btn-new")?.addEventListener("click", () => {
      this._openModal(this._tab);
    });

    root.getElementById("btn-export")?.addEventListener("click", () => {
      this._exportMarkdown();
    });

    root.getElementById("btn-export-json")?.addEventListener("click", () => {
      this._exportJson();
    });

    const importFileInput = root.getElementById("import-file-input");
    root.getElementById("btn-import-json")?.addEventListener("click", () => {
      if (importFileInput) {
        importFileInput.value = "";
        importFileInput.click();
      }
    });
    importFileInput?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (file) this._handleImportFile(file);
    });

    root.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._tab = btn.dataset.tab;
        this._tagFilter = "";
        this._render();
      });
    });

    root.getElementById("search-input")?.addEventListener("input", (e) => {
      this._search = e.target.value;
      if (this._searchTimer) clearTimeout(this._searchTimer);
      this._searchTimer = setTimeout(() => this._render(), 140);
    });

    root.getElementById("group-filter")?.addEventListener("change", (e) => {
      if (this._tab === "changelog") {
        this._categoryFilter = e.target.value;
      } else if (this._tab === "docs") {
        this._sectionFilter = e.target.value;
      } else {
        this._statusFilter = e.target.value;
      }
      this._render();
    });

    root.getElementById("priority-filter")?.addEventListener("change", (e) => {
      this._priorityFilter = e.target.value;
      this._render();
    });

    root.getElementById("btn-pinned-only")?.addEventListener("click", () => {
      this._pinnedOnly = !this._pinnedOnly;
      this._render();
    });

    root.getElementById("btn-clear-filters")?.addEventListener("click", () => {
      this._clearFilters();
    });

    root.getElementById("btn-toggle-groups")?.addEventListener("click", () => {
      this._toggleAllGroups();
    });

    root.querySelectorAll("details.group-block[data-group-kind]").forEach((el) => {
      el.addEventListener("toggle", () => {
        if (this._hasActiveFilters()) return;
        const kind = el.dataset.groupKind;
        const key = el.dataset.groupKey;
        if (kind === "docs") {
          if (el.open) this._openDocSections.add(key);
          else this._openDocSections.delete(key);
        } else if (kind === "changelog") {
          this._changelogDateState.set(key, el.open);
        } else if (kind === "roadmap") {
          this._roadmapStatusState.set(key, el.open);
        }
        const toggleBtn = root.getElementById("btn-toggle-groups");
        if (toggleBtn) {
          toggleBtn.textContent = this._areAllGroupsExpanded() ? "Collapse all" : "Expand all";
        }
      });
    });

    root.querySelectorAll("[data-tag-chip]").forEach((chip) => {
      chip.addEventListener("click", (e) => {
        e.stopPropagation();
        const tag = chip.dataset.tagChip;
        this._tagFilter = this._tagFilter === tag ? "" : tag;
        this._render();
      });
    });

    root.querySelectorAll("[data-entity-chip]").forEach((chip) => {
      chip.addEventListener("click", (e) => {
        e.stopPropagation();
        this._openMoreInfo(chip.dataset.entityChip);
      });
    });

    root.querySelectorAll("[data-internal-href]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this._navigateInternal(link.dataset.internalHref);
      });
    });

    root.querySelectorAll("[data-toggle-entry]").forEach((hdr) => {
      hdr.addEventListener("click", () => {
        const id = hdr.dataset.toggleEntry;
        if (this._expandedIds.has(id)) {
          this._expandedIds.delete(id);
        } else {
          this._expandedIds.add(id);
        }
        this._render();
      });
    });

    root.querySelectorAll("[data-action]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const { action, kind, id } = btn.dataset;
        const item = this._findItem(kind, id);
        if (!item) return;
        if (action === "pin") this._togglePin(kind, item);
        if (action === "edit") this._openModal(kind, item);
        if (action === "delete") this._deleteItem(kind, item);
        if (action === "promote") this._promoteRoadmap(item);
      });
    });

    // Modal events
    const backdrop = root.getElementById("modal-backdrop");
    backdrop?.addEventListener("click", (e) => {
      if (e.target === backdrop) {
        this._modal = null;
        this._render();
      }
    });
    root.getElementById("modal-close")?.addEventListener("click", () => {
      this._modal = null;
      this._render();
    });
    root.getElementById("modal-cancel")?.addEventListener("click", () => {
      this._modal = null;
      this._render();
    });
    root.getElementById("modal-save")?.addEventListener("click", () => {
      this._syncDraftFromForm();
      this._saveModal();
    });
    root.getElementById("tab-write")?.addEventListener("click", () => {
      this._syncDraftFromForm();
      this._modal.preview = false;
      this._render();
    });
    root.getElementById("tab-preview")?.addEventListener("click", () => {
      this._syncDraftFromForm();
      this._modal.preview = true;
      this._render();
    });
    root.querySelectorAll("[data-suggest-tag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._syncDraftFromForm();
        const tag = btn.dataset.suggestTag;
        const existing = parseTagsInput(this._modal.draft.tags);
        if (!existing.includes(tag)) existing.push(tag);
        this._modal.draft.tags = existing.join(", ");
        this._render();
      });
    });

    // Live autocomplete for Related Entities & Edit Links
    this._refreshModalChips();

    const entityInput = root.getElementById("m-entity-input");
    entityInput?.addEventListener("focus", () => {
      this._updateEntityMenu(entityInput.value);
    });
    entityInput?.addEventListener("input", () => {
      if (!this._modal) return;
      this._modal.entityQuery = entityInput.value;
      if (this._modal.ac.field === "entity") this._modal.ac.index = 0;
      this._updateEntityMenu(entityInput.value);
    });
    entityInput?.addEventListener("blur", () => {
      this._hideAcMenu("entity");
    });
    entityInput?.addEventListener("paste", (e) => {
      const text = e.clipboardData?.getData("text") || "";
      if (text.includes(",") || text.includes("\n")) {
        e.preventDefault();
        const parsed = parseEntitiesInput(text);
        if (parsed.length) {
          this._addEntityValues(parsed);
          this._modal.entityQuery = "";
          entityInput.value = "";
          this._hideAcMenu("entity");
          this._refreshModalChips();
        }
      }
    });
    entityInput?.addEventListener("keydown", (e) => {
      const ac = this._modal?.ac;
      if (e.key === "ArrowDown" && ac?.field === "entity" && ac.items.length) {
        e.preventDefault();
        ac.index = (ac.index + 1) % ac.items.length;
        this._updateEntityMenu(entityInput.value);
      } else if (e.key === "ArrowUp" && ac?.field === "entity" && ac.items.length) {
        e.preventDefault();
        ac.index = (ac.index - 1 + ac.items.length) % ac.items.length;
        this._updateEntityMenu(entityInput.value);
      } else if (e.key === "Escape") {
        if (ac?.field === "entity") {
          e.preventDefault();
          e.stopPropagation();
          this._hideAcMenu("entity");
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (ac?.field === "entity" && ac.items[ac.index]) {
          this._commitEntitySelection(ac.items[ac.index].entity_id);
        } else {
          this._commitRawEntityInput();
        }
      }
    });
    root.getElementById("btn-add-entity")?.addEventListener("click", () => {
      this._commitRawEntityInput();
    });

    const linkInput = root.getElementById("m-link-input");
    linkInput?.addEventListener("focus", () => {
      this._updateLinkMenu(linkInput.value);
    });
    linkInput?.addEventListener("input", () => {
      if (!this._modal) return;
      this._modal.linkQuery = linkInput.value;
      if (this._modal.ac.field === "link") this._modal.ac.index = 0;
      this._updateLinkMenu(linkInput.value);
    });
    linkInput?.addEventListener("blur", () => {
      this._hideAcMenu("link");
    });
    linkInput?.addEventListener("keydown", (e) => {
      const ac = this._modal?.ac;
      if (e.key === "ArrowDown" && ac?.field === "link" && ac.items.length) {
        e.preventDefault();
        ac.index = (ac.index + 1) % ac.items.length;
        this._updateLinkMenu(linkInput.value);
      } else if (e.key === "ArrowUp" && ac?.field === "link" && ac.items.length) {
        e.preventDefault();
        ac.index = (ac.index - 1 + ac.items.length) % ac.items.length;
        this._updateLinkMenu(linkInput.value);
      } else if (e.key === "Escape") {
        if (ac?.field === "link") {
          e.preventDefault();
          e.stopPropagation();
          this._hideAcMenu("link");
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (ac?.field === "link" && ac.items[ac.index]) {
          this._commitLinkSelection(ac.items[ac.index]);
        } else {
          this._commitRawLinkInput();
        }
      }
    });
    root.getElementById("m-category")?.addEventListener("change", () => {
      this._syncDraftFromForm();
      this._render();
      if (this._modal?.draft.isCustomCategory) {
        root.getElementById("m-category-custom")?.focus();
      }
    });
    root.getElementById("m-section")?.addEventListener("change", () => {
      this._syncDraftFromForm();
      this._render();
      if (this._modal?.draft.isCustomSection) {
        root.getElementById("m-section-custom")?.focus();
      }
    });
    root.getElementById("btn-add-link")?.addEventListener("click", () => {
      this._commitRawLinkInput();
    });

    // Import modal events
    const importBackdrop = root.getElementById("import-backdrop");
    importBackdrop?.addEventListener("click", (e) => {
      if (e.target === importBackdrop) {
        this._importModal = null;
        this._render();
      }
    });
    root.getElementById("import-close")?.addEventListener("click", () => {
      this._importModal = null;
      this._render();
    });
    root.getElementById("import-cancel")?.addEventListener("click", () => {
      this._importModal = null;
      this._render();
    });
    root.querySelectorAll('input[name="import-mode"]').forEach((radio) => {
      radio.addEventListener("change", (e) => {
        if (this._importModal) {
          this._importModal.mode = e.target.value;
          this._render();
        }
      });
    });
    root.getElementById("import-confirm")?.addEventListener("click", () => {
      this._confirmImportJson();
    });
  }
}

if (!customElements.get("ha-self-docs-panel")) {
  customElements.define("ha-self-docs-panel", HaSelfDocsPanel);
}
