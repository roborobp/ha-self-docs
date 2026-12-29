"""WebSocket API handlers for HA Self Docs."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback

from .const import (
    CONF_REQUIRE_ADMIN,
    DATA_STORE,
    DATA_WS_REGISTERED,
    DEFAULT_REQUIRE_ADMIN,
    DOMAIN,
)
from .storage import SelfDocsStore


def _get_store(hass: HomeAssistant) -> SelfDocsStore:
    """Return the active SelfDocsStore."""
    return hass.data[DOMAIN][DATA_STORE]


def _require_admin_enabled(hass: HomeAssistant) -> bool:
    """Check whether panel access and edits are restricted to admins."""
    entries = hass.config_entries.async_entries(DOMAIN)
    if not entries:
        return DEFAULT_REQUIRE_ADMIN
    entry = entries[0]
    merged = {**entry.data, **entry.options}
    return bool(merged.get(CONF_REQUIRE_ADMIN, DEFAULT_REQUIRE_ADMIN))


def _check_access(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any], *, is_write: bool
) -> bool:
    """Verify caller permissions for a WS command."""
    if (is_write or _require_admin_enabled(hass)) and not connection.user.is_admin:
        connection.send_error(
            msg["id"],
            websocket_api.ERR_UNAUTHORIZED,
            "Admin access is required for HA Self Docs",
        )
        return False
    return True


@callback
def async_register_websocket_commands(hass: HomeAssistant) -> None:
    """Register WebSocket commands once per Home Assistant instance."""
    domain_data = hass.data.setdefault(DOMAIN, {})
    if domain_data.get(DATA_WS_REGISTERED):
        return

    websocket_api.async_register_command(hass, ws_get_all)
    websocket_api.async_register_command(hass, ws_add_changelog)
    websocket_api.async_register_command(hass, ws_update_changelog)
    websocket_api.async_register_command(hass, ws_delete_changelog)
    websocket_api.async_register_command(hass, ws_save_doc)
    websocket_api.async_register_command(hass, ws_delete_doc)
    websocket_api.async_register_command(hass, ws_add_roadmap)
    websocket_api.async_register_command(hass, ws_update_roadmap)
    websocket_api.async_register_command(hass, ws_delete_roadmap)
    websocket_api.async_register_command(hass, ws_promote_roadmap)
    websocket_api.async_register_command(hass, ws_export_markdown)
    websocket_api.async_register_command(hass, ws_export_json)
    websocket_api.async_register_command(hass, ws_import_json)
    domain_data[DATA_WS_REGISTERED] = True


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/get_all"})
@websocket_api.async_response
async def ws_get_all(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return all changelog entries, docs, categories, and sections."""
    if not _check_access(hass, connection, msg, is_write=False):
        return
    data = await _get_store(hass).async_get_all()
    connection.send_result(msg["id"], data)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/add_changelog",
        vol.Required("title"): str,
        vol.Optional("body", default=""): str,
        vol.Optional("category", default="Other"): str,
        vol.Optional("date"): vol.Any(str, None),
        vol.Optional("tags", default=[]): vol.Any(list, str),
        vol.Optional("entities", default=[]): vol.Any(list, str),
        vol.Optional("edit_links", default=[]): vol.Any(list, str),
        vol.Optional("pinned", default=False): bool,
    }
)
@websocket_api.async_response
async def ws_add_changelog(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Create a changelog entry."""
    if not _check_access(hass, connection, msg, is_write=True):
        return
    try:
        entry = await _get_store(hass).async_add_changelog(
            title=msg["title"],
            body=msg.get("body", ""),
            category=msg.get("category", "Other"),
            date=msg.get("date"),
            tags=msg.get("tags"),
            entities=msg.get("entities"),
            edit_links=msg.get("edit_links"),
            pinned=msg.get("pinned", False),
        )
    except ValueError as err:
        connection.send_error(msg["id"], websocket_api.ERR_INVALID_FORMAT, str(err))
        return
    connection.send_result(msg["id"], {"entry": entry})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/update_changelog",
        vol.Required("entry_id"): str,
        vol.Optional("title"): str,
        vol.Optional("body"): str,
        vol.Optional("category"): str,
        vol.Optional("date"): str,
        vol.Optional("tags"): vol.Any(list, str),
        vol.Optional("entities"): vol.Any(list, str),
        vol.Optional("edit_links"): vol.Any(list, str),
        vol.Optional("pinned"): bool,
    }
)
@websocket_api.async_response
async def ws_update_changelog(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Update an existing changelog entry."""
    if not _check_access(hass, connection, msg, is_write=True):
        return
    updates = {
        key: msg[key]
        for key in (
            "title",
            "body",
            "category",
            "date",
            "tags",
            "entities",
            "edit_links",
            "pinned",
        )
        if key in msg
    }
    try:
        entry = await _get_store(hass).async_update_changelog(msg["entry_id"], **updates)
    except KeyError as err:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, str(err))
        return
    except ValueError as err:
        connection.send_error(msg["id"], websocket_api.ERR_INVALID_FORMAT, str(err))
        return
    connection.send_result(msg["id"], {"entry": entry})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/delete_changelog",
        vol.Required("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_delete_changelog(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Delete a changelog entry."""
    if not _check_access(hass, connection, msg, is_write=True):
        return
    try:
        await _get_store(hass).async_delete_changelog(msg["entry_id"])
    except KeyError as err:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, str(err))
        return
    connection.send_result(msg["id"], {"deleted": msg["entry_id"]})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/save_doc",
        vol.Optional("doc_id"): vol.Any(str, None),
        vol.Required("title"): str,
        vol.Optional("content", default=""): str,
        vol.Optional("section", default="General"): str,
        vol.Optional("tags", default=[]): vol.Any(list, str),
        vol.Optional("entities", default=[]): vol.Any(list, str),
        vol.Optional("edit_links", default=[]): vol.Any(list, str),
        vol.Optional("pinned", default=False): bool,
    }
)
@websocket_api.async_response
async def ws_save_doc(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Create or update a reference doc."""
    if not _check_access(hass, connection, msg, is_write=True):
        return
    try:
        doc = await _get_store(hass).async_save_doc(
            doc_id=msg.get("doc_id"),
            title=msg["title"],
            content=msg.get("content", ""),
            section=msg.get("section", "General"),
            tags=msg.get("tags"),
            entities=msg.get("entities"),
            edit_links=msg.get("edit_links"),
            pinned=msg.get("pinned", False),
        )
    except ValueError as err:
        connection.send_error(msg["id"], websocket_api.ERR_INVALID_FORMAT, str(err))
        return
    connection.send_result(msg["id"], {"doc": doc})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/delete_doc",
        vol.Required("doc_id"): str,
    }
)
@websocket_api.async_response
async def ws_delete_doc(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Delete a reference doc."""
    if not _check_access(hass, connection, msg, is_write=True):
        return
    try:
        await _get_store(hass).async_delete_doc(msg["doc_id"])
    except KeyError as err:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, str(err))
        return
    connection.send_result(msg["id"], {"deleted": msg["doc_id"]})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/add_roadmap",
        vol.Required("title"): str,
        vol.Optional("notes", default=""): str,
        vol.Optional("status", default="Idea"): str,
        vol.Optional("priority", default="Medium"): str,
        vol.Optional("category", default="Other"): str,
        vol.Optional("tags", default=[]): vol.Any(list, str),
        vol.Optional("entities", default=[]): vol.Any(list, str),
        vol.Optional("edit_links", default=[]): vol.Any(list, str),
        vol.Optional("pinned", default=False): bool,
    }
)
@websocket_api.async_response
async def ws_add_roadmap(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Create a roadmap item."""
    if not _check_access(hass, connection, msg, is_write=True):
        return
    try:
        item = await _get_store(hass).async_add_roadmap(
            title=msg["title"],
            notes=msg.get("notes", ""),
            status=msg.get("status", "Idea"),
            priority=msg.get("priority", "Medium"),
            category=msg.get("category", "Other"),
            tags=msg.get("tags"),
            entities=msg.get("entities"),
            edit_links=msg.get("edit_links"),
            pinned=msg.get("pinned", False),
        )
    except ValueError as err:
        connection.send_error(msg["id"], websocket_api.ERR_INVALID_FORMAT, str(err))
        return
    connection.send_result(msg["id"], {"item": item})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/update_roadmap",
        vol.Required("item_id"): str,
        vol.Optional("title"): str,
        vol.Optional("notes"): str,
        vol.Optional("status"): str,
        vol.Optional("priority"): str,
        vol.Optional("category"): str,
        vol.Optional("tags"): vol.Any(list, str),
        vol.Optional("entities"): vol.Any(list, str),
        vol.Optional("edit_links"): vol.Any(list, str),
        vol.Optional("pinned"): bool,
    }
)
@websocket_api.async_response
async def ws_update_roadmap(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Update an existing roadmap item."""
    if not _check_access(hass, connection, msg, is_write=True):
        return
    updates = {
        key: msg[key]
        for key in (
            "title",
            "notes",
            "status",
            "priority",
            "category",
            "tags",
            "entities",
            "edit_links",
            "pinned",
        )
        if key in msg
    }
    try:
        item = await _get_store(hass).async_update_roadmap(msg["item_id"], **updates)
    except KeyError as err:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, str(err))
        return
    except ValueError as err:
        connection.send_error(msg["id"], websocket_api.ERR_INVALID_FORMAT, str(err))
        return
    connection.send_result(msg["id"], {"item": item})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/delete_roadmap",
        vol.Required("item_id"): str,
    }
)
@websocket_api.async_response
async def ws_delete_roadmap(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Delete a roadmap item."""
    if not _check_access(hass, connection, msg, is_write=True):
        return
    try:
        await _get_store(hass).async_delete_roadmap(msg["item_id"])
    except KeyError as err:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, str(err))
        return
    connection.send_result(msg["id"], {"deleted": msg["item_id"]})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/promote_roadmap",
        vol.Required("item_id"): str,
        vol.Optional("date"): vol.Any(str, None),
        vol.Optional("mark_done", default=True): bool,
    }
)
@websocket_api.async_response
async def ws_promote_roadmap(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Promote a roadmap item into the changelog."""
    if not _check_access(hass, connection, msg, is_write=True):
        return
    try:
        result = await _get_store(hass).async_promote_roadmap(
            msg["item_id"],
            date=msg.get("date"),
            mark_done=msg.get("mark_done", True),
        )
    except KeyError as err:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, str(err))
        return
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/export_markdown"}
)
@websocket_api.async_response
async def ws_export_markdown(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Export all entries and docs as Markdown."""
    if not _check_access(hass, connection, msg, is_write=False):
        return
    markdown = await _get_store(hass).async_export_markdown()
    connection.send_result(msg["id"], {"markdown": markdown})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/export_json"}
)
@websocket_api.async_response
async def ws_export_json(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Export all entries, docs, and roadmap items as a JSON backup."""
    if not _check_access(hass, connection, msg, is_write=False):
        return
    backup = await _get_store(hass).async_export_json()
    connection.send_result(msg["id"], {"backup": backup})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/import_json",
        vol.Required("payload"): dict,
        vol.Optional("mode", default="merge"): vol.In(["merge", "replace"]),
    }
)
@websocket_api.async_response
async def ws_import_json(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Import a JSON backup (merge or replace)."""
    if not _check_access(hass, connection, msg, is_write=True):
        return
    try:
        imported = await _get_store(hass).async_import_json(
            msg["payload"], mode=msg.get("mode", "merge")
        )
    except ValueError as err:
        connection.send_error(msg["id"], websocket_api.ERR_INVALID_FORMAT, str(err))
        return
    connection.send_result(msg["id"], {"imported": imported})
