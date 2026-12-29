"""Constants for the HA Self Docs integration."""

from __future__ import annotations

DOMAIN = "ha_self_docs"
VERSION = "0.3.0"

STORAGE_KEY = "ha_self_docs"
STORAGE_VERSION = 1

FRONTEND_URL_PATH = "ha-self-docs"
STATIC_URL_PATH = "/ha_self_docs_static"
PANEL_COMPONENT_NAME = "ha-self-docs-panel"

EVENT_UPDATED = "ha_self_docs_updated"

CONF_SIDEBAR_TITLE = "sidebar_title"
CONF_SIDEBAR_ICON = "sidebar_icon"
CONF_REQUIRE_ADMIN = "require_admin"

DEFAULT_SIDEBAR_TITLE = "Self Docs"
DEFAULT_SIDEBAR_ICON = "mdi:book-open-page-variant"
DEFAULT_REQUIRE_ADMIN = True

DEFAULT_CATEGORIES: list[str] = [
    "Automation",
    "Template / Helper",
    "Dashboard",
    "Integration",
    "YAML",
    "Network / Hardware",
    "Fix",
    "Other",
]

DEFAULT_DOC_SECTIONS: list[str] = [
    "Automation Flows",
    "Template Helpers",
    "Integrations",
    "YAML Customizations",
    "Hardware & Network",
    "General",
]

DEFAULT_ROADMAP_STATUSES: list[str] = [
    "In Progress",
    "Idea",
    "Blocked",
    "Done",
]

DEFAULT_ROADMAP_PRIORITIES: list[str] = [
    "High",
    "Medium",
    "Low",
]

DATA_STORE = "store"
DATA_STATIC_REGISTERED = "static_registered"
DATA_WS_REGISTERED = "ws_registered"
DATA_SERVICES_REGISTERED = "services_registered"
