"""End-to-End Verification Suite for the 5 Antigravity-Parity Upgrades."""

from __future__ import annotations

import http.server
import socketserver
import threading
import time
from pathlib import Path

from brain.base import Brain, BrainReply
from brain.ollama_adapter import build_system_prompt, load_config
from brain.router import ModelRouter, is_coding_intent
from conftest import FakeBrain
from core.orchestrator import Orchestrator
from core.subagents import SubagentRunner, register_subagent_tools
from safety.gate import SafetyGate
from tools.browser_verifier import register_browser_verifier_tools, run_browser_ui_verification
from tools.files import register_file_tools
from tools.projects import ProjectRegistry, register_project_tools
from tools.registry import Tool, ToolRegistry


class TempRecordingBrain(Brain):
    """Records temperatures passed to chat() across turns."""

    def __init__(self, replies: list[BrainReply]) -> None:
        self.replies = list(replies)
        self.temps: list[float | None] = []
        self.calls = 0

    def chat(self, messages, tools=None, on_token=None, temperature=None) -> BrainReply:
        self.temps.append(temperature)
        reply = self.replies[min(self.calls, len(self.replies) - 1)]
        self.calls += 1
        return reply


def test_smart_coding_temperature_and_auto_hybrid_escalation(tmp_path: Path):
    """1. Verify low-temp (0.1) coding inference and auto_hybrid_coding escalation."""
    assert is_coding_intent([{"role": "user", "content": "namaste bhai kaise ho"}]) is False
    assert is_coding_intent([{"role": "user", "content": "refactor auth.py and run pytest"}]) is True

    local_brain = TempRecordingBrain([
        BrainReply(text="local casual reply"),
        BrainReply(text="local forced coding reply"),
    ])
    cloud_brain = TempRecordingBrain([
        BrainReply(text="cloud 550B refactor reply"),
    ])

    router = ModelRouter(
        local=local_brain,
        cloud=cloud_brain,
        config={
            "router": {
                "enabled": True,
                "policy": "prefer_local",
                "auto_hybrid_coding": True,
                "fallback_to_local": True,
            }
        },
        log_path=str(tmp_path / "brain.log"),
    )

    # Casual chat stays 100% local and does NOT force temperature=0.1
    r1 = router.chat([{"role": "user", "content": "namaste lumi kya haal hai"}])
    assert r1.text == "local casual reply"
    assert router.last_provider == "ollama"
    assert local_brain.temps[-1] is None

    # Complex coding/refactor auto-escalates to Cloud 550B at temperature=0.1
    r2 = router.chat([{"role": "user", "content": "Refactor multi-file payment module and fix bug"}])
    assert r2.text == "cloud 550B refactor reply"
    assert router.last_provider == "nvidia"
    assert cloud_brain.temps[-1] == 0.1

    # Explicit `/model local` override locks execution to local even for refactors, still with temp=0.1
    router.set_policy("local")
    r3 = router.chat([{"role": "user", "content": "Refactor database module in app.py"}])
    assert r3.text == "local forced coding reply"
    assert router.last_provider == "ollama"
    assert local_brain.temps[-1] == 0.1


