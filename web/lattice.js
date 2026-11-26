/* ============================================================================
   LUMI // SOVEREIGN LATTICE-AIP COMMAND OS — RUNTIME ENGINE (v5.0)
   Three.js Volumetric Gyro-Core · Specular Physics · SSE Execution Timeline
   ============================================================================ */

(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const STATE = {
    presetIdx: 0,
    presets: ["lattice", "aether", "stealth"],
    presetColors: {
      lattice: { primary: 0x00e5ff, secondary: 0x6366f1, hex: "#00e5ff" },
      aether:  { primary: 0x818cf8, secondary: 0xc084fc, hex: "#818cf8" },
      stealth: { primary: 0x10b981, secondary: 0x38bdf8, hex: "#10b981" },
    },
    ttsEnabled: false,
    busy: false,
    coreEnergy: 0.0,
    coreMode: "IDLE",
    traces: [],
    latestCode: "# Latest generated or edited code block will stream here automatically.",
    swarmFiles: {},
    activeDeck: "deckCommand",
    inspectorTab: "trace",
  };

  /* --------------------------------------------------------------------------
     1. CURSOR-TRACKED SPECULAR TITANIUM BORDER PHYSICS
     -------------------------------------------------------------------------- */
  let mouseX = window.innerWidth * 0.5;
  let mouseY = window.innerHeight * 0.35;
  let rafPending = false;

  function updateSpecularCoords() {
    rafPending = false;
    document.documentElement.style.setProperty("--mx", `${mouseX}px`);
    document.documentElement.style.setProperty("--my", `${mouseY}px`);
    document.querySelectorAll(".spec-panel").forEach((el) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--px", `${r.left}px`);
      el.style.setProperty("--py", `${r.top}px`);
    });
  }

  window.addEventListener("pointermove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(updateSpecularCoords);
    }
  }, { passive: true });
  window.addEventListener("resize", updateSpecularCoords);
  setTimeout(updateSpecularCoords, 60);

  /* --------------------------------------------------------------------------
     2. WORKSPACE DECK SWITCHER & LIGHTING PRESET CYCLER
     -------------------------------------------------------------------------- */
  function switchDeck(deckId) {
    STATE.activeDeck = deckId;
    document.querySelectorAll(".ws-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.deck === deckId);
    });
    document.querySelectorAll(".deck-view").forEach((sec) => {
      sec.classList.toggle("active", sec.id === deckId);
    });
    setTimeout(updateSpecularCoords, 30);
    if (deckId === "deckTopology") {
      resizeTopologyCanvas();
      loadRlvrTelemetry();
    }
  }

  document.querySelectorAll(".ws-tab").forEach((btn) => {
    btn.addEventListener("click", () => switchDeck(btn.dataset.deck));
  });

  $("presetCycleBtn")?.addEventListener("click", () => {
    STATE.presetIdx = (STATE.presetIdx + 1) % STATE.presets.length;
    const preset = STATE.presets[STATE.presetIdx];
    document.documentElement.setAttribute("data-preset", preset);
    const lbl = $("presetLabel");
    if (lbl) lbl.textContent = preset.toUpperCase();
    applyThreePresetColors(preset);
  });

  $("ttsToggleBtn")?.addEventListener("click", () => {
    STATE.ttsEnabled = !STATE.ttsEnabled;
    $("ttsToggleBtn")?.classList.toggle("active", STATE.ttsEnabled);
    const lbl = $("ttsStatusLabel");
    if (lbl) lbl.textContent = STATE.ttsEnabled ? "VOICE ON" : "VOICE OFF";
  });

  /* --------------------------------------------------------------------------
     3. THREE.JS 3D VOLUMETRIC NEURAL GYRO-CORE (#threeCoreCanvas)
     -------------------------------------------------------------------------- */
  let threeRefs = null;

  function initThreeCore() {
    const canvas = $("threeCoreCanvas");
    if (!canvas) return;

    if (!window.THREE) {
      initFallback2DCore(canvas);
      return;
    }

    const THREE = window.THREE;
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0, 4.4);

    const root = new THREE.Group();
    scene.add(root);

    const colors = STATE.presetColors.lattice;

    // 1. Deforming Geodesic Wireframe Sphere
    const coreGeo = new THREE.IcosahedronGeometry(0.95, 3);
    const basePositions = Float32Array.from(coreGeo.attributes.position.array);
    const coreMat = new THREE.MeshBasicMaterial({
      color: colors.primary,
      wireframe: true,
      transparent: true,
      opacity: 0.52,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    root.add(coreMesh);

    // 2. Inner Solid Energy Nucleus
    const innerGeo = new THREE.IcosahedronGeometry(0.52, 2);
    const innerMat = new THREE.MeshBasicMaterial({
      color: colors.secondary,
      transparent: true,
      opacity: 0.24,
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    root.add(innerMesh);

    // 3. Precision Counter-Rotating Gyroscopic Gimbal Rings
    const ringMat1 = new THREE.MeshBasicMaterial({ color: colors.primary, transparent: true, opacity: 0.42 });
    const ringMat2 = new THREE.MeshBasicMaterial({ color: colors.secondary, transparent: true, opacity: 0.32 });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.009, 12, 96), ringMat1);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.007, 12, 96), ringMat2);
    ring1.rotation.x = 1.12;
    ring2.rotation.y = 0.88;
    ring2.rotation.x = -0.52;
    root.add(ring1, ring2);

    // 4. 320 Synaptic Orbital Particles
    const pCount = 320;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const r = 1.25 + Math.random() * 0.95;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pPos[i * 3 + 2] = r * Math.cos(phi);
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: colors.primary,
      size: 0.028,
      transparent: true,
      opacity: 0.72,
    });
    const particles = new THREE.Points(pGeo, pMat);
    root.add(particles);

    threeRefs = { renderer, scene, camera, root, coreGeo, basePositions, coreMat, innerMat, ringMat1, ringMat2, pMat, ring1, ring2, particles };

    function resizeCore() {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = Math.max(10, parent.clientWidth);
      const h = Math.max(10, parent.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", resizeCore);
    setTimeout(resizeCore, 30);

    let frames = 0;
    let lastFps = performance.now();

    function animate(now) {
      frames++;
      if (now - lastFps > 750) {
        const fps = Math.min(60, Math.round((frames * 1000) / (now - lastFps)));
        const fpsEl = $("coreFpsReadout");
        if (fpsEl) fpsEl.textContent = `${fps} FPS`;
        frames = 0;
        lastFps = now;
      }

      const t = now * 0.001;
      const boost = STATE.busy ? 2.4 : 1.0;
      STATE.coreEnergy = Math.max(STATE.busy ? 0.45 : 0.06, STATE.coreEnergy * 0.94);

      // Vertex harmonic displacement driven by live coreEnergy (SSE tokens / TTS audio)
      const posAttr = coreGeo.attributes.position;
      const arr = posAttr.array;
      const amp = 0.04 + STATE.coreEnergy * 0.22;
      for (let i = 0; i < arr.length; i += 3) {
        const bx = basePositions[i];
        const by = basePositions[i + 1];
        const bz = basePositions[i + 2];
        const wave = Math.sin(bx * 3.4 + t * 2.8 * boost) * Math.cos(by * 3.1 - t * 2.2) * Math.sin(bz * 2.9 + t * 1.9);
        const scale = 1.0 + wave * amp;
        arr[i] = bx * scale;
        arr[i + 1] = by * scale;
        arr[i + 2] = bz * scale;
      }
      posAttr.needsUpdate = true;

      // Smooth cursor parallax + gyroscopic rotation
      const nx = (mouseX / Math.max(1, window.innerWidth) - 0.5) * 0.55;
      const ny = (mouseY / Math.max(1, window.innerHeight) - 0.5) * 0.45;
      root.rotation.y += 0.0045 * boost;
      root.rotation.x += (ny - root.rotation.x) * 0.05;
      ring1.rotation.z = t * 0.42 * boost;
      ring2.rotation.z = -t * 0.34 * boost;
      ring2.rotation.x = -0.52 + Math.sin(t * 0.7) * 0.18 + nx * 0.3;
      particles.rotation.y = -t * 0.18 * boost;

      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  }

  function applyThreePresetColors(preset) {
    if (!threeRefs) return;
    const c = STATE.presetColors[preset] || STATE.presetColors.lattice;
    threeRefs.coreMat.color.setHex(c.primary);
    threeRefs.ringMat1.color.setHex(c.primary);
    threeRefs.pMat.color.setHex(c.primary);
    threeRefs.innerMat.color.setHex(c.secondary);
    threeRefs.ringMat2.color.setHex(c.secondary);
  }

  function initFallback2DCore(canvas) {
    const ctx = canvas.getContext("2d");
    function loop(now) {
      const p = canvas.parentElement;
      if (p && (canvas.width !== p.clientWidth || canvas.height !== p.clientHeight)) {
        canvas.width = p.clientWidth;
        canvas.height = p.clientHeight;
      }
      const w = canvas.width, h = canvas.height, t = now * 0.001;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(0, 229, 255, 0.45)";
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(w / 2, h / 2, 54 + i * 18, 24 + i * 12, t * (0.4 + i * 0.2), 0, Math.PI * 2);
        ctx.stroke();
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* --------------------------------------------------------------------------
     4. INTERACTIVE AST & KNOWLEDGE TOPOLOGY CANVAS (Deck 3)
     -------------------------------------------------------------------------- */
  const TOPO_NODES = [
    { id: "Orchestrator", x: 0.5, y: 0.5, r: 9, core: true },
    { id: "HybridRouter(550B)", x: 0.28, y: 0.26, r: 6 },
    { id: "SubagentRunner", x: 0.73, y: 0.25, r: 6 },
    { id: "SafetyGate(AST)", x: 0.24, y: 0.72, r: 6 },
    { id: "SwarmCoordinator", x: 0.76, y: 0.73, r: 6 },
    { id: "PlaywrightVerifier", x: 0.84, y: 0.48, r: 5 },
    { id: "RLVR_Gym(+1.0)", x: 0.5, y: 0.84, r: 5 },
    { id: "RepoASTGraph", x: 0.16, y: 0.48, r: 5 },
    { id: "NeuralVault(RRF)", x: 0.5, y: 0.16, r: 5 },
  ];
  const TOPO_EDGES = [
    [0,1],[0,2],[0,3],[0,4],[0,5],[0,6],[0,7],[0,8],[1,2],[2,5],[3,4],[4,6],[7,8]
  ];

  function resizeTopologyCanvas() {
    const c = $("topologyCanvas");
    if (!c || !c.parentElement) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.max(10, c.parentElement.clientWidth * dpr);
    c.height = Math.max(10, c.parentElement.clientHeight * dpr);
  }
  window.addEventListener("resize", resizeTopologyCanvas);

  function renderTopologyLoop(now) {
    if (STATE.activeDeck === "deckTopology") {
      const c = $("topologyCanvas");
      if (c) {
        if (c.width < 50) resizeTopologyCanvas();
        const ctx = c.getContext("2d");
        const w = c.width, h = c.height, t = now * 0.001;
        const accent = STATE.presetColors[STATE.presets[STATE.presetIdx]].hex;
        ctx.clearRect(0, 0, w, h);

        const pts = TOPO_NODES.map((n, idx) => ({
          ...n,
          px: (n.x + (n.core ? 0 : Math.sin(t * 0.9 + idx) * 0.025)) * w,
          py: (n.y + (n.core ? 0 : Math.cos(t * 1.1 + idx * 1.3) * 0.025)) * h,
        }));

        ctx.lineWidth = 1.2;
        TOPO_EDGES.forEach(([a, b], idx) => {
          const pa = pts[a], pb = pts[b];
          ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
          ctx.beginPath(); ctx.moveTo(pa.px, pa.py); ctx.lineTo(pb.px, pb.py); ctx.stroke();
          // Animated signal packet
          const prog = (t * 0.45 + idx * 0.17) % 1;
          const sx = pa.px + (pb.px - pa.px) * prog;
          const sy = pa.py + (pb.py - pa.py) * prog;
          ctx.fillStyle = accent;
          ctx.beginPath(); ctx.arc(sx, sy, 2.6, 0, Math.PI * 2); ctx.fill();
        });

        pts.forEach((p) => {
          ctx.fillStyle = p.core ? accent : "#0f172a";
          ctx.strokeStyle = accent;
          ctx.lineWidth = p.core ? 2.5 : 1.5;
          ctx.beginPath(); ctx.arc(p.px, p.py, p.r * 1.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#e2e8f0";
          ctx.font = "600 12px 'JetBrains Mono', monospace";
          ctx.fillText(p.id, p.px + p.r * 2.1, p.py + 4);
        });
      }
    }
    requestAnimationFrame(renderTopologyLoop);
  }
  requestAnimationFrame(renderTopologyLoop);

  /* --------------------------------------------------------------------------
     5. MARKDOWN RENDERING & INSPECTOR UPDATES
     -------------------------------------------------------------------------- */
  function renderMarkdown(md) {
    const raw = String(md || "");
    // Capture latest fenced code block for Inspector Code tab
    const codeMatch = raw.match(/```(?:\w+)?\n([\s\S]*?)```/);
    if (codeMatch && codeMatch[1]) {
      STATE.latestCode = codeMatch[1].trim();
      if (STATE.inspectorTab === "code") refreshInspector();
    }
    if (window.marked && window.DOMPurify) {
      const html = window.DOMPurify.sanitize(window.marked.parse(raw));
      return html;
    }
    return raw.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br/>");
  }

  function highlightInside(el) {
    if (window.hljs && el) {
      el.querySelectorAll("pre code").forEach((block) => window.hljs.highlightElement(block));
    }
  }

  function refreshInspector() {
    const body = $("inspectorBody");
    if (!body) return;
    if (STATE.inspectorTab === "trace") {
      if (!STATE.traces.length) {
        body.innerHTML = `<div style="color:var(--text-muted);line-height:1.65;">[IDLE] No tool invocations in this session yet.<br/>• Parallel Read-Only Batcher: ARMED<br/>• AST Pre-Save Rollback: ARMED<br/>• Playwright UI Verifier: ARMED</div>`;
        return;
      }
      body.innerHTML = STATE.traces.slice(-14).reverse().map((tr) => `
        <div style="padding:8px 10px;border:1px solid var(--border-hairline);border-left:2px solid var(--accent);border-radius:6px;margin-bottom:7px;background:rgba(4,7,14,0.6);">
          <div style="display:flex;justify-content:space-between;color:var(--text-primary);font-weight:600;">
            <span>${escapeHtml(tr.tool)}</span>
            <span style="color:var(--signal-emerald);">${escapeHtml(tr.decision || "auto")}</span>
          </div>
          <div style="color:var(--text-muted);font-size:10.5px;margin-top:3px;word-break:break-all;">${escapeHtml(tr.summary || "")}</div>
        </div>
      `).join("");
    } else if (STATE.inspectorTab === "code") {
      body.innerHTML = `<pre style="white-space:pre-wrap;color:#e2e8f0;">${escapeHtml(STATE.latestCode)}</pre>`;
    } else if (STATE.inspectorTab === "facts") {
      body.textContent = "Loading semantic memory facts...";
      fetch("/api/facts")
        .then((r) => r.json())
        .then((d) => {
          const facts = d.facts || [];
          if (!facts.length) {
            body.innerHTML = `<div style="color:var(--text-muted);">Memory Vault empty. Use <code>/remember key: value</code> to persist operator facts.</div>`;
            return;
          }
          body.innerHTML = facts.map((f) => `
            <div style="padding:7px 9px;border-bottom:1px solid var(--border-hairline);">
              <span style="color:var(--accent);">[${escapeHtml(f.category || "general")}]</span>
              <strong>${escapeHtml(f.key)}:</strong> ${escapeHtml(f.value)}
            </div>
          `).join("");
        })
        .catch(() => { body.textContent = "Unable to load facts."; });
    }
  }

  document.querySelectorAll(".insp-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      STATE.inspectorTab = btn.dataset.itab;
      document.querySelectorAll(".insp-tab").forEach((b) => b.classList.toggle("active", b === btn));
      refreshInspector();
    });
  });

  function escapeHtml(s) {
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /* --------------------------------------------------------------------------
     6. LIVE STREAMING SSE EXECUTION ENGINE (/api/chat stream:true)
     -------------------------------------------------------------------------- */
  function setCoreStatus(mode) {
    STATE.coreMode = mode;
    const badge = $("coreStateBadge");
    if (!badge) return;
    badge.textContent = mode;
    badge.className = mode.includes("IDLE") ? "micro-badge cyan" : "micro-badge amber";
  }

  async function sendDirective(rawText) {
    const msg = (rawText || "").trim();
    if (!msg || STATE.busy) return;

    const streamEl = $("chatStream");
    const inputEl = $("chatInput");
    if (inputEl && inputEl.value.trim() === msg) inputEl.value = "";

    // Append User Row
    const uRow = document.createElement("div");
    uRow.className = "msg-row user";
    uRow.innerHTML = `
      <div class="msg-meta"><span>OPERATOR</span><span>${new Date().toLocaleTimeString()}</span></div>
      <div class="user-bubble">${escapeHtml(msg)}</div>
    `;
    streamEl.appendChild(uRow);

    // Append Assistant Execution Container
    const aRow = document.createElement("div");
    aRow.className = "msg-row assistant";
    aRow.innerHTML = `
      <div class="msg-meta">
        <span style="color:var(--accent);">LUMI // EXECUTOR</span>
        <span class="turn-telemetry">INITIALIZING STREAM...</span>
      </div>
      <div class="trace-stack"></div>
      <div class="assistant-card"><span style="color:var(--text-muted);font-family:var(--font-mono);">Synthesizing execution plan...</span></div>
    `;
    streamEl.appendChild(aRow);
    streamEl.scrollTop = streamEl.scrollHeight;

    const traceStack = aRow.querySelector(".trace-stack");
    const cardEl = aRow.querySelector(".assistant-card");
    const metaTelemetry = aRow.querySelector(".turn-telemetry");

    STATE.busy = true;
    STATE.coreEnergy = 1.0;
    setCoreStatus("REASONING · ACTIVE");

    let accumulated = "";
    try {
      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, stream: true }),
      });

      if (!resp.ok || !resp.body) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.detail || `HTTP ${resp.status}`);
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() || "";

        for (const chunk of parts) {
          const line = chunk.trim();
          if (!line.startsWith("data:")) continue;
          let ev;
          try {
            ev = JSON.parse(line.slice(5).trim());
          } catch (_) {
            continue;
          }

          if (ev.type === "architect_context") {
            const step = document.createElement("div");
            step.className = "trace-step done";
            step.innerHTML = `<span>AST ARCHITECT CONTEXT INJECTED</span><span style="color:var(--signal-emerald);">&lt;2ms</span>`;
            traceStack.appendChild(step);
          } else if (ev.type === "wakeup") {
            const step = document.createElement("div");
            step.className = "trace-step done";
            step.innerHTML = `<span>BACKGROUND MISSION WAKEUP RECEIVED (${(ev.notifications || []).length})</span><span>SYNCED</span>`;
            traceStack.appendChild(step);
          } else if (ev.type === "tool") {
            STATE.coreEnergy = 1.25;
            setCoreStatus(`TOOL · ${String(ev.tool || "").toUpperCase()}`);
            const step = document.createElement("div");
            step.className = "trace-step running";
            step.dataset.toolName = ev.tool || "";
            const argPreview = JSON.stringify(ev.args || {}).slice(0, 72);
            step.innerHTML = `<span>EXEC :: ${escapeHtml(ev.tool)}(${escapeHtml(argPreview)})</span><span>RUNNING...</span>`;
            traceStack.appendChild(step);
          } else if (ev.type === "tool_done") {
            const runningStep = traceStack.querySelector(".trace-step.running");
            if (runningStep) {
              runningStep.className = "trace-step done";
              runningStep.innerHTML = `<span>VERIFIED :: ${escapeHtml(ev.tool)}</span><span style="color:var(--signal-emerald);">${escapeHtml(ev.decision || "ok")}</span>`;
            }
            STATE.traces.push({
              tool: ev.tool,
              decision: ev.decision,
              summary: ev.result_summary || "",
            });
            refreshInspector();
          } else if (ev.type === "approval_required") {
            const appr = document.createElement("div");
            appr.className = "trace-step running";
            appr.innerHTML = `
              <span>APPROVAL REQUIRED :: ${escapeHtml(ev.tool)}</span>
              <span style="display:flex;gap:6px;">
                <button class="directive-pill approve-yes" style="color:var(--signal-emerald);">APPROVE</button>
                <button class="directive-pill approve-no" style="color:var(--signal-crimson);">DENY</button>
              </span>
            `;
            appr.querySelector(".approve-yes").onclick = () => resolveApproval(ev.id, true, appr);
            appr.querySelector(".approve-no").onclick = () => resolveApproval(ev.id, false, appr);
            traceStack.appendChild(appr);
          } else if (ev.type === "token") {
            STATE.coreEnergy = 0.85;
            accumulated += ev.text || "";
            cardEl.innerHTML = renderMarkdown(accumulated);
          } else if (ev.type === "final") {
            accumulated = ev.text || accumulated;
            cardEl.innerHTML = renderMarkdown(accumulated);
            highlightInside(cardEl);
          } else if (ev.type === "done") {
            if (!accumulated && ev.reply) {
              accumulated = ev.reply;
              cardEl.innerHTML = renderMarkdown(accumulated);
              highlightInside(cardEl);
            }
            const prov = (ev.provider || "local").toUpperCase();
            const mod = ev.model || "";
            const ms = ev.elapsed_ms ? `${ev.elapsed_ms}ms` : "instant";
            if (metaTelemetry) metaTelemetry.textContent = `${prov} · ${mod} · ${ms}`;
            if (STATE.ttsEnabled && accumulated) speakReplyAudio(accumulated);
          } else if (ev.type === "error") {
            cardEl.innerHTML = `<span style="color:var(--signal-crimson);">${escapeHtml(ev.detail || "Execution error")}</span>`;
          }
          streamEl.scrollTop = streamEl.scrollHeight;
        }
      }
    } catch (err) {
      cardEl.innerHTML = `<span style="color:var(--signal-crimson);">Engine communication error: ${escapeHtml(err.message)}</span>`;
    } finally {
      STATE.busy = false;
      setCoreStatus("IDLE · 60 FPS");
      pollStatus();
    }
  }

  async function resolveApproval(id, approved, rowEl) {
    try {
      await fetch("/api/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, approved }),
      });
      rowEl.className = "trace-step done";
      rowEl.innerHTML = `<span>SAFETY GATE DECISION</span><span>${approved ? "APPROVED" : "DENIED"}</span>`;
    } catch (_) {}
  }

  /* --------------------------------------------------------------------------
     7. NEURAL VOICE AUDIO-REACTIVE FFT + WHISPER MIC RECORDING
     -------------------------------------------------------------------------- */
  let audioCtx = null;

  async function speakReplyAudio(text) {
    try {
      const clean = text.replace(/```[\s\S]*?```/g, "").slice(0, 600).trim();
      if (!clean) return;
      const r = await fetch("/api/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean }),
      });
      if (!r.ok) return;
      const buf = await r.arrayBuffer();
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const decoded = await audioCtx.decodeAudioData(buf);
      const src = audioCtx.createBufferSource();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      src.buffer = decoded;
      src.connect(analyser);
      analyser.connect(audioCtx.destination);
      src.start(0);
      setCoreStatus("SPEAKING · KOKORO");
      const freq = new Uint8Array(analyser.frequencyBinCount);
      const pump = () => {
        if (STATE.coreMode !== "SPEAKING · KOKORO") return;
        analyser.getByteFrequencyData(freq);
        let sum = 0;
        for (let i = 0; i < freq.length; i++) sum += freq[i];
        STATE.coreEnergy = Math.min(1.6, (sum / (freq.length * 255)) * 3.2);
        requestAnimationFrame(pump);
      };
      src.onended = () => setCoreStatus("IDLE · 60 FPS");
      pump();
    } catch (_) {}
  }

  let mediaRecorder = null;
  let audioChunks = [];

  $("micRecordBtn")?.addEventListener("click", async () => {
    const btn = $("micRecordBtn");
    if (mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.stop();
      btn.classList.remove("recording");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunks = [];
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunks.push(e.data); };
      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunks, { type: "audio/webm" });
        const fd = new FormData();
        fd.append("file", blob, "voice.webm");
        setCoreStatus("TRANSCRIBING · CUDA");
        try {
          const r = await fetch("/api/transcribe", { method: "POST", body: fd });
          const d = await r.json();
          if (d.text) sendDirective(d.text);
        } catch (_) {}
        setCoreStatus("IDLE · 60 FPS");
      };
      mediaRecorder.start();
      btn.classList.add("recording");
    } catch (_) {}
  });

  /* --------------------------------------------------------------------------
     8. AGENTIC IDE & 4-AGENT SWARM WORKBENCH (Deck 2)
     -------------------------------------------------------------------------- */
  function populateSwarmIde(data) {
    if (!data || !data.project_name) return;
    STATE.swarmFiles = data.file_contents || {};
    const files = data.files || [];
    const cnt = $("ideFileCount");
    if (cnt) cnt.textContent = `${files.length} FILES`;

    ["dagArch", "dagCode", "dagTest", "dagHeal"].forEach((id) => {
      const el = $(id);
      if (el) {
        el.classList.remove("running");
        el.classList.add("passed");
      }
    });

    const badge = $("ideTestBadge");
    if (badge) {
      badge.textContent = data.tests_passed ? "TESTS PASSED" : "REVIEW NEEDED";
      badge.className = data.tests_passed ? "micro-badge emerald" : "micro-badge amber";
    }

    const term = $("ideTerminalOut");
    if (term) {
      term.textContent = `${data.summary || ""}\n\n=== UNIT TEST EXECUTION LOG ===\n${data.test_output || "OK"}`;
    }

    const tree = $("ideFileTree");
    if (tree) {
      tree.innerHTML = "";
      files.forEach((f, idx) => {
        const row = document.createElement("div");
        row.className = "file-tree-item" + (idx === 0 ? " active" : "");
        row.innerHTML = `<span>${escapeHtml(f)}</span><span style="font-size:10px;opacity:0.6;">PY</span>`;
        row.onclick = () => {
          tree.querySelectorAll(".file-tree-item").forEach((el) => el.classList.remove("active"));
          row.classList.add("active");
          showSwarmFile(data.project_name, f);
        };
        tree.appendChild(row);
      });
      if (files[0]) showSwarmFile(data.project_name, files[0]);
    }
  }

  function showSwarmFile(proj, fileName) {
    const title = $("ideActiveFile");
    const canvas = $("ideCodeCanvas");
    if (title) title.textContent = `workspace/${proj}/${fileName}`;
    if (canvas) canvas.textContent = STATE.swarmFiles[fileName] || `# workspace/${proj}/${fileName}`;
  }

  $("ideBuildBtn")?.addEventListener("click", async () => {
    const goal = ($("ideGoalInput")?.value || "").trim();
    const proj = ($("ideNameInput")?.value || "").trim();
    if (!goal) return;
    ["dagArch", "dagCode", "dagTest", "dagHeal"].forEach((id) => $(id)?.classList.remove("passed", "running"));
    $("dagArch")?.classList.add("running");
    const term = $("ideTerminalOut");
    if (term) term.textContent = `[SWARM] Deploying 4-Agent pipeline for: "${goal}"...\n`;
    try {
      const r = await fetch("/api/swarm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal, project_name: proj || null }),
      });
      const d = await r.json();
      populateSwarmIde(d);
    } catch (e) {
      if (term) term.textContent += `\nError: ${e.message}`;
    }
  });

  $("ideCopyCodeBtn")?.addEventListener("click", () => {
    const txt = $("ideCodeCanvas")?.textContent || "";
    navigator.clipboard?.writeText(txt);
  });

  /* --------------------------------------------------------------------------
     9. RLVR TELEMETRY, VAPT SCANNER & BRAIN POLICY CONTROLS
     -------------------------------------------------------------------------- */
  async function loadRlvrTelemetry() {
    const box = $("rlvrStatsBox");
    if (!box) return;
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "/rlvr", stream: false }),
      });
      const d = await r.json();
      box.textContent = d.reply || "RLVR Gym online.";
    } catch (_) {}
  }

  $("triggerRlvrCheckBtn")?.addEventListener("click", loadRlvrTelemetry);
  $("refreshGraphBtn")?.addEventListener("click", resizeTopologyCanvas);

  $("runSurfaceAuditBtn")?.addEventListener("click", async () => {
    const out = $("vaptReportOut");
    if (out) out.textContent = "[CYBER-SENTINEL] Scanning repository AST attack surface...";
    try {
      const r = await fetch("/api/omega/vapt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "surface" }),
      });
      const d = await r.json();
      if (out) out.textContent = JSON.stringify(d, null, 2);
    } catch (e) {
      if (out) out.textContent = `Audit error: ${e.message}`;
    }
  });

  $("runDeepScanBtn")?.addEventListener("click", async () => {
    const fp = ($("vaptTargetInput")?.value || "").trim() || "main.py";
    const out = $("vaptReportOut");
    if (out) out.textContent = `[CYBER-SENTINEL] Running intraprocedural AST taint scan on ${fp}...`;
    try {
      const r = await fetch("/api/omega/vapt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "scan", file_path: fp }),
      });
      const d = await r.json();
      if (out) out.textContent = JSON.stringify(d, null, 2);
    } catch (e) {
      if (out) out.textContent = `Scan error: ${e.message}`;
    }
  });

  $("optimizeRamBtn")?.addEventListener("click", async () => {
    try {
      await fetch("/api/system/optimize", { method: "POST" });
      pollVitals();
    } catch (_) {}
  });

  document.querySelectorAll(".router-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const mode = btn.dataset.model;
      document.querySelectorAll(".router-btn").forEach((b) => b.classList.toggle("active", b === btn));
      try {
        await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: `/model ${mode}`, stream: false }),
        });
        pollStatus();
      } catch (_) {}
    });
  });

  /* --------------------------------------------------------------------------
     10. CMD+K OMNI-DIRECTIVE PALETTE & SHORTCUTS
     -------------------------------------------------------------------------- */
  const PALETTE_ACTIONS = [
    { label: "Switch Brain -> Hybrid Auto (Local Free + 550B Cloud Escalate)", cmd: "/model hybrid", tag: "ROUTER" },
    { label: "Switch Brain -> 100% Local RTX GPU (Hermes-3)", cmd: "/model local", tag: "ROUTER" },
    { label: "Switch Brain -> NVIDIA NIM 550B Ultra Cloud", cmd: "/model cloud", tag: "ROUTER" },
    { label: "Switch Brain -> Google Gemini 3 Flash", cmd: "/model gemini", tag: "ROUTER" },
    { label: "Inspect RLVR Verifiable-Reward Pass Rate & Mean Reward", cmd: "/rlvr", tag: "EVOLUTION" },
    { label: "Export Unsloth GRPO Fine-Tuning Dataset", cmd: "/rlvr export", tag: "EVOLUTION" },
    { label: "Spawn Isolated Research Subagent on Repository", cmd: "/subagent research Summarize core modules", tag: "SUBAGENT" },
    { label: "Verify Localhost UI via Headless Playwright", cmd: "/ui http://127.0.0.1:8765", tag: "PLAYWRIGHT" },
    { label: "Generate Repository AST Structural Call-Graph", cmd: "/repo map", tag: "AST" },
    { label: "Run Executive Morning Standup Briefing", cmd: "/briefing", tag: "BRIEFING" },
  ];

  function openPalette() {
    $("paletteBackdrop")?.classList.add("open");
    const inp = $("paletteInput");
    if (inp) {
      inp.value = "";
      inp.focus();
      renderPaletteItems("");
    }
  }

  function closePalette() {
    $("paletteBackdrop")?.classList.remove("open");
  }

  function renderPaletteItems(q) {
    const list = $("paletteList");
    if (!list) return;
    const term = (q || "").toLowerCase();
    const filtered = PALETTE_ACTIONS.filter((a) => a.label.toLowerCase().includes(term) || a.cmd.toLowerCase().includes(term));
    list.innerHTML = filtered.map((a) => `
      <div class="palette-item" data-cmd="${escapeHtml(a.cmd)}">
        <span>${escapeHtml(a.label)}</span>
        <span class="micro-badge cyan">${escapeHtml(a.tag)}</span>
      </div>
    `).join("");
    list.querySelectorAll(".palette-item").forEach((el) => {
      el.onclick = () => {
        closePalette();
        switchDeck("deckCommand");
        sendDirective(el.dataset.cmd);
      };
    });
  }

  $("openPaletteBtn")?.addEventListener("click", openPalette);
  $("paletteBackdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "paletteBackdrop") closePalette();
  });
  $("paletteInput")?.addEventListener("input", (e) => renderPaletteItems(e.target.value));

  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openPalette();
    } else if (e.key === "Escape") {
      closePalette();
    }
  });

  /* --------------------------------------------------------------------------
     11. COMPOSER WIRING & LIVE TELEMETRY POLLING
     -------------------------------------------------------------------------- */
  $("sendChatBtn")?.addEventListener("click", () => sendDirective($("chatInput")?.value));
  $("chatInput")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendDirective($("chatInput")?.value);
    }
  });

  document.querySelectorAll(".directive-pill[data-prompt]").forEach((btn) => {
    btn.addEventListener("click", () => sendDirective(btn.dataset.prompt));
  });

  document.querySelectorAll(".fleet-item[data-cmd]").forEach((el) => {
    el.addEventListener("click", () => sendDirective(el.dataset.cmd));
  });

  $("newSessionBtn")?.addEventListener("click", () => sendDirective("/new"));

  async function pollStatus() {
    const t0 = performance.now();
    try {
      const r = await fetch("/api/status");
      const d = await r.json();
      const pingMs = (performance.now() - t0).toFixed(1);
      if ($("valPing")) $("valPing").textContent = `${pingMs}ms`;
      if ($("activeModelLabel")) $("activeModelLabel").textContent = d.model || "hermes3:latest";
      if ($("policyBadge")) $("policyBadge").textContent = String(d.router_policy || d.policy || "prefer_local").toUpperCase();
      if ($("dockSession")) $("dockSession").textContent = `SESSION: ${d.session_id || "ACTIVE"}`;
      if ($("dockUptime")) $("dockUptime").textContent = `UPTIME: ${d.uptime_s || 0}s`;
    } catch (_) {}
  }

  async function pollVitals() {
    try {
      const r = await fetch("/api/system");
      const d = await r.json();
      const cpu = Math.round(Number(d.cpu_pct ?? d.cpu ?? 14));
      const ram = Math.round(Number(d.ram_pct ?? d.memory_pct ?? 54));
      const bat = Math.round(Number(d.battery_pct ?? d.battery ?? 100));
      if ($("valCpu")) $("valCpu").textContent = `${cpu}%`;
      if ($("barCpu")) $("barCpu").style.width = `${Math.min(100, cpu)}%`;
      if ($("valRam")) $("valRam").textContent = `${ram}%`;
      if ($("barRam")) $("barRam").style.width = `${Math.min(100, ram)}%`;
      if ($("valBat")) $("valBat").textContent = `${bat}%`;
      if ($("barBat")) $("barBat").style.width = `${Math.min(100, bat)}%`;
    } catch (_) {}
  }

  async function boot() {
    initThreeCore();
    pollStatus();
    pollVitals();
    setInterval(pollStatus, 8000);
    setInterval(pollVitals, 6000);

    fetch("/api/tools")
      .then((r) => r.json())
      .then((d) => {
        const arr = Array.isArray(d) ? d : (d.tools || []);
        if (arr.length && $("toolCountBadge")) $("toolCountBadge").textContent = `${arr.length} TOOLS`;
      })
      .catch(() => {});

    fetch("/api/swarm/latest")
      .then((r) => r.json())
      .then((d) => { if (d && d.project_name) populateSwarmIde(d); })
      .catch(() => {});
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
