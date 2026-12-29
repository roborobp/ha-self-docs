"""Local storage layer for HA Self Docs."""

from __future__ import annotations

import asyncio
from copy import deepcopy
import re
from typing import Any
import uuid

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import (
    DEFAULT_CATEGORIES,
    DEFAULT_DOC_SECTIONS,
    DEFAULT_ROADMAP_PRIORITIES,
    DEFAULT_ROADMAP_STATUSES,
    EVENT_UPDATED,
    STORAGE_KEY,
    STORAGE_VERSION,
)

_NON_SLUG_RE = re.compile(r"[^a-z0-9]+")
_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def slugify_id(text: str) -> str:
    """Create a URL-safe slug identifier."""
    slug = _NON_SLUG_RE.sub("-", (text or "").strip().lower()).strip("-")
    return slug or uuid.uuid4().hex[:8]


def normalize_tags(tags: list[str] | str | None) -> list[str]:
    """Normalize tags from a list or comma-separated string."""
    if not tags:
        return []
    raw_items = tags.split(",") if isinstance(tags, str) else list(tags)
    seen: set[str] = set()
    result: list[str] = []
    for item in raw_items:
        cleaned = str(item).strip().lstrip("#").strip().lower()
        if cleaned and cleaned not in seen:
            seen.add(cleaned)
            result.append(cleaned)
    return result


def normalize_entities(entities: list[str] | str | None) -> list[str]:
    """Normalize entity IDs from a list or comma/newline-separated string."""
    if not entities:
        return []
    if isinstance(entities, str):
        raw_items = re.split(r"[\n,]+", entities)
    else:
        raw_items = list(entities)
    seen: set[str] = set()
    result: list[str] = []
    for item in raw_items:
        cleaned = str(item).strip()
        if cleaned and cleaned not in seen:
            seen.add(cleaned)
            result.append(cleaned)
    return result


def normalize_edit_links(
    links: list[dict[str, Any] | str] | str | None,
) -> list[dict[str, str]]:
    """Normalize edit links from dicts or 'Label | /url' strings."""
    if not links:
        return []
    raw_items: list[Any]
    if isinstance(links, str):
        raw_items = [line.strip() for line in links.splitlines() if line.strip()]
    else:
        raw_items = list(links)

    result: list[dict[str, str]] = []
    for item in raw_items:
        if isinstance(item, dict):
            url = str(item.get("url", "")).strip()
            label = str(item.get("label", "")).strip() or url
            if url and _is_safe_url(url):
                result.append({"label": label, "url": url})
        elif isinstance(item, str):
            if "|" in item:
                label_part, url_part = item.split("|", 1)
                label = label_part.strip()
                url = url_part.strip()
            else:
                url = item.strip()
                label = url
            if url and _is_safe_url(url):
                result.append({"label": label or url, "url": url})
    return result


def _is_safe_url(url: str) -> bool:
    """Allow relative paths and http(s) URLs only."""
    lower = url.strip().lower()
    return (
        lower.startswith("/")
        or lower.startswith("https://")
        or lower.startswith("http://")
    )


def _normalize_date(value: str | None) -> str:
    """Validate YYYY-MM-DD date string or default to local today."""
    if value and _DATE_RE.match(value.strip()):
        return value.strip()
    return dt_util.now().strftime("%Y-%m-%d")


def _default_data() -> dict[str, Any]:
    """Return initial empty store payload."""
    return {
        "changelog": [],
        "docs": [],
        "roadmap": [],
        "categories": list(DEFAULT_CATEGORIES),
        "doc_sections": list(DEFAULT_DOC_SECTIONS),
        "roadmap_statuses": list(DEFAULT_ROADMAP_STATUSES),
        "roadmap_priorities": list(DEFAULT_ROADMAP_PRIORITIES),
    }


