import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { escapeHtml, renderMarkdown, sanitizeUrl } from "../custom_components/ha_self_docs/frontend/markdown.js";

// 1. HTML escaping & XSS protection
assert.equal(escapeHtml("<script>alert('x')</script>"), "&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;");
assert.equal(sanitizeUrl("javascript:alert(1)"), "");
assert.equal(sanitizeUrl("data:text/html,<script>alert(1)</script>"), "");
assert.equal(sanitizeUrl("/config/automation/edit/123"), "/config/automation/edit/123");
assert.equal(sanitizeUrl("https://www.home-assistant.io/docs/"), "https://www.home-assistant.io/docs/");

const xssOut = renderMarkdown("<img src=x onerror=alert(1)> [bad](javascript:alert(1))");
assert.ok(!xssOut.includes("<img"), "raw HTML img must be escaped");
assert.ok(!xssOut.includes("javascript:"), "javascript URL must be stripped");
assert.ok(xssOut.includes("&lt;img src=x onerror=alert(1)&gt;"));

// 2. Raw Jinja renders literally inside code blocks and inline code
const jinja = renderMarkdown(
  "Inline `{{ states('sensor.test') }}` and block:\n\n```jinja\n{% if is_state('a', 'on') %}\n  {{ 1 + 2 }}\n{% endif %}\n```"
);
assert.ok(jinja.includes("<code>{{ states(&#39;sensor.test&#39;) }}</code>"));
assert.ok(jinja.includes('<code class="language-jinja">{% if is_state(&#39;a&#39;, &#39;on&#39;) %}'));
assert.ok(jinja.includes("{{ 1 + 2 }}"));

// 3. Headings, lists, bold/italic/strike, blockquote, hr
const rich = renderMarkdown(
  "# Title\n\n### Sub\n\n- **Bold** item\n- *Italic* and ~~gone~~\n\n1. First\n2. Second\n\n> Quoted note\n\n---"
);
assert.ok(rich.includes("<h1>Title</h1>"));
assert.ok(rich.includes("<h3>Sub</h3>"));
assert.ok(rich.includes("<ul><li><strong>Bold</strong> item</li><li><em>Italic</em> and <del>gone</del></li></ul>"));
assert.ok(rich.includes("<ol><li>First</li><li>Second</li></ol>"));
assert.ok(rich.includes("<blockquote><p>Quoted note</p></blockquote>"));
assert.ok(rich.includes("<hr>"));

// 4. Internal vs external links
const links = renderMarkdown("[Edit](/config/automation/edit/42) and [Docs](https://example.com/?a=1&b=2)");
assert.ok(links.includes('data-internal-href="/config/automation/edit/42"'));
assert.ok(links.includes('href="https://example.com/?a=1&amp;b=2"'));
assert.ok(links.includes('target="_blank" rel="noopener noreferrer"'));

// 5. GFM tables
const table = renderMarkdown("| Source | Speed |\n| --- | --- |\n| Local | `<1 s` |\n| Cloud | `~2 s` |");
assert.ok(table.includes("<table>"));
assert.ok(table.includes("<th>Source</th><th>Speed</th>"));
assert.ok(table.includes("<td>Local</td><td><code>&lt;1 s</code></td>"));

// 6. Empty input
assert.equal(renderMarkdown("   \n  "), "");

// 7. Regression: never send top-level "id" in Home Assistant WebSocket payloads
const panelSrc = readFileSync(
  new URL("../custom_components/ha_self_docs/frontend/ha-self-docs-panel.js", import.meta.url),
  "utf8"
);
const wsPySrc = readFileSync(
  new URL("../custom_components/ha_self_docs/websocket_api.py", import.meta.url),
  "utf8"
);
const constPySrc = readFileSync(
  new URL("../custom_components/ha_self_docs/const.py", import.meta.url),
  "utf8"
);
const manifest = JSON.parse(
  readFileSync(new URL("../custom_components/ha_self_docs/manifest.json", import.meta.url), "utf8")
);

