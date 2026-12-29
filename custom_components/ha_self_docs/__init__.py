"""The HA Self Docs integration."""

from __future__ import annotations

from pathlib import Path

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import (
    CONF_REQUIRE_ADMIN,
    CONF_SIDEBAR_ICON,
    CONF_SIDEBAR_TITLE,
    DATA_STATIC_REGISTERED,
    DATA_STORE,
    DEFAULT_REQUIRE_ADMIN,
    DEFAULT_SIDEBAR_ICON,
    DEFAULT_SIDEBAR_TITLE,
    DOMAIN,
    FRONTEND_URL_PATH,
    PANEL_COMPONENT_NAME,
    STATIC_URL_PATH,
    VERSION,
)
from .services import async_register_services, async_unregister_services
from .storage import SelfDocsStore
from .websocket_api import async_register_websocket_commands


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up HA Self Docs from a config entry."""
    domain_data = hass.data.setdefault(DOMAIN, {})

    store = SelfDocsStore(hass)
    await store.async_load()
    domain_data[DATA_STORE] = store

    if not domain_data.get(DATA_STATIC_REGISTERED):
        frontend_dir = Path(__file__).parent / "frontend"
        await hass.http.async_register_static_paths(
            [
                StaticPathConfig(
                    url_path=STATIC_URL_PATH,
                    path=str(frontend_dir),
                    cache_headers=False,
                )
            ]
        )
        domain_data[DATA_STATIC_REGISTERED] = True

    async_register_websocket_commands(hass)
    async_register_services(hass)

    options = {**entry.data, **entry.options}
    sidebar_title = options.get(CONF_SIDEBAR_TITLE, DEFAULT_SIDEBAR_TITLE)
    sidebar_icon = options.get(CONF_SIDEBAR_ICON, DEFAULT_SIDEBAR_ICON)
    require_admin = bool(options.get(CONF_REQUIRE_ADMIN, DEFAULT_REQUIRE_ADMIN))

    await panel_custom.async_register_panel(
        hass=hass,
        frontend_url_path=FRONTEND_URL_PATH,
        webcomponent_name=PANEL_COMPONENT_NAME,
        sidebar_title=sidebar_title,
        sidebar_icon=sidebar_icon,
        module_url=f"{STATIC_URL_PATH}/ha-self-docs-panel.js?v={VERSION}",
        embed_iframe=False,
        require_admin=require_admin,
        config={"title": sidebar_title, "version": VERSION},
    )

    entry.async_on_unload(entry.add_update_listener(async_reload_entry))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload an HA Self Docs config entry."""
    frontend.async_remove_panel(hass, FRONTEND_URL_PATH)
    async_unregister_services(hass)
    domain_data = hass.data.get(DOMAIN, {})
    domain_data.pop(DATA_STORE, None)
    return True


async def async_reload_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Reload HA Self Docs when options change."""
    await hass.config_entries.async_reload(entry.entry_id)