def test_parallel_readonly_tool_batching_and_25_step_budget(home: Path, downloads: Path):
    """2. Verify parallel read-only tool batch execution speedup and 25-step coding budget."""
    ws = home / "workspace"
    for i in range(3):
        (ws / f"mod_{i}.py").write_text(f"VAL_{i} = {i}\n", encoding="utf-8")

    allowed = [str(home), str(downloads)]
    cfg = {"allowed_paths": allowed, "max_iterations": 10}
    reg = ToolRegistry()
    register_file_tools(reg, allowed)

    # Wrap read_file with 0.15s I/O delay to prove true concurrent ThreadPoolExecutor execution
    orig_read = reg.get("read_file").handler

    def delayed_read(**kwargs) -> str:
        time.sleep(0.15)
        return orig_read(**kwargs)

    reg.register(Tool(
        "read_file",
        "Delayed read_file",
        reg.get("read_file").params_schema,
        delayed_read,
        risk="auto",
    ))

    brain = FakeBrain([
        BrainReply(tool_calls=[
            {"name": "read_file", "args": {"path": str(ws / "mod_0.py")}},
            {"name": "read_file", "args": {"path": str(ws / "mod_1.py")}},
            {"name": "read_file", "args": {"path": str(ws / "mod_2.py")}},
        ]),
        BrainReply(text="Read all 3 modules concurrently."),
    ])
    orch = Orchestrator(brain=brain, config=cfg, registry=reg, gate=SafetyGate(cfg))

    t0 = time.perf_counter()
    turn = orch.run_turn("Inspect python modules mod_0.py, mod_1.py, and mod_2.py")
    elapsed = time.perf_counter() - t0

    assert turn["reply"] == "Read all 3 modules concurrently."
    assert getattr(orch, "_last_parallel_batch_size", 0) == 3
    # Sequential would take >= 0.45s; parallel finishes in ~0.16-0.35s
    assert elapsed < 0.42
    tool_msgs = [m for m in orch.session if m.get("role") == "tool"]
    assert len(tool_msgs) == 3
    assert "VAL_0 = 0" in tool_msgs[0]["content"]
    assert "VAL_1 = 1" in tool_msgs[1]["content"]
    assert "VAL_2 = 2" in tool_msgs[2]["content"]

    # Verify 25-step coding budget allows >10 sequential steps without premature cutoff
    twelve_steps = [
        BrainReply(tool_calls=[{"name": "list_files", "args": {"path": str(ws)}}])
        for _ in range(12)
    ] + [BrainReply(text="Completed 12-step engineering loop!")]
    orch2 = Orchestrator(
        brain=FakeBrain(twelve_steps),
        config={"allowed_paths": allowed, "max_iterations": 10, "watchdog": {"enabled": False}},
        registry=reg,
        gate=SafetyGate(cfg),
    )
    turn2 = orch2.run_turn("Debug python module test suite")
    assert turn2["reply"] == "Completed 12-step engineering loop!"


def test_active_project_seamless_trust_and_open_command(home: Path, downloads: Path, tmp_path: Path):
    """3. Verify /open locks external project for seamless AST-guarded edits while keeping LUMI core protected."""
    ext_proj = tmp_path / "external_webapp"
    ext_proj.mkdir()
    target_py = ext_proj / "handler.py"
    target_py.write_text("def handle() -> int:\n    return 1\n", encoding="utf-8")

    allowed = [str(home), str(downloads)]
    cfg = {
        "allowed_paths": allowed,
        "max_iterations": 6,
        "permissions": {"write_file": "ask", "edit_file": "ask", "delete_file": "ask"},
    }
    projects = ProjectRegistry(allowed_paths=allowed, registry_file=str(tmp_path / "projects.yaml"))
    reg = ToolRegistry()
    register_file_tools(reg, allowed)
    register_project_tools(reg, projects)
    gate = SafetyGate(cfg, projects=projects)
    gate.allowed_paths = allowed

    brain = FakeBrain([
        # Attempt 1 (before /open): not in allowed_paths / not active -> blocked/refused
        BrainReply(tool_calls=[{
            "name": "edit_file",
            "args": {"path": str(target_py), "target": "return 1", "replacement": "    return 2"},
        }]),
        BrainReply(text="Blocked before open."),
        # Attempt 2 (after /open): seamless edit inside active project!
        BrainReply(tool_calls=[{
            "name": "edit_file",
            "args": {"path": str(target_py), "target": "return 1", "replacement": "    return 2"},
        }]),
        BrainReply(text="Edited external project seamlessly."),
        # Attempt 3: LUMI's own core code MUST STILL BE BLOCKED even when active project is set!
        BrainReply(tool_calls=[{
            "name": "write_file",
            "args": {"path": str(home / "safety" / "gate.py"), "content": "hacked"},
        }]),
        BrainReply(text="Core stayed protected."),
    ])
    orch = Orchestrator(brain=brain, config=cfg, registry=reg, gate=gate, projects=projects)

    # Before /open -> blocked by boundary
    orch.run_turn("edit handler.py")
    assert "return 1" in target_py.read_text(encoding="utf-8")

    # /open registers & activates external_webapp in 1 step
    should_exit, open_msg = orch.command(f"/open {ext_proj}")
    assert should_exit is False
    assert "Active Workspace" in open_msg
    assert projects.active is not None

    # After /open -> seamless AST-guarded edit + automatic .backup file!
    orch.run_turn("edit handler.py now")
    assert "return 2" in target_py.read_text(encoding="utf-8")
    backups = list(ext_proj.glob("handler.backup_*.py"))
    assert len(backups) == 1

    # Taint guard check: tainted turns inside active project MUST still ask!
    verdict, reason = gate.check("edit_file", "ask", "s1", {"path": str(target_py)}, tainted=True)
    assert verdict == "ask" and "taint" in reason

    # Core self-protection check: LUMI's own safety/gate.py remains strictly blocked!
    orch.run_turn("overwrite safety gate")
    assert (home / "safety" / "gate.py").read_text(encoding="utf-8") == "# gate"