assert.ok(!panelSrc.includes("payload.id ="), "panel must not assign payload.id for WS calls");
for (const match of panelSrc.matchAll(/callWS\(([\s\S]*?)\);/g)) {
  assert.ok(!/(?:^|[{,\s])id\s*:/m.test(match[1]), `callWS must not pass top-level id: ${match[1]}`);
}
assert.ok(!wsPySrc.includes('vol.Required("id")'), "websocket_api.py must not require reserved 'id' key");
assert.ok(!wsPySrc.includes('vol.Optional("id")'), "websocket_api.py must not define reserved 'id' key");

// 8. Version consistency check
assert.equal(manifest.version, "0.3.0");
assert.ok(constPySrc.includes('VERSION = "0.3.0"'), "const.py version must be 0.3.0");
assert.ok(panelSrc.includes('./markdown.js?v=0.3.0'), "panel import cache-bust must be 0.3.0");
assert.ok(panelSrc.includes('version || "0.3.0"'), "panel fallback version must be 0.3.0");

// 9. Collapsible Docs sections, top Pinned Docs section, and Expand/Collapse all toggle
assert.ok(panelSrc.includes('data-group-kind="docs"'), "Docs sections must render as collapsible groups");
assert.ok(panelSrc.includes('id="btn-toggle-groups"'), "Filter bar must include Expand/Collapse all toggle");
assert.ok(panelSrc.includes("_openDocSections"), "Panel must track open Docs sections");
assert.ok(
  panelSrc.includes('this._renderEntryCard("docs", d, filtering, true)'),
  "Docs tab must render pinned docs in a top Pinned section with section context"
);

// 10. Roadmap tab wiring (frontend + backend)
const servicesPySrc = readFileSync(
  new URL("../custom_components/ha_self_docs/services.py", import.meta.url),
  "utf8"
);
const storagePySrc = readFileSync(
  new URL("../custom_components/ha_self_docs/storage.py", import.meta.url),
  "utf8"
);
assert.ok(panelSrc.includes('data-tab="roadmap"'), "Panel must include Roadmap tab");
assert.ok(panelSrc.includes('data-group-kind="roadmap"'), "Roadmap must render collapsible status groups");
assert.ok(panelSrc.includes("ha_self_docs/promote_roadmap"), "Panel must wire promote_roadmap WS command");
assert.ok(panelSrc.includes("item_id:"), "Panel roadmap WS calls must use item_id (never reserved id)");
for (const fn of ["ws_add_roadmap", "ws_update_roadmap", "ws_delete_roadmap", "ws_promote_roadmap"]) {
  assert.ok(wsPySrc.includes(`def ${fn}`), `websocket_api.py must define ${fn}`);
}
for (const svc of ["SERVICE_ADD_ROADMAP", "SERVICE_PROMOTE_ROADMAP"]) {
  assert.ok(servicesPySrc.includes(svc), `services.py must define ${svc}`);
}
for (const fn of ["async_add_roadmap", "async_promote_roadmap"]) {
  assert.ok(storagePySrc.includes(`def ${fn}`), `storage.py must define ${fn}`);
}

// 11. Live HA autocomplete for Related Entities and Edit Links
for (const token of [
  "_getEntitySuggestions",
  "_getLinkSuggestions",
  'id="m-entity-input"',
  'id="m-link-input"',
  "/config/automation/edit/",
  "/config/script/edit/",
  "/config/scene/edit/",
]) {
  assert.ok(panelSrc.includes(token), `Panel autocomplete must include ${token}`);
}

// 12. Entity health dots, keyboard shortcuts, custom categories/sections, JSON export/import
for (const token of [
  "_getEntityHealth",
  "_handleGlobalKeyDown",
  "__custom__",
  "ha_self_docs/export_json",
  "ha_self_docs/import_json",
]) {
  assert.ok(panelSrc.includes(token), `Panel v0.3.0 must include ${token}`);
}
for (const fn of ["ws_export_json", "ws_import_json"]) {
  assert.ok(wsPySrc.includes(`def ${fn}`), `websocket_api.py must define ${fn}`);
}
for (const fn of ["async_export_json", "async_import_json", "_ensure_option_unlocked"]) {
  assert.ok(storagePySrc.includes(`def ${fn}`), `storage.py must define ${fn}`);
}

// 9. Local brand PNG assets exist with valid PNG header and exact dimensions
function assertPngSize(relPath, expectedW, expectedH) {
  const buf = readFileSync(new URL(relPath, import.meta.url));
  assert.deepEqual(
    [...buf.subarray(0, 8)],
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    `${relPath} must have a valid PNG signature`
  );
  assert.equal(buf.subarray(12, 16).toString("ascii"), "IHDR", `${relPath} must start with IHDR chunk`);
  assert.equal(buf.readUInt32BE(16), expectedW, `${relPath} width must be ${expectedW}`);
  assert.equal(buf.readUInt32BE(20), expectedH, `${relPath} height must be ${expectedH}`);
}
assertPngSize("../custom_components/ha_self_docs/brand/icon.png", 256, 256);
assertPngSize("../custom_components/ha_self_docs/brand/icon@2x.png", 512, 512);

console.log("All HA Self Docs frontend markdown and regression tests passed.");