class SelfDocsStore:
    """Manages HA Self Docs data in Home Assistant's .storage directory."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Initialize the store."""
        self.hass = hass
        self._store: Store[dict[str, Any]] = Store(
            hass, STORAGE_VERSION, STORAGE_KEY
        )
        self._lock = asyncio.Lock()
        self._data: dict[str, Any] = _default_data()
        self._loaded = False

    async def async_load(self) -> None:
        """Load stored data from disk."""
        async with self._lock:
            stored = await self._store.async_load()
            if isinstance(stored, dict):
                self._data = {
                    "changelog": list(stored.get("changelog", [])),
                    "docs": list(stored.get("docs", [])),
                    "roadmap": list(stored.get("roadmap", [])),
                    "categories": list(
                        stored.get("categories") or DEFAULT_CATEGORIES
                    ),
                    "doc_sections": list(
                        stored.get("doc_sections") or DEFAULT_DOC_SECTIONS
                    ),
                    "roadmap_statuses": list(
                        stored.get("roadmap_statuses") or DEFAULT_ROADMAP_STATUSES
                    ),
                    "roadmap_priorities": list(
                        stored.get("roadmap_priorities")
                        or DEFAULT_ROADMAP_PRIORITIES
                    ),
                }
            else:
                self._data = _default_data()
            self._loaded = True

    async def _async_save_unlocked(self, action: str, item_id: str) -> None:
        """Persist data to disk and broadcast an update event (lock must be held)."""
        await self._store.async_save(self._data)
        self.hass.bus.async_fire(
            EVENT_UPDATED,
            {"action": action, "id": item_id},
        )

    def _ensure_option_unlocked(
        self, key: str, value: str, fallback_last: str
    ) -> None:
        """Persist a custom category or section option if not already listed."""
        clean = (value or "").strip()
        if not clean:
            return
        options: list[str] = self._data.setdefault(key, [])
        if any(existing.lower() == clean.lower() for existing in options):
            return
        if options and options[-1].lower() == fallback_last.lower():
            options.insert(len(options) - 1, clean)
        else:
            options.append(clean)

    def _sort_changelog(self) -> list[dict[str, Any]]:
        """Return changelog sorted newest date first, pinned first within date."""
        return sorted(
            self._data["changelog"],
            key=lambda e: (
                e.get("date", ""),
                1 if e.get("pinned") else 0,
                e.get("created_at", ""),
            ),
            reverse=True,
        )

    def _sort_docs(self) -> list[dict[str, Any]]:
        """Return docs sorted pinned first, then section order, then title."""
        section_rank = {
            name: idx for idx, name in enumerate(self._data["doc_sections"])
        }
        return sorted(
            self._data["docs"],
            key=lambda d: (
                0 if d.get("pinned") else 1,
                section_rank.get(d.get("section", ""), 999),
                d.get("title", "").lower(),
            ),
        )

    def _sort_roadmap(self) -> list[dict[str, Any]]:
        """Return roadmap items sorted by status, pinned, priority, then title."""
        status_rank = {
            name: idx for idx, name in enumerate(self._data["roadmap_statuses"])
        }
        priority_rank = {
            name: idx
            for idx, name in enumerate(self._data["roadmap_priorities"])
        }
        return sorted(
            self._data["roadmap"],
            key=lambda item: (
                status_rank.get(item.get("status", ""), 999),
                0 if item.get("pinned") else 1,
                priority_rank.get(item.get("priority", ""), 999),
                item.get("title", "").lower(),
            ),
        )

    async def async_get_all(self) -> dict[str, Any]:
        """Return a deep copy of all stored data plus sorted entries."""
        if not self._loaded:
            await self.async_load()
        async with self._lock:
            return {
                "changelog": deepcopy(self._sort_changelog()),
                "docs": deepcopy(self._sort_docs()),
                "roadmap": deepcopy(self._sort_roadmap()),
                "categories": list(self._data["categories"]),
                "doc_sections": list(self._data["doc_sections"]),
                "roadmap_statuses": list(self._data["roadmap_statuses"]),
                "roadmap_priorities": list(self._data["roadmap_priorities"]),
            }

    async def async_add_changelog(
        self,
        *,
        title: str,
        body: str,
        category: str = "Other",
        date: str | None = None,
        tags: list[str] | str | None = None,
        entities: list[str] | str | None = None,
        edit_links: list[dict[str, Any] | str] | str | None = None,
        pinned: bool = False,
        entry_id: str | None = None,
    ) -> dict[str, Any]:
        """Create and store a new changelog entry."""
        if not self._loaded:
            await self.async_load()
        now_iso = dt_util.now().isoformat()
        clean_title = title.strip()
        if not clean_title:
            raise ValueError("Changelog title is required")

        async with self._lock:
            new_id = entry_id.strip() if entry_id else uuid.uuid4().hex[:12]
            existing_ids = {e["id"] for e in self._data["changelog"]}
            if new_id in existing_ids:
                new_id = f"{slugify_id(new_id)}-{uuid.uuid4().hex[:6]}"

            clean_category = (category or "Other").strip() or "Other"
            self._ensure_option_unlocked("categories", clean_category, "Other")
            entry: dict[str, Any] = {
                "id": new_id,
                "date": _normalize_date(date),
                "title": clean_title,
                "category": clean_category,
                "tags": normalize_tags(tags),
                "body": body or "",
                "entities": normalize_entities(entities),
                "edit_links": normalize_edit_links(edit_links),
                "pinned": bool(pinned),
                "created_at": now_iso,
                "updated_at": now_iso,
            }
            self._data["changelog"].append(entry)
            await self._async_save_unlocked("add_changelog", new_id)
            return deepcopy(entry)

    async def async_update_changelog(
        self,
        entry_id: str,
        **updates: Any,
    ) -> dict[str, Any]:
        """Update an existing changelog entry by ID."""
        if not self._loaded:
            await self.async_load()
        async with self._lock:
            target = next(
                (e for e in self._data["changelog"] if e.get("id") == entry_id),
                None,
            )
            if target is None:
                raise KeyError(f"Changelog entry '{entry_id}' not found")

            if "title" in updates and updates["title"] is not None:
                clean_title = str(updates["title"]).strip()
                if not clean_title:
                    raise ValueError("Changelog title cannot be empty")
                target["title"] = clean_title
            if "body" in updates and updates["body"] is not None:
                target["body"] = str(updates["body"])
            if "category" in updates and updates["category"] is not None:
                clean_category = str(updates["category"]).strip() or "Other"
                self._ensure_option_unlocked("categories", clean_category, "Other")
                target["category"] = clean_category
            if "date" in updates and updates["date"] is not None:
                target["date"] = _normalize_date(str(updates["date"]))
            if "tags" in updates and updates["tags"] is not None:
                target["tags"] = normalize_tags(updates["tags"])
            if "entities" in updates and updates["entities"] is not None:
                target["entities"] = normalize_entities(updates["entities"])
            if "edit_links" in updates and updates["edit_links"] is not None:
                target["edit_links"] = normalize_edit_links(updates["edit_links"])
            if "pinned" in updates and updates["pinned"] is not None:
                target["pinned"] = bool(updates["pinned"])

            target["updated_at"] = dt_util.now().isoformat()
            await self._async_save_unlocked("update_changelog", entry_id)
            return deepcopy(target)

    async def async_delete_changelog(self, entry_id: str) -> bool:
        """Delete a changelog entry by ID."""
        if not self._loaded:
            await self.async_load()
        async with self._lock:
            before = len(self._data["changelog"])
            self._data["changelog"] = [
                e for e in self._data["changelog"] if e.get("id") != entry_id
            ]
            if len(self._data["changelog"]) == before:
                raise KeyError(f"Changelog entry '{entry_id}' not found")
            await self._async_save_unlocked("delete_changelog", entry_id)
            return True

    async def async_save_doc(
        self,
        *,
        title: str,
        content: str,
        section: str = "General",
        doc_id: str | None = None,
        tags: list[str] | str | None = None,
        entities: list[str] | str | None = None,
        edit_links: list[dict[str, Any] | str] | str | None = None,
        pinned: bool = False,
    ) -> dict[str, Any]:
        """Create or update (upsert) a reference doc."""
        if not self._loaded:
            await self.async_load()
        clean_title = title.strip()
        if not clean_title:
            raise ValueError("Doc title is required")

        now_iso = dt_util.now().isoformat()
        target_id = slugify_id(doc_id or clean_title)
        clean_section = (section or "General").strip() or "General"

        async with self._lock:
            self._ensure_option_unlocked("doc_sections", clean_section, "General")
            existing = next(
                (d for d in self._data["docs"] if d.get("id") == target_id),
                None,
            )
            if existing is not None:
                existing["title"] = clean_title
                existing["content"] = content or ""
                existing["section"] = clean_section
                if tags is not None:
                    existing["tags"] = normalize_tags(tags)
                if entities is not None:
                    existing["entities"] = normalize_entities(entities)
                if edit_links is not None:
                    existing["edit_links"] = normalize_edit_links(edit_links)
                existing["pinned"] = bool(pinned)
                existing["updated_at"] = now_iso
                await self._async_save_unlocked("save_doc", target_id)
                return deepcopy(existing)

            doc: dict[str, Any] = {
                "id": target_id,
                "title": clean_title,
                "section": clean_section,
                "tags": normalize_tags(tags),
                "content": content or "",
                "entities": normalize_entities(entities),
                "edit_links": normalize_edit_links(edit_links),
                "pinned": bool(pinned),
                "created_at": now_iso,
                "updated_at": now_iso,
            }
            self._data["docs"].append(doc)
            await self._async_save_unlocked("save_doc", target_id)
            return deepcopy(doc)

    async def async_delete_doc(self, doc_id: str) -> bool:
        """Delete a reference doc by ID."""
        if not self._loaded:
            await self.async_load()
        async with self._lock:
            before = len(self._data["docs"])
            self._data["docs"] = [
                d for d in self._data["docs"] if d.get("id") != doc_id
            ]
            if len(self._data["docs"]) == before:
                raise KeyError(f"Doc '{doc_id}' not found")
            await self._async_save_unlocked("delete_doc", doc_id)
            return True

    async def async_add_roadmap(
        self,
        *,
        title: str,
        notes: str = "",
        status: str = "Idea",
        priority: str = "Medium",
        category: str = "Other",
        tags: list[str] | str | None = None,
        entities: list[str] | str | None = None,
        edit_links: list[dict[str, Any] | str] | str | None = None,
        pinned: bool = False,
        item_id: str | None = None,
    ) -> dict[str, Any]:
        """Create and store a new roadmap item."""
        if not self._loaded:
            await self.async_load()
        clean_title = title.strip()
        if not clean_title:
            raise ValueError("Roadmap title is required")

        now_iso = dt_util.now().isoformat()
        async with self._lock:
            new_id = item_id.strip() if item_id else uuid.uuid4().hex[:12]
            existing_ids = {i["id"] for i in self._data["roadmap"]}
            if new_id in existing_ids:
                new_id = f"{slugify_id(new_id)}-{uuid.uuid4().hex[:6]}"

            clean_category = (category or "Other").strip() or "Other"
            self._ensure_option_unlocked("categories", clean_category, "Other")
            item: dict[str, Any] = {
                "id": new_id,
                "title": clean_title,
                "notes": notes or "",
                "status": (status or "Idea").strip() or "Idea",
                "priority": (priority or "Medium").strip() or "Medium",
                "category": clean_category,
                "tags": normalize_tags(tags),
                "entities": normalize_entities(entities),
                "edit_links": normalize_edit_links(edit_links),
                "pinned": bool(pinned),
                "created_at": now_iso,
                "updated_at": now_iso,
            }
            self._data["roadmap"].append(item)
            await self._async_save_unlocked("add_roadmap", new_id)
            return deepcopy(item)

    async def async_update_roadmap(
        self,
        item_id: str,
        **updates: Any,
    ) -> dict[str, Any]:
        """Update an existing roadmap item by ID."""
        if not self._loaded:
            await self.async_load()
        async with self._lock:
            target = next(
                (i for i in self._data["roadmap"] if i.get("id") == item_id),
                None,
            )
            if target is None:
                raise KeyError(f"Roadmap item '{item_id}' not found")

            if "title" in updates and updates["title"] is not None:
                clean_title = str(updates["title"]).strip()
                if not clean_title:
                    raise ValueError("Roadmap title cannot be empty")
                target["title"] = clean_title
            if "notes" in updates and updates["notes"] is not None:
                target["notes"] = str(updates["notes"])
            if "status" in updates and updates["status"] is not None:
                target["status"] = str(updates["status"]).strip() or "Idea"
            if "priority" in updates and updates["priority"] is not None:
                target["priority"] = str(updates["priority"]).strip() or "Medium"
            if "category" in updates and updates["category"] is not None:
                clean_category = str(updates["category"]).strip() or "Other"
                self._ensure_option_unlocked("categories", clean_category, "Other")
                target["category"] = clean_category
            if "tags" in updates and updates["tags"] is not None:
                target["tags"] = normalize_tags(updates["tags"])
            if "entities" in updates and updates["entities"] is not None:
                target["entities"] = normalize_entities(updates["entities"])
            if "edit_links" in updates and updates["edit_links"] is not None:
                target["edit_links"] = normalize_edit_links(updates["edit_links"])
            if "pinned" in updates and updates["pinned"] is not None:
                target["pinned"] = bool(updates["pinned"])

            target["updated_at"] = dt_util.now().isoformat()
            await self._async_save_unlocked("update_roadmap", item_id)
            return deepcopy(target)

    async def async_delete_roadmap(self, item_id: str) -> bool:
        """Delete a roadmap item by ID."""
        if not self._loaded:
            await self.async_load()
        async with self._lock:
            before = len(self._data["roadmap"])
            self._data["roadmap"] = [
                i for i in self._data["roadmap"] if i.get("id") != item_id
            ]
            if len(self._data["roadmap"]) == before:
                raise KeyError(f"Roadmap item '{item_id}' not found")
            await self._async_save_unlocked("delete_roadmap", item_id)
            return True

    async def async_promote_roadmap(
        self,
        item_id: str,
        *,
        date: str | None = None,
        mark_done: bool = True,
    ) -> dict[str, Any]:
        """Log a roadmap item into the changelog and mark it Done or remove it."""
        if not self._loaded:
            await self.async_load()
        now_iso = dt_util.now().isoformat()
        async with self._lock:
            target = next(
                (i for i in self._data["roadmap"] if i.get("id") == item_id),
                None,
            )
            if target is None:
                raise KeyError(f"Roadmap item '{item_id}' not found")

            new_entry_id = uuid.uuid4().hex[:12]
            entry: dict[str, Any] = {
                "id": new_entry_id,
                "date": _normalize_date(date),
                "title": target["title"],
                "category": target.get("category", "Other") or "Other",
                "tags": list(target.get("tags", [])),
                "body": target.get("notes", ""),
                "entities": list(target.get("entities", [])),
                "edit_links": deepcopy(target.get("edit_links", [])),
                "pinned": False,
                "created_at": now_iso,
                "updated_at": now_iso,
            }
            self._data["changelog"].append(entry)

            if mark_done:
                target["status"] = "Done"
                target["updated_at"] = now_iso
                promoted_roadmap = deepcopy(target)
            else:
                self._data["roadmap"] = [
                    i for i in self._data["roadmap"] if i.get("id") != item_id
                ]
                promoted_roadmap = None

            await self._async_save_unlocked("promote_roadmap", item_id)
            return {"entry": deepcopy(entry), "roadmap_item": promoted_roadmap}

    async def async_query(
        self,
        *,
        kind: str = "all",
        category: str | None = None,
        section: str | None = None,
        status: str | None = None,
        priority: str | None = None,
        tag: str | None = None,
        search: str | None = None,
    ) -> dict[str, list[dict[str, Any]]]:
        """Filter changelog entries, docs, and/or roadmap items."""
        data = await self.async_get_all()
        norm_tag = tag.strip().lstrip("#").lower() if tag else None
        norm_search = search.strip().lower() if search else None

        def _matches_search(item: dict[str, Any], body_key: str) -> bool:
            if not norm_search:
                return True
            haystack = " ".join(
                [
                    item.get("title", ""),
                    item.get(body_key, ""),
                    item.get("category", ""),
                    item.get("section", ""),
                    item.get("status", ""),
                    item.get("priority", ""),
                    " ".join(item.get("tags", [])),
                    " ".join(item.get("entities", [])),
                ]
            ).lower()
            return norm_search in haystack

        changelog_out: list[dict[str, Any]] = []
        if kind in ("all", "changelog"):
            for entry in data["changelog"]:
                if category and entry.get("category", "").lower() != category.lower():
                    continue
                if norm_tag and norm_tag not in entry.get("tags", []):
                    continue
                if not _matches_search(entry, "body"):
                    continue
                changelog_out.append(entry)

        docs_out: list[dict[str, Any]] = []
        if kind in ("all", "docs"):
            for doc in data["docs"]:
                if section and doc.get("section", "").lower() != section.lower():
                    continue
                if norm_tag and norm_tag not in doc.get("tags", []):
                    continue
                if not _matches_search(doc, "content"):
                    continue
                docs_out.append(doc)

        roadmap_out: list[dict[str, Any]] = []
        if kind in ("all", "roadmap"):
            for item in data["roadmap"]:
                if status and item.get("status", "").lower() != status.lower():
                    continue
                if priority and item.get("priority", "").lower() != priority.lower():
                    continue
                if category and item.get("category", "").lower() != category.lower():
                    continue
                if norm_tag and norm_tag not in item.get("tags", []):
                    continue
                if not _matches_search(item, "notes"):
                    continue
                roadmap_out.append(item)

        return {"changelog": changelog_out, "docs": docs_out, "roadmap": roadmap_out}

    async def async_export_markdown(self) -> str:
        """Export the full changelog and reference docs as Markdown."""
        data = await self.async_get_all()
        exported_at = dt_util.now().strftime("%Y-%m-%d %H:%M")
        lines: list[str] = [
            "# HA Self Docs Export",
            "",
            f"_Exported: {exported_at}_",
            "",
            "---",
            "",
            "## System Changelog",
            "",
        ]

        if not data["changelog"]:
            lines.append("_No changelog entries yet._")
            lines.append("")
        else:
            current_date: str | None = None
            for entry in data["changelog"]:
                entry_date = entry.get("date", "Unknown")
                if entry_date != current_date:
                    current_date = entry_date
                    lines.append(f"### {entry_date}")
                    lines.append("")
                pin_prefix = "📌 " if entry.get("pinned") else ""
                lines.append(
                    f"#### {pin_prefix}{entry['title']} (`{entry.get('category', 'Other')}`)"
                )
                lines.append("")
                if entry.get("tags"):
                    tag_str = " ".join(f"`#{t}`" for t in entry["tags"])
                    lines.append(f"**Tags:** {tag_str}")
                    lines.append("")
                if entry.get("entities"):
                    ent_str = ", ".join(f"`{e}`" for e in entry["entities"])
                    lines.append(f"**Entities:** {ent_str}")
                    lines.append("")
                if entry.get("body"):
                    lines.append(entry["body"].rstrip())
                    lines.append("")
                if entry.get("edit_links"):
                    links_str = " · ".join(
                        f"[{lnk['label']}]({lnk['url']})"
                        for lnk in entry["edit_links"]
                    )
                    lines.append(f"**Links:** {links_str}")
                    lines.append("")

        lines.extend(["---", "", "## Reference Docs", ""])
        if not data["docs"]:
            lines.append("_No reference docs yet._")
            lines.append("")
        else:
            current_section: str | None = None
            for doc in data["docs"]:
                sec = doc.get("section", "General")
                if sec != current_section:
                    current_section = sec
                    lines.append(f"### {sec}")
                    lines.append("")
                pin_prefix = "📌 " if doc.get("pinned") else ""
                lines.append(f"#### {pin_prefix}{doc['title']}")
                lines.append("")
                if doc.get("tags"):
                    tag_str = " ".join(f"`#{t}`" for t in doc["tags"])
                    lines.append(f"**Tags:** {tag_str}")
                    lines.append("")
                if doc.get("entities"):
                    ent_str = ", ".join(f"`{e}`" for e in doc["entities"])
                    lines.append(f"**Entities:** {ent_str}")
                    lines.append("")
                if doc.get("content"):
                    lines.append(doc["content"].rstrip())
                    lines.append("")
                if doc.get("edit_links"):
                    links_str = " · ".join(
                        f"[{lnk['label']}]({lnk['url']})"
                        for lnk in doc["edit_links"]
                    )
                    lines.append(f"**Links:** {links_str}")
                    lines.append("")

        lines.extend(["---", "", "## Roadmap", ""])
        if not data["roadmap"]:
            lines.append("_No roadmap items yet._")
            lines.append("")
        else:
            current_status: str | None = None
            for item in data["roadmap"]:
                st = item.get("status", "Idea")
                if st != current_status:
                    current_status = st
                    lines.append(f"### {st}")
                    lines.append("")
                pin_prefix = "📌 " if item.get("pinned") else ""
                prio = item.get("priority", "Medium")
                cat = item.get("category", "Other")
                lines.append(f"#### {pin_prefix}{item['title']} (`{prio}` · `{cat}`)")
                lines.append("")
                if item.get("tags"):
                    tag_str = " ".join(f"`#{t}`" for t in item["tags"])
                    lines.append(f"**Tags:** {tag_str}")
                    lines.append("")
                if item.get("entities"):
                    ent_str = ", ".join(f"`{e}`" for e in item["entities"])
                    lines.append(f"**Entities:** {ent_str}")
                    lines.append("")
                if item.get("notes"):
                    lines.append(item["notes"].rstrip())
                    lines.append("")
                if item.get("edit_links"):
                    links_str = " · ".join(
                        f"[{lnk['label']}]({lnk['url']})"
                        for lnk in item["edit_links"]
                    )
                    lines.append(f"**Links:** {links_str}")
                    lines.append("")

        return "\n".join(lines).rstrip() + "\n"

    async def async_export_json(self) -> dict[str, Any]:
        """Export the full store payload as a JSON-serializable backup envelope."""
        return {
            "format": "ha_self_docs_backup",
            "schema_version": 1,
            "exported_at": dt_util.now().isoformat(),
            "data": await self.async_get_all(),
        }

    async def async_import_json(
        self,
        payload: dict[str, Any],
        *,
        mode: str = "merge",
    ) -> dict[str, int]:
        """Import a JSON backup envelope or raw data dict (merge or replace)."""
        if mode not in ("merge", "replace"):
            raise ValueError("Import mode must be 'merge' or 'replace'")
        if not isinstance(payload, dict):
            raise ValueError("Backup payload must be a JSON object")

        inner = payload.get("data") if isinstance(payload.get("data"), dict) else payload
        has_any_list = any(
            isinstance(inner.get(key), list)
            for key in ("changelog", "docs", "roadmap")
        )
        if not has_any_list:
            raise ValueError(
                "JSON must contain at least one list: changelog, docs, or roadmap"
            )

        if not self._loaded:
            await self.async_load()
        now_iso = dt_util.now().isoformat()

        norm_cl: list[dict[str, Any]] = []
        for raw in inner.get("changelog") or []:
            if not isinstance(raw, dict):
                continue
            title = str(raw.get("title", "")).strip()
            if not title:
                continue
            item_id = str(raw.get("id") or "").strip() or uuid.uuid4().hex[:12]
            cat = str(raw.get("category") or "Other").strip() or "Other"
            norm_cl.append(
                {
                    "id": item_id,
                    "date": _normalize_date(str(raw.get("date") or "")),
                    "title": title,
                    "category": cat,
                    "tags": normalize_tags(raw.get("tags")),
                    "body": str(raw.get("body") or ""),
                    "entities": normalize_entities(raw.get("entities")),
                    "edit_links": normalize_edit_links(raw.get("edit_links")),
                    "pinned": bool(raw.get("pinned", False)),
                    "created_at": str(raw.get("created_at") or now_iso),
                    "updated_at": str(raw.get("updated_at") or now_iso),
                }
            )

        norm_docs: list[dict[str, Any]] = []
        for raw in inner.get("docs") or []:
            if not isinstance(raw, dict):
                continue
            title = str(raw.get("title", "")).strip()
            if not title:
                continue
            doc_id = slugify_id(str(raw.get("id") or title))
            sec = str(raw.get("section") or "General").strip() or "General"
            norm_docs.append(
                {
                    "id": doc_id,
                    "title": title,
                    "section": sec,
                    "tags": normalize_tags(raw.get("tags")),
                    "content": str(raw.get("content") or ""),
                    "entities": normalize_entities(raw.get("entities")),
                    "edit_links": normalize_edit_links(raw.get("edit_links")),
                    "pinned": bool(raw.get("pinned", False)),
                    "created_at": str(raw.get("created_at") or now_iso),
                    "updated_at": str(raw.get("updated_at") or now_iso),
                }
            )

        norm_rm: list[dict[str, Any]] = []
        for raw in inner.get("roadmap") or []:
            if not isinstance(raw, dict):
                continue
            title = str(raw.get("title", "")).strip()
            if not title:
                continue
            item_id = str(raw.get("id") or "").strip() or uuid.uuid4().hex[:12]
            cat = str(raw.get("category") or "Other").strip() or "Other"
            norm_rm.append(
                {
                    "id": item_id,
                    "title": title,
                    "notes": str(raw.get("notes") or ""),
                    "status": str(raw.get("status") or "Idea").strip() or "Idea",
                    "priority": str(raw.get("priority") or "Medium").strip() or "Medium",
                    "category": cat,
                    "tags": normalize_tags(raw.get("tags")),
                    "entities": normalize_entities(raw.get("entities")),
                    "edit_links": normalize_edit_links(raw.get("edit_links")),
                    "pinned": bool(raw.get("pinned", False)),
                    "created_at": str(raw.get("created_at") or now_iso),
                    "updated_at": str(raw.get("updated_at") or now_iso),
                }
            )

        async with self._lock:
            if mode == "replace":
                self._data["changelog"] = norm_cl
                self._data["docs"] = norm_docs
                self._data["roadmap"] = norm_rm
                self._data["categories"] = list(DEFAULT_CATEGORIES)
                self._data["doc_sections"] = list(DEFAULT_DOC_SECTIONS)
                self._data["roadmap_statuses"] = list(DEFAULT_ROADMAP_STATUSES)
                self._data["roadmap_priorities"] = list(DEFAULT_ROADMAP_PRIORITIES)
            else:
                def _upsert(target_key: str, incoming: list[dict[str, Any]]) -> None:
                    index_by_id = {
                        entry["id"]: idx
                        for idx, entry in enumerate(self._data[target_key])
                    }
                    for entry in incoming:
                        eid = entry["id"]
                        if eid in index_by_id:
                            self._data[target_key][index_by_id[eid]] = entry
                        else:
                            index_by_id[eid] = len(self._data[target_key])
                            self._data[target_key].append(entry)

                _upsert("changelog", norm_cl)
                _upsert("docs", norm_docs)
                _upsert("roadmap", norm_rm)

            if isinstance(inner.get("categories"), list):
                for val in inner["categories"]:
                    self._ensure_option_unlocked("categories", str(val), "Other")
            if isinstance(inner.get("doc_sections"), list):
                for val in inner["doc_sections"]:
                    self._ensure_option_unlocked("doc_sections", str(val), "General")
            for entry in norm_cl:
                self._ensure_option_unlocked("categories", entry["category"], "Other")
            for entry in norm_rm:
                self._ensure_option_unlocked("categories", entry["category"], "Other")
            for doc in norm_docs:
                self._ensure_option_unlocked("doc_sections", doc["section"], "General")

            await self._async_save_unlocked("import_json", mode)
            return {
                "changelog": len(norm_cl),
                "docs": len(norm_docs),
                "roadmap": len(norm_rm),
            }
