"""Service registrations for HA Self Docs."""

from __future__ import annotations

import voluptuous as vol

from homeassistant.core import (
    HomeAssistant,
    ServiceCall,
    ServiceResponse,
    SupportsResponse,
)
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import config_validation as cv

from .const import DATA_SERVICES_REGISTERED, DATA_STORE, DOMAIN
from .storage import SelfDocsStore

SERVICE_ADD_CHANGELOG = "add_changelog"
SERVICE_UPDATE_CHANGELOG = "update_changelog"
SERVICE_DELETE_CHANGELOG = "delete_changelog"
SERVICE_SAVE_DOC = "save_doc"
SERVICE_DELETE_DOC = "delete_doc"
SERVICE_GET_ENTRIES = "get_entries"

ALL_SERVICES = (
    SERVICE_ADD_CHANGELOG,
    SERVICE_UPDATE_CHANGELOG,
    SERVICE_DELETE_CHANGELOG,
    SERVICE_SAVE_DOC,
    SERVICE_DELETE_DOC,
    SERVICE_GET_ENTRIES,
)

ADD_CHANGELOG_SCHEMA = vol.Schema(
    {
        vol.Required("title"): cv.string,
        vol.Optional("body", default=""): cv.string,
        vol.Optional("category", default="Other"): cv.string,
        vol.Optional("date"): cv.string,
        vol.Optional("tags"): vol.Any([cv.string], cv.string),
        vol.Optional("entities"): vol.Any([cv.string], cv.string),
        vol.Optional("edit_links"): vol.Any(list, cv.string),
        vol.Optional("pinned", default=False): cv.boolean,
        vol.Optional("id"): cv.string,
    }
)

UPDATE_CHANGELOG_SCHEMA = vol.Schema(
    {
        vol.Required("id"): cv.string,
        vol.Optional("title"): cv.string,
        vol.Optional("body"): cv.string,
        vol.Optional("category"): cv.string,
        vol.Optional("date"): cv.string,
        vol.Optional("tags"): vol.Any([cv.string], cv.string),
        vol.Optional("entities"): vol.Any([cv.string], cv.string),
        vol.Optional("edit_links"): vol.Any(list, cv.string),
        vol.Optional("pinned"): cv.boolean,
    }
)

DELETE_SCHEMA = vol.Schema({vol.Required("id"): cv.string})

SAVE_DOC_SCHEMA = vol.Schema(
    {
        vol.Required("title"): cv.string,
        vol.Optional("content", default=""): cv.string,
        vol.Optional("section", default="General"): cv.string,
        vol.Optional("id"): cv.string,
        vol.Optional("tags"): vol.Any([cv.string], cv.string),
        vol.Optional("entities"): vol.Any([cv.string], cv.string),
        vol.Optional("edit_links"): vol.Any(list, cv.string),
        vol.Optional("pinned", default=False): cv.boolean,
    }
)

GET_ENTRIES_SCHEMA = vol.Schema(
    {
        vol.Optional("kind", default="all"): vol.In(["all", "changelog", "docs"]),
        vol.Optional("category"): cv.string,
        vol.Optional("section"): cv.string,
        vol.Optional("tag"): cv.string,
        vol.Optional("search"): cv.string,
    }
)


def _get_store(hass: HomeAssistant) -> SelfDocsStore:
    """Return the active SelfDocsStore."""
    return hass.data[DOMAIN][DATA_STORE]


def async_register_services(hass: HomeAssistant) -> None:
    """Register HA Self Docs services."""
    domain_data = hass.data.setdefault(DOMAIN, {})
    if domain_data.get(DATA_SERVICES_REGISTERED):
        return

    async def handle_add_changelog(call: ServiceCall) -> ServiceResponse:
        try:
            entry = await _get_store(hass).async_add_changelog(
                title=call.data["title"],
                body=call.data.get("body", ""),
                category=call.data.get("category", "Other"),
                date=call.data.get("date"),
                tags=call.data.get("tags"),
                entities=call.data.get("entities"),
                edit_links=call.data.get("edit_links"),
                pinned=call.data.get("pinned", False),
                entry_id=call.data.get("id"),
            )
        except ValueError as err:
            raise HomeAssistantError(str(err)) from err
        return {"entry": entry}

    async def handle_update_changelog(call: ServiceCall) -> ServiceResponse:
        updates = {
            k: call.data[k]
            for k in (
                "title",
                "body",
                "category",
                "date",
                "tags",
                "entities",
                "edit_links",
                "pinned",
            )
            if k in call.data
        }
        try:
            entry = await _get_store(hass).async_update_changelog(
                call.data["id"], **updates
            )
        except (KeyError, ValueError) as err:
            raise HomeAssistantError(str(err)) from err
        return {"entry": entry}

    async def handle_delete_changelog(call: ServiceCall) -> None:
        try:
            await _get_store(hass).async_delete_changelog(call.data["id"])
        except KeyError as err:
            raise HomeAssistantError(str(err)) from err

    async def handle_save_doc(call: ServiceCall) -> ServiceResponse:
        try:
            doc = await _get_store(hass).async_save_doc(
                doc_id=call.data.get("id"),
                title=call.data["title"],
                content=call.data.get("content", ""),
                section=call.data.get("section", "General"),
                tags=call.data.get("tags"),
                entities=call.data.get("entities"),
                edit_links=call.data.get("edit_links"),
                pinned=call.data.get("pinned", False),
            )
        except ValueError as err:
            raise HomeAssistantError(str(err)) from err
        return {"doc": doc}

    async def handle_delete_doc(call: ServiceCall) -> None:
        try:
            await _get_store(hass).async_delete_doc(call.data["id"])
        except KeyError as err:
            raise HomeAssistantError(str(err)) from err

    async def handle_get_entries(call: ServiceCall) -> ServiceResponse:
        return await _get_store(hass).async_query(
            kind=call.data.get("kind", "all"),
            category=call.data.get("category"),
            section=call.data.get("section"),
            tag=call.data.get("tag"),
            search=call.data.get("search"),
        )

    hass.services.async_register(
        DOMAIN,
        SERVICE_ADD_CHANGELOG,
        handle_add_changelog,
        schema=ADD_CHANGELOG_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_UPDATE_CHANGELOG,
        handle_update_changelog,
        schema=UPDATE_CHANGELOG_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_DELETE_CHANGELOG,
        handle_delete_changelog,
        schema=DELETE_SCHEMA,
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_SAVE_DOC,
        handle_save_doc,
        schema=SAVE_DOC_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_DELETE_DOC,
        handle_delete_doc,
        schema=DELETE_SCHEMA,
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_GET_ENTRIES,
        handle_get_entries,
        schema=GET_ENTRIES_SCHEMA,
        supports_response=SupportsResponse.ONLY,
    )
    domain_data[DATA_SERVICES_REGISTERED] = True


def async_unregister_services(hass: HomeAssistant) -> None:
    """Remove HA Self Docs services when the last entry unloads."""
    domain_data = hass.data.get(DOMAIN, {})
    if not domain_data.get(DATA_SERVICES_REGISTERED):
        return
    for service in ALL_SERVICES:
        if hass.services.has_service(DOMAIN, service):
            hass.services.async_remove(DOMAIN, service)
    domain_data[DATA_SERVICES_REGISTERED] = False