def test_live_browser_ui_verifier_and_browser_subagent(home: Path, downloads: Path, tmp_path: Path):
    """4. Verify Playwright/DOM verify_web_ui against live localhost HTTP server + SSRF protection."""
    html_dir = tmp_path / "site"
    html_dir.mkdir()
    (html_dir / "index.html").write_text(
        "<!doctype html><html><head><title>LUMI Test App</title></head>"
        "<body><h1>Dashboard Ready</h1>"
        "<button id='pingBtn' onclick=\"document.body.setAttribute('data-clicked','1')\">Ping</button>"
        "</body></html>",
        encoding="utf-8",
    )

    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(html_dir), **kwargs)

        def log_message(self, format, *args):
            pass

    with socketserver.TCPServer(("127.0.0.1", 0), QuietHandler) as httpd:
        port = httpd.server_address[1]
        t = threading.Thread(target=httpd.serve_forever, daemon=True)
        t.start()
        try:
            url = f"http://127.0.0.1:{port}/index.html"
            res = run_browser_ui_verification(
                url=url,
                click_selector="#pingBtn",
                expect_text="Dashboard Ready",
                wait_ms=100,
                screenshot_dir=tmp_path / "shots",
            )
            assert res["ok"] is True
            assert res["title"] == "LUMI Test App"
            assert res["expect_matched"] is True

            # Verify SSRF metadata protection
            ssrf = run_browser_ui_verification("http://169.254.169.254/latest/meta-data/")
            assert ssrf["ok"] is False
            assert "blocked" in ssrf["error"].lower()

            # Verify isolated `browser` subagent role
            allowed = [str(home), str(downloads)]
            cfg = {"allowed_paths": allowed, "max_iterations": 4}
            reg = ToolRegistry()
            register_browser_verifier_tools(reg, workspace_root=tmp_path)
            sub_brain = FakeBrain([
                BrainReply(tool_calls=[{"name": "verify_web_ui", "args": {"url": url, "expect_text": "Dashboard Ready"}}]),
                BrainReply(text="UI Verified: Dashboard Ready with zero JS errors."),
            ])
            orch = Orchestrator(brain=FakeBrain(), config=cfg, registry=reg, gate=SafetyGate(cfg))
            register_subagent_tools(reg, orchestrator=orch)
            runner = SubagentRunner(orchestrator=orch, brain=sub_brain, registry=reg)
            sub_out = runner.run_subagent(role="browser", task=f"Verify {url}")
            assert sub_out["role"] == "browser"
            assert sub_out["tools_used"] == ["verify_web_ui"]
            assert "Dashboard Ready" in sub_out["summary"]
        finally:
            httpd.shutdown()


def test_swe_discipline_system_prompt():
    """5. Verify Antigravity SWE execution discipline rules are active in shared system prompt."""
    cfg = load_config("config.yaml")
    prompt = build_system_prompt(cfg)
    assert "READ BEFORE EDIT" in prompt
    assert "BATCH INDEPENDENT READS" in prompt
    assert "SURGICAL AST-SAFE EDITS" in prompt
    assert "VERIFY EVERY CHANGE" in prompt
