"""Playwright Live Browser & UI Verifier for LUMI-OS.

Enables LUMI to open live web apps (including localhost dev servers), click
interactive selectors, capture console/JS runtime errors, inspect rendered DOM
elements, and save visual PNG screenshots — with automatic urllib+BS4 fallback
if browser binaries are unavailable.
"""

from __future__ import annotations

import ipaddress
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

from tools.registry import Tool, ToolRegistry

_BLOCKED_HOSTS = {"169.254.169.254", "metadata.google.internal", "100.100.100.200"}


def _validate_url(raw_url: str) -> tuple[bool, str]:
    url = (raw_url or "").strip()
    if not url:
        return False, "Error: URL cannot be empty."
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme.lower() not in {"http", "https"}:
        return False, f"Error: Unsupported URL scheme '{parsed.scheme}'. Use http:// or https://."
    host = (parsed.hostname or "").lower()
    if not host:
        return False, "Error: Invalid URL hostname."
    if host in _BLOCKED_HOSTS:
        return False, "Error: Cloud metadata host is blocked by security policy."
    try:
        ip = ipaddress.ip_address(host)
        if ip.is_link_local:
            return False, "Error: Link-local metadata address is blocked."
    except ValueError:
        pass
    return True, url


def run_browser_ui_verification(
    url: str,
    click_selector: str = "",
    expect_text: str = "",
    wait_ms: int = 800,
    screenshot_dir: str | Path = "workspace/browser_screenshots",
) -> dict[str, Any]:
    """Verify a live web page using headless Playwright (with HTTP+DOM fallback)."""
    ok, validated = _validate_url(url)
    if not ok:
        return {"ok": False, "engine": "guard", "error": validated}

    shot_root = Path(screenshot_dir)
    shot_root.mkdir(parents=True, exist_ok=True)
    shot_path = shot_root / f"ui_verify_{int(time.time() * 1000)}.png"
    clamped_wait = max(0, min(5000, int(wait_ms or 0)))

    # 1. Primary Engine: Headless Playwright Chromium
    try:
        from playwright.sync_api import sync_playwright

        console_errors: list[str] = []
        page_errors: list[str] = []
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True)
            try:
                page = browser.new_page(viewport={"width": 1440, "height": 900})
                page.on(
                    "console",
                    lambda msg: console_errors.append(f"[{msg.type}] {msg.text[:200]}")
                    if msg.type in {"error", "warning"}
                    else None,
                )
                page.on("pageerror", lambda err: page_errors.append(str(err)[:240]))

                resp = page.goto(validated, wait_until="domcontentloaded", timeout=15000)
                status_code = resp.status if resp is not None else 200
                if clamped_wait > 0:
                    page.wait_for_timeout(clamped_wait)

                clicked = False
                click_note = ""
                if click_selector.strip():
                    sel = click_selector.strip()
                    page.locator(sel).first.click(timeout=5000)
                    clicked = True
                    click_note = f"Clicked `{sel}`"
                    page.wait_for_timeout(300)

                title = page.title()
                body_text = (page.locator("body").inner_text(timeout=3000) or "").strip()
                buttons_count = page.locator("button, a, input, select, textarea").count()
                page.screenshot(path=str(shot_path), full_page=False)

                expect_matched = True
                if expect_text.strip():
                    expect_matched = expect_text.strip().lower() in body_text.lower()

                rel_shot = f"workspace/browser_screenshots/{shot_path.name}"
                return {
                    "ok": (status_code < 400) and expect_matched and not page_errors,
                    "engine": "playwright_chromium",
                    "url": validated,
                    "status_code": status_code,
                    "title": title,
                    "interactive_elements": buttons_count,
                    "clicked": clicked,
                    "click_note": click_note,
                    "expect_matched": expect_matched,
                    "console_issues": console_errors[:8],
                    "js_exceptions": page_errors[:5],
                    "screenshot": rel_shot,
                    "snippet": body_text[:500],
                }
            finally:
                browser.close()
    except Exception as pw_exc:
        pw_fallback_reason = str(pw_exc)[:180]

    # 2. Graceful Fallback: Fast HTTP + BeautifulSoup DOM Verifier
    try:
        req = urllib.request.Request(
            validated,
            headers={"User-Agent": "LUMI-OS-BrowserVerifier/1.0"},
            method="GET",
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            status_code = getattr(resp, "status", 200)
            raw_html = resp.read(250_000).decode("utf-8", errors="replace")

        from bs4 import BeautifulSoup

        soup = BeautifulSoup(raw_html, "html.parser")
        title = (soup.title.string.strip() if soup.title and soup.title.string else "")
        interactive = len(soup.find_all(["button", "a", "input", "select", "textarea"]))
        visible_text = " ".join(soup.stripped_strings)[:600]
        selector_found = None
        if click_selector.strip():
            try:
                selector_found = bool(soup.select(click_selector.strip()))
            except Exception:
                selector_found = False
        expect_matched = True
        if expect_text.strip():
            expect_matched = expect_text.strip().lower() in visible_text.lower()

        return {
            "ok": (status_code < 400) and expect_matched and (selector_found is not False),
            "engine": "http_dom_fallback",
            "playwright_note": pw_fallback_reason,
            "url": validated,
            "status_code": status_code,
            "title": title,
            "interactive_elements": interactive,
            "selector_found": selector_found,
            "expect_matched": expect_matched,
            "console_issues": [],
            "js_exceptions": [],
            "screenshot": None,
            "snippet": visible_text[:500],
        }
    except Exception as http_exc:
        return {
            "ok": False,
            "engine": "http_dom_fallback",
            "url": validated,
            "error": f"Failed to load {validated}: {http_exc}",
        }


def format_browser_report(res: dict[str, Any]) -> str:
    if res.get("error"):
        return f"❌ Browser UI Verification Failed: {res['error']}"
    badge = "✅ UI VERIFIED" if res.get("ok") else "⚠️ UI ISSUES DETECTED"
    lines = [
        f"### 🌐 {badge} (`{res.get('engine')}`)",
        f"- **URL:** `{res.get('url')}` (HTTP `{res.get('status_code')}`)",
        f"- **Title:** {res.get('title') or '(untitled)'}",
        f"- **Interactive Controls:** `{res.get('interactive_elements', 0)}`",
    ]
    if res.get("click_note"):
        lines.append(f"- **Action:** {res['click_note']} ✅")
    elif res.get("selector_found") is not None:
        lines.append(f"- **Selector Present in DOM:** `{res['selector_found']}`")
    if res.get("screenshot"):
        lines.append(f"- **Screenshot Saved:** `{res['screenshot']}`")
    if res.get("js_exceptions"):
        lines.append(f"- **Uncaught JS Exceptions:** `{res['js_exceptions']}`")
    if res.get("console_issues"):
        lines.append(f"- **Console Warnings/Errors:** `{res['console_issues']}`")
    if res.get("expect_matched") is False:
        lines.append("- **Expected Text Check:** FAILED ❌ (text not found on page)")
    if res.get("snippet"):
        lines.append(f"\n**Visible Content Snippet:**\n{res['snippet'][:350]}")
    return "\n".join(lines)


def register_browser_verifier_tools(
    registry: ToolRegistry,
    workspace_root: str | Path = "workspace",
) -> None:
    shot_dir = Path(workspace_root) / "browser_screenshots"

    def verify_web_ui(
        url: str,
        click_selector: str = "",
        expect_text: str = "",
        wait_ms: int = 800,
    ) -> str:
        """Opens a live URL in headless browser, optionally clicks a CSS selector, checks JS console errors, and captures a screenshot."""
        res = run_browser_ui_verification(
            url=url,
            click_selector=click_selector,
            expect_text=expect_text,
            wait_ms=wait_ms,
            screenshot_dir=shot_dir,
        )
        return format_browser_report(res)

    registry.register(
        Tool(
            name="verify_web_ui",
            description=(
                "Live Browser UI Verifier (Playwright + DOM fallback): opens localhost or web URLs, "
                "optionally clicks a CSS selector, captures JS runtime/console errors, checks expected text, "
                "and saves a visual screenshot."
            ),
            params_schema={
                "type": "object",
                "properties": {
                    "url": {
                        "type": "string",
                        "description": "Target http:// or https:// URL (e.g. 'http://127.0.0.1:8000').",
                    },
                    "click_selector": {
                        "type": "string",
                        "description": "Optional CSS selector to click after page load (e.g. '#submitBtn').",
                        "default": "",
                    },
                    "expect_text": {
                        "type": "string",
                        "description": "Optional text expected to appear in the rendered page body.",
                        "default": "",
                    },
                    "wait_ms": {
                        "type": "integer",
                        "description": "Milliseconds to wait for client-side JS rendering (0..5000).",
                        "default": 800,
                    },
                },
                "required": ["url"],
            },
            handler=verify_web_ui,
            risk="auto",
        )
    )
