<p align="center">
  <img src="custom_components/ha_self_docs/brand/icon.png" alt="HA Self Docs icon" width="128" />
</p>

# HA Self Docs

A lightweight, native-themed **Changelog & Reference Documentation** sidebar panel for Home Assistant. Track every automation tweak, template helper, integration change, dashboard update, and YAML customization in one searchable, filterable place — with zero Jinja conflicts and 100% private local storage.

## Features

- **Dedicated Sidebar Panel (`Self Docs`)** — Full-width custom Web Component matching your Home Assistant light/dark theme.
- **Changelog Tab** — Reverse-chronological entries grouped by date (`YYYY-MM-DD`) with collapsible accordions, pinning, category badges, and clickable tag chips.
- **Docs Tab** — Organized reference pages grouped by section (`Automation Flows`, `Template Helpers`, `Integrations`, `YAML Customizations`, `Hardware & Network`, `General`).
- **Interactive Entity Chips & Quick-Edit Links** — Click any linked entity in a changelog entry or reference doc to open its native Home Assistant **More Info** dialog (live state, history, and controls), or jump straight into an automation/script/helper editor via internal links (`/config/automation/edit/...`).
- **Instant Search, Categories & Tags** — Filter by free-text search, category/section dropdown, multi-label tag chips, or pinned items.
- **Safe Markdown Renderer** — Supports headings, bold/italic/strikethrough, lists, tables, blockquotes, links, inline code, and fenced code blocks. Raw Jinja (`{{ }}`, `{% %}`) renders literally without template errors.
- **Live Updates** — Subscribes to `ha_self_docs_updated` events so entries added via services or automations appear immediately.
- **1-Click Export to Markdown** — Download your entire changelog and reference documentation as a single `.md` file.
- **Native Home Assistant Services** — Automations and AI assistants can log entries cleanly without editing Lovelace YAML/JSON.
- **100% Private Local Storage** — Stored in `/config/.storage/ha_self_docs` (automatically included in Home Assistant backups). Nothing is sent outside your instance.

## Installation (Home Assistant Marketplace / HACS)

1. In Home Assistant, open **Settings → Marketplace** (or **HACS**).
2. Open the menu (`⋮`) → **Custom repositories**, paste `https://github.com/roborobp/ha-self-docs`, choose category **Integration**, and click **Add**.
3. Search for **HA Self Docs** and click **Download**.
4. Restart Home Assistant.
5. Go to **Settings → Devices & Services → Add Integration**, search for **HA Self Docs**, and pick your sidebar title, icon, and admin-only setting.

## Services

| Service | Description |
| --- | --- |
| `ha_self_docs.add_changelog` | Add a new dated changelog entry |
| `ha_self_docs.update_changelog` | Update an existing changelog entry by `id` |
| `ha_self_docs.delete_changelog` | Delete a changelog entry by `id` |
| `ha_self_docs.save_doc` | Create or update (upsert) a reference doc by `id` (or slugified `title`) |
| `ha_self_docs.delete_doc` | Delete a reference doc by `id` |
| `ha_self_docs.get_entries` | Query/filter changelog entries and docs (supports response data) |

### Example: Add a Changelog Entry

```yaml
action: ha_self_docs.add_changelog
data:
  title: "Porch Motion Light Timeout"
  category: "Automation"
  date: "2026-01-15"
  tags:
    - lighting
    - motion
    - porch
  entities:
    - light.porch_light
    - binary_sensor.porch_motion
  edit_links:
    - label: "Porch Motion Lights"
      url: "/config/automation/edit/example_porch_motion"
  body: |
    Increased auto-off delay from **2 minutes** to **5 minutes** after sunset.
```

### Example: Save a Reference Doc

```yaml
action: ha_self_docs.save_doc
data:
  id: "presence-detection-overview"
  title: "Presence Detection Overview"
  section: "Template Helpers"
  tags:
    - presence
    - helper
    - template
  pinned: true
  content: |
    Priority order:
    1. Companion App GPS (`home` / `not_home`)
    2. Router Wi-Fi tracker (fast arrival)
    3. BLE beacon (room-level fallback)
```

## Storage & Privacy

- Only generic integration code belongs in GitHub.
- All of your personal changelog entries, docs, entity references, IPs, and notes are saved locally in `/config/.storage/ha_self_docs`.

## Development & Tests

Run the frontend unit tests and syntax checks locally with Node.js:

```bash
node --check custom_components/ha_self_docs/frontend/markdown.js
node --check custom_components/ha_self_docs/frontend/ha-self-docs-panel.js
node tests/test_frontend.mjs
```

## License

MIT — see [LICENSE](LICENSE).
