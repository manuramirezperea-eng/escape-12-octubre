/* ==========================================================================
   Escape 12 de Octubre 3D — Newborn Baby Adventure & WebGL Game Loop
   ========================================================================== */

(function () {
  const canvas = document.getElementById('game-canvas');
  const labelsLayer = document.getElementById('world-labels');
  const miniCanvas = document.getElementById('minimap-canvas');
  const miniCtx = miniCanvas.getContext('2d');

  // Scale mapData (2280x1400) -> 3D meters (57m x 35m)
  const S = 1 / 40;
  const WALL_H = 1.95;
  const WALL_T = 0.5;
  const PLAYER_RADIUS = 13;
  const BASE_SPEED = 240;

  let engine = null;
  try {
    engine = new Engine3D(canvas);
  } catch (err) {
    console.error('WebGL error:', err);
    const box = document.createElement('div');
    box.className = 'webgl-error-box';
    box.innerHTML = '<div><h2>No se pudo iniciar la vista 3D</h2><p style="margin-top:8px;opacity:.8">Tu navegador no tiene WebGL activado. Prueba abriendo este archivo en Chrome, Safari o Firefox actualizado.</p></div>';
    document.getElementById('game-shell').appendChild(box);
  }

  const BABY_THEMES = {
    celeste: { boot: '#62b6ea', onesie: '#e3f4fc', hat: '#dceff8', band: '#22a885', pac: '#4ba3e3' },
    rosa:    { boot: '#eb8aa8', onesie: '#fcebf0', hat: '#f9e3ea', band: '#e0648a', pac: '#eb8aa8' },
    verde:   { boot: '#22a885', onesie: '#e3f5ef', hat: '#d7f0e8', band: '#0e7c61', pac: '#2ec89e' },
    sol:     { boot: '#e09d24', onesie: '#fcf5e3', hat: '#f8edd2', band: '#d98a12', pac: '#f0b44b' }
  };
  let babyColorKey = 'celeste';
  let guideEnabled = true;
  const particles = [];

  function spawnParticles(mx, my, color, count = 10) {
    const [cx, cz] = [mx * S, my * S];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.6 + Math.random() * 1.6;
      particles.push({
        x: cx, y: 1.0 + Math.random() * 0.4, z: cz,
        vx: Math.cos(a) * spd, vy: 1.2 + Math.random() * 1.8, vz: Math.sin(a) * spd,
        life: 0, maxLife: 0.7 + Math.random() * 0.55,
        size: 0.08 + Math.random() * 0.09,
        color
      });
    }
  }

  const BEST_TIME_KEY = 'escape12o_best_time';
  function getBestTime() {
    try {
      const v = Number(localStorage.getItem(BEST_TIME_KEY));
      return Number.isFinite(v) && v > 0 ? v : null;
    } catch (_) { return null; }
  }
  function saveBestTime(sec) {
    const prev = getBestTime();
    if (prev === null || sec < prev) {
      try { localStorage.setItem(BEST_TIME_KEY, String(Math.floor(sec))); } catch (_) {}
      return true;
    }
    return false;
  }
  function refreshBestTimeBadge() {
    const el = document.getElementById('title-best-time');
    if (!el) return;
    const bt = getBestTime();
    if (bt !== null) {
      el.textContent = `★ Mejor: ${formatTime(bt)}`;
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  }

  function to3D(x, y) {
    return [x * S, y * S];
  }

  function generateCode() {
    const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const out = [];
    while (out.length < 4) {
      const idx = Math.floor(Math.random() * pool.length);
      out.push(pool.splice(idx, 1)[0]);
    }
    return out;
  }

  let state = null;
  let lastTs = 0;
  let animTime = 0;
  let dayMode = true; // Crisp sunlit architectural Madrid hospital by default!
  let modalOpen = false;
  let lockedToastCooldown = 0;
  let activeLabels = new Map();

  // Camera state (yaw = orbit angle around baby, pitch = elevation angle)
  let camYaw = 0;           // 0 = looking north (-Z) from south (+Z)
  let camPitch = 0.58;      // radians above horizon
  let camDist = 11.5;
  let camMode = 'baby';     // 'baby' | 'maquette'

  // Input state
  const keys = new Set();
  const joyVec = { x: 0, y: 0, active: false, pointerId: null };
  const camDrag = { active: false, pointerId: null, lastX: 0, lastY: 0, source: null };

  // Build 3D wall segments automatically from every room edge minus door gaps!
  const WALL_SEGMENTS = [];
  function buildWallSegments() {
    WALL_SEGMENTS.length = 0;
    const subtractIntervals = (start, end, cuts) => {
      let segs = [[start, end]];
      for (const [cs, ce] of cuts) {
        const next = [];
        for (const [s, e] of segs) {
          if (ce <= s || cs >= e) { next.push([s, e]); continue; }
          if (cs > s) next.push([s, cs]);
          if (ce < e) next.push([ce, e]);
        }
        segs = next;
      }
      return segs;
    };

    for (const r of ROOMS) {
      const col = (WING_COLORS[r.wing] || WING_COLORS.green).main;
      const isGlass = r.floor === 'glass';
      const isPlaza = r.isExitZone;
      if (isPlaza) continue; // open exterior plaza

      // Check each of the 4 edges for adjacent doors
      const topCuts = DOORS.filter(d => d.orientation === 'h' && Math.abs((d.y + d.h) - r.y) <= 6)
        .map(d => [d.x, d.x + d.w]);
      const botCuts = DOORS.filter(d => d.orientation === 'h' && Math.abs(d.y - (r.y + r.h)) <= 6)
        .map(d => [d.x, d.x + d.w]);
      const leftCuts = DOORS.filter(d => d.orientation === 'v' && Math.abs((d.x + d.w) - r.x) <= 6)
        .map(d => [d.y, d.y + d.h]);
      const rightCuts = DOORS.filter(d => d.orientation === 'v' && Math.abs(d.x - (r.x + r.w)) <= 6)
        .map(d => [d.y, d.y + d.h]);

      for (const [a, b] of subtractIntervals(r.x, r.x + r.w, topCuts)) {
        WALL_SEGMENTS.push({ x: (a + b) / 2, y: r.y - 5, w: b - a, h: 10, accent: col, glass: isGlass });
      }
      for (const [a, b] of subtractIntervals(r.x, r.x + r.w, botCuts)) {
        WALL_SEGMENTS.push({ x: (a + b) / 2, y: r.y + r.h + 5, w: b - a, h: 10, accent: col, glass: isGlass });
      }
      for (const [a, b] of subtractIntervals(r.y, r.y + r.h, leftCuts)) {
        WALL_SEGMENTS.push({ x: r.x - 5, y: (a + b) / 2, w: 10, h: b - a, accent: col, glass: isGlass });
      }
      for (const [a, b] of subtractIntervals(r.y, r.y + r.h, rightCuts)) {
        WALL_SEGMENTS.push({ x: r.x + r.w + 5, y: (a + b) / 2, w: 10, h: b - a, accent: col, glass: isGlass });
      }
    }
  }
  buildWallSegments();

  function resetState() {
    DOORS.forEach(d => {
      d.open = d.reqKey === null;
      d.animOpen = d.open ? 1 : 0;
    });

    state = {
      phase: 'title',
      elapsed: 0,
      codeDigits: generateCode(),
      discoveredDigits: [false, false, false, false],
      keysOwned: new Set(),
      visitedRooms: new Set(['vestibulo']),
      solvedPois: new Set(),
      talkedNpcs: new Set(),
      readClues: new Map(),
      coffeeBoost: false,
      exitUnlocked: false,
      currentRoomId: 'vestibulo',
      player: {
        x: 410,
        y: 745,
        angle: -Math.PI / 2, // facing north (-Z in 3D)
        walkPhase: 0,
        moving: false,
        waveTimer: 0
      },
      unreadClues: 0,
      nearestTarget: null // { type: 'npc' | 'poi', item, dist }
    };

    camYaw = 0;
    camPitch = 0.56;
    camDist = 10.2;
    camMode = 'baby';
    updateHud();
  }

  function resize() {
    if (!engine) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    engine.resize(window.innerWidth, window.innerHeight, dpr);
  }
  window.addEventListener('resize', resize);
  resize();

  function toast(text, type = 'info') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = text;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function inRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  function circleHitsRect(cx, cy, cr, r) {
    const nx = Math.max(r.x, Math.min(cx, r.x + r.w));
    const ny = Math.max(r.y, Math.min(cy, r.y + r.h));
    const dx = cx - nx, dy = cy - ny;
    return dx * dx + dy * dy < cr * cr;
  }

  function isPointWalkable(px, py) {
    for (const r of ROOMS) if (inRect(px, py, r)) return true;
    for (const d of DOORS) {
      if (d.open && inRect(px, py, { x: d.x - 4, y: d.y - 4, w: d.w + 8, h: d.h + 8 })) return true;
    }
    return false;
  }

  function findLockedDoorNear(px, py) {
    for (const d of DOORS) {
      if (!d.open && circleHitsRect(px, py, PLAYER_RADIUS + 10, d)) return d;
    }
    return null;
  }

  function canOccupy(px, py) {
    const r = PLAYER_RADIUS - 2;
    const pts = [
      [px, py],
      [px + r, py], [px - r, py], [px, py + r], [px, py - r],
      [px + r * 0.72, py + r * 0.72], [px - r * 0.72, py + r * 0.72],
      [px + r * 0.72, py - r * 0.72], [px - r * 0.72, py - r * 0.72]
    ];
    for (const [x, y] of pts) if (!isPointWalkable(x, y)) return false;
    for (const p of PROPS) {
      if (p.solid && circleHitsRect(px, py, PLAYER_RADIUS - 1, p)) return false;
    }
    for (const n of HOSPITAL_NPCS) {
      if (Math.hypot(px - n.x, py - n.y) < PLAYER_RADIUS + 16) return false;
    }
    return true;
  }

  function getRoomAt(px, py) {
    for (const r of ROOMS) if (inRect(px, py, r)) return r;
    return null;
  }

  function keyLabel(key) {
    return {
      verde: 'Tarjeta Verde (Urgencias)',
      blanca: 'Tarjeta Blanca (Farmacia)',
      mostaza: 'Tarjeta Mostaza (Materno-Infantil)',
      azul: 'Tarjeta Azul (CAA)',
      codigo: 'Código de evacuación'
    }[key] || key;
  }

  function unlockDoorsForKey(key) {
    let any = false;
    DOORS.forEach(d => {
      if (!d.open && d.reqKey === key) { d.open = true; any = true; }
    });
    if (any) window.hospitalAudio.doorOpen();
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function recordClue(id, title, text) {
    if (!state.readClues.has(id)) {
      state.readClues.set(id, { id, title, text, time: formatTime(state.elapsed) });
      state.unreadClues++;
      updateHud();
    }
  }

  function solvePoi(poi, toastMsg, clueTitle, clueText) {
    state.solvedPois.add(poi.id);
    if (typeof poi.givesDigitSlot === 'number') state.discoveredDigits[poi.givesDigitSlot] = true;
    spawnParticles(poi.x, poi.y, poi.givesKey ? '#f0b44b' : '#22a885', 18);
    if (poi.givesKey) {
      state.keysOwned.add(poi.givesKey);
      unlockDoorsForKey(poi.givesKey);
      window.hospitalAudio.keycard();
    } else {
      window.hospitalAudio.puzzleSuccess();
    }
    if (clueTitle && clueText) recordClue(poi.id, clueTitle, clueText);
    toast(toastMsg, 'success');
    updateHud();
  }

  function getActiveGoalPoint() {
    if (state.exitUnlocked) return { x: 160, y: 1080, color: '#38f0ba' };
    if (!state.keysOwned.has('verde')) return { x: 600, y: 318, color: '#d94d4d' };
    if (!state.discoveredDigits[1]) return { x: 1070, y: 215, color: '#22a885' };
    if (!state.keysOwned.has('blanca')) return { x: 1538, y: 198, color: '#f0b44b' };
    if (!state.discoveredDigits[2]) return { x: 1938, y: 222, color: '#22a885' };
    if (!state.keysOwned.has('mostaza')) return { x: 2020, y: 790, color: '#d99b26' };
    if (!state.keysOwned.has('azul')) return { x: 1565, y: 1072, color: '#d99b26' };
    return { x: 342, y: 1010, color: '#347fd1' };
  }

  function computeObjective() {
    if (state.exitUnlocked) return '¡Camina hacia Metro 12 de Octubre (L3)!';
    if (!state.keysOwned.has('verde')) return 'Habla con Enfermera Carmen o ve a Urgencias (norte).';
    if (!state.discoveredDigits[1]) return 'Explora Radiodiagnóstico (B) · cifra II.';
    if (!state.keysOwned.has('blanca')) return 'Habla con Sofía y abre Farmacia (C) · Tarjeta Blanca.';
    if (!state.discoveredDigits[2]) return 'Sincroniza el ECG en Quirófanos/UCI (D) · cifra III.';
    if (!state.keysOwned.has('mostaza')) return 'Visita a Marta en Materno-Infantil (E).';
    if (!state.keysOwned.has('azul')) return 'Cruza la Pasarela al CAA y activa el cuadro eléctrico.';
    return 'Ve al Edificio Azul e introduce las 4 cifras.';
  }

  function updateHud() {
    if (!state) return;
    const room = ROOMS.find(r => r.id === state.currentRoomId) || ROOMS[0];
    const wing = WING_COLORS[room.wing] || WING_COLORS.green;
    document.getElementById('hud-wing-dot').style.background = wing.main;
    document.getElementById('hud-room-code').textContent = room.code;
    document.getElementById('hud-room-name').textContent = room.name;
    document.getElementById('hud-timer').textContent = formatTime(state.elapsed);

    const interiorTotal = ROOMS.filter(r => !r.isExitZone).length;
    const visitedInterior = Array.from(state.visitedRooms).filter(id => id !== 'salida_plaza').length;
    document.getElementById('hud-rooms').textContent = `${visitedInterior}/${interiorTotal}`;

    document.querySelectorAll('#hud-code-slots .slot').forEach((el, idx) => {
      if (state.discoveredDigits[idx]) {
        el.textContent = String(state.codeDigits[idx]);
        el.classList.add('filled');
      } else {
        el.textContent = '–';
        el.classList.remove('filled');
      }
    });

    document.querySelectorAll('#keycard-strip .keycard-slot').forEach(el => {
      const k = el.dataset.key;
      el.classList.toggle('owned', state.keysOwned.has(k));
      el.classList.toggle('locked', !state.keysOwned.has(k));
    });

    document.getElementById('objective-text').textContent = computeObjective();

    const badge = document.getElementById('journal-badge');
    if (state.unreadClues > 0) {
      badge.textContent = String(state.unreadClues);
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  function closeAllModals() {
    document.getElementById('interaction-modal').classList.add('hidden');
    document.getElementById('dialogue-modal').classList.add('hidden');
    document.getElementById('map-modal').classList.add('hidden');
    document.getElementById('journal-modal').classList.add('hidden');
    document.getElementById('how-modal').classList.add('hidden');
    window.HospitalPuzzles.clearCleanup();
    modalOpen = false;
  }

  function triggerExitSuccess() {
    closeAllModals();
    state.exitUnlocked = true;
    unlockDoorsForKey('codigo');
    spawnParticles(state.player.x, state.player.y, '#38f0ba', 26);
    spawnParticles(220, 1080, '#f0b44b', 22);
    window.hospitalAudio.victory();
    toast('¡Puertas abiertas a Madrid! Metro 12 de Octubre (L3)', 'success');
    updateHud();
    setTimeout(() => { if (state.phase === 'playing') finishGame(); }, 1600);
  }

  function finishGame() {
    state.phase = 'escaped';
    document.getElementById('hud-top').classList.add('hidden');
    document.getElementById('hud-bottom').classList.add('hidden');
    document.getElementById('touch-controls').classList.add('hidden');
    document.getElementById('look-touch-zone').classList.add('hidden');

    const interiorTotal = ROOMS.filter(r => !r.isExitZone).length;
    const visitedInterior = Array.from(state.visitedRooms).filter(id => id !== 'salida_plaza').length;
    const mins = state.elapsed / 60;
    const rank = mins < 3.5 ? 'Super Bebé 12O' : mins < 6.5 ? 'Bebé Explorador' : 'Pequeño Aventurero';
    const isRecord = saveBestTime(state.elapsed);
    refreshBestTimeBadge();

    document.getElementById('vic-time').textContent = formatTime(state.elapsed);
    document.getElementById('vic-rooms').textContent = `${visitedInterior}/${interiorTotal}`;
    document.getElementById('vic-npcs').textContent = `${state.talkedNpcs.size}/${HOSPITAL_NPCS.length}`;
    document.getElementById('vic-rank').textContent = rank;
    document.getElementById('vic-record').classList.toggle('hidden', !isRecord);
    document.getElementById('victory-screen').classList.remove('hidden');
  }

  // NPC Dialogue interaction
  function openNpcDialogue(npc) {
    closeAllModals();
    modalOpen = true;
    state.talkedNpcs.add(npc.id);
    window.hospitalAudio.npcTalk();
    spawnParticles(npc.x, npc.y, '#f0b44b', 8);
    if (npc.clueTitle && npc.clueText) recordClue(npc.id, npc.clueTitle, npc.clueText);

    const avatar = document.getElementById('dlg-avatar');
    avatar.style.background = npc.outfit;
    avatar.textContent = npc.hat === 'nurse' ? '🩺' : npc.hat === 'scrub' ? '🥼' : npc.hat === 'guard' ? '👮' : npc.role.startsWith('Paciente') ? '😊' : npc.role.startsWith('Celador') ? '🧰' : '👩‍⚕️';

    document.getElementById('dlg-role').textContent = npc.role.toUpperCase();
    document.getElementById('dlg-name').textContent = npc.name;
    const speechEl = document.getElementById('dlg-speech');
    const optsEl = document.getElementById('dlg-options');
    const puzzleDone = npc.afterPuzzleId && state.solvedPois.has(npc.afterPuzzleId);
    speechEl.textContent = puzzleDone ? npc.afterGreeting : npc.greeting;
    optsEl.innerHTML = '';

    npc.options.forEach(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dlg-opt-btn';
      btn.textContent = opt.label;
      btn.onclick = () => {
        window.hospitalAudio.babble();
        speechEl.textContent = opt.reply;
        spawnParticles(state.player.x, state.player.y, '#eb8aa8', 6);
        if (opt.effect === 'boost' && !state.coffeeBoost) {
          state.coffeeBoost = true;
          spawnParticles(state.player.x, state.player.y, '#f0b44b', 16);
          toast('¡Biberón templado! +18% velocidad al caminar', 'success');
          window.hospitalAudio.keycard();
        }
      };
      optsEl.appendChild(btn);
    });

    const bye = document.createElement('button');
    bye.type = 'button';
    bye.className = 'dlg-opt-btn';
    bye.style.opacity = '0.82';
    bye.textContent = 'Seguir caminando →';
    bye.onclick = () => closeAllModals();
    optsEl.appendChild(bye);

    document.getElementById('dialogue-modal').classList.remove('hidden');
  }

  const puzzleApi = {
    get state() { return state; },
    closeModal: closeAllModals,
    recordClue,
    solvePoi,
    toast,
    triggerExitSuccess
  };

  function interactNearest() {
    if (modalOpen || state.phase !== 'playing' || !state.nearestTarget) return;
    const t = state.nearestTarget;
    if (t.type === 'npc') {
      openNpcDialogue(t.item);
    } else {
      modalOpen = true;
      window.HospitalPuzzles.openPoiModal(t.item, puzzleApi);
    }
  }

  function openJournal() {
    if (state.phase !== 'playing') return;
    closeAllModals();
    state.unreadClues = 0;
    updateHud();
    const body = document.getElementById('journal-body');
    const digitsRow = `
      <div class="journal-entry" style="border-left-color:#f0b44b">
        <div class="entry-meta">CÓDIGO DE EVACUACIÓN · SALIDA ED. AZUL</div>
        <h3>${['I','II','III','IV'].map((r, i) => `${r}: ${state.discoveredDigits[i] ? state.codeDigits[i] : '—'}`).join(' &nbsp;·&nbsp; ')}</h3>
        <p style="font-size:0.84rem;color:var(--text-secondary)">Tarjetas: ${state.keysOwned.size ? Array.from(state.keysOwned).map(k => k.toUpperCase()).join(', ') : 'Ninguna'} · Personajes: ${state.talkedNpcs.size}/${HOSPITAL_NPCS.length}</p>
      </div>
    `;
    const entries = Array.from(state.readClues.values()).map(c => `
      <div class="journal-entry">
        <div class="entry-meta">${c.time}</div>
        <h3>${c.title}</h3>
        <p style="font-size:0.86rem;color:var(--text-secondary)">${c.text}</p>
      </div>
    `).join('');
    body.innerHTML = digitsRow + (entries || '<div class="journal-empty">Habla con el personal y pacientes o examina pistas para llenar tu cuaderno.</div>');
    document.getElementById('journal-modal').classList.remove('hidden');
    modalOpen = true;
    window.hospitalAudio.interact();
  }

  function openFullMap() {
    if (state.phase !== 'playing') return;
    closeAllModals();
    drawMinimap();
    document.getElementById('map-modal').classList.remove('hidden');
    modalOpen = true;
    window.hospitalAudio.interact();
  }

  function toggleCamMode() {
    camMode = camMode === 'baby' ? 'maquette' : 'baby';
    toast(camMode === 'baby' ? 'Vista Bebé 3D (tercera persona)' : 'Vista Maqueta aérea 3D', 'info');
    window.hospitalAudio.interact();
  }

  function toggleGuide() {
    guideEnabled = !guideEnabled;
    const btn = document.getElementById('btn-guide');
    if (btn) btn.classList.toggle('active-toggle', guideEnabled);
    toast(guideEnabled ? 'Flecha guía activada' : 'Flecha guía oculta', 'info');
    window.hospitalAudio.interact();
  }

  function toggleTheme() {
    dayMode = !dayMode;
    document.body.classList.toggle('theme-cad', dayMode);
    toast(dayMode ? 'Iluminación de día en Madrid' : 'Modo guardia nocturna', 'info');
    window.hospitalAudio.interact();
  }

  // ==========================================================================
  // Input: Keyboard + LEFT Joystick Circle + RIGHT Camera Look Circle
  // ==========================================================================
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (k === 'escape') { if (modalOpen) closeAllModals(); return; }
    if (state.phase !== 'playing') return;
    if (k === 'm') { modalOpen ? closeAllModals() : openFullMap(); return; }
    if (k === 'j' || k === 'tab') { e.preventDefault(); modalOpen ? closeAllModals() : openJournal(); return; }
    if (k === 'v') { toggleTheme(); return; }
    if (k === 'c') { toggleCamMode(); return; }
    if (k === 'g') { toggleGuide(); return; }
    if ((k === 'e' || k === ' ') && !modalOpen) { interactNearest(); return; }
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  // LEFT Circle: Virtual Analog Joystick
  const joyBase = document.getElementById('joystick-base');
  const joyKnob = document.getElementById('joystick-knob');
  const JOY_MAX = 36;

  function updateJoyVisual() {
    joyKnob.style.transform = `translate(${joyVec.x * JOY_MAX}px, ${joyVec.y * JOY_MAX}px)`;
  }

  function handleJoyMove(e) {
    const rect = joyBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > JOY_MAX) {
      dx = (dx / dist) * JOY_MAX;
      dy = (dy / dist) * JOY_MAX;
    }
    joyVec.x = dx / JOY_MAX;
    joyVec.y = dy / JOY_MAX;
    updateJoyVisual();
  }

  joyBase.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    window.hospitalAudio.ensureContext();
    joyVec.active = true;
    joyVec.pointerId = e.pointerId;
    joyBase.setPointerCapture(e.pointerId);
    handleJoyMove(e);
  });
  joyBase.addEventListener('pointermove', (e) => {
    if (!joyVec.active || e.pointerId !== joyVec.pointerId) return;
    handleJoyMove(e);
  });
  function releaseJoy(e) {
    if (!joyVec.active || e.pointerId !== joyVec.pointerId) return;
    joyVec.active = false;
    joyVec.pointerId = null;
    joyVec.x = 0;
    joyVec.y = 0;
    updateJoyVisual();
  }
  joyBase.addEventListener('pointerup', releaseJoy);
  joyBase.addEventListener('pointercancel', releaseJoy);

  // RIGHT Circle: 3D Camera Orbit Pad + right-half drag screen zone
  const camBase = document.getElementById('camera-base');
  const camKnob = document.getElementById('camera-knob');
  const lookZone = document.getElementById('look-touch-zone');

  function startCamDrag(e, source) {
    if (modalOpen || state.phase !== 'playing') return;
    e.preventDefault();
    window.hospitalAudio.ensureContext();
    camDrag.active = true;
    camDrag.pointerId = e.pointerId;
    camDrag.lastX = e.clientX;
    camDrag.lastY = e.clientY;
    camDrag.source = source;
    try { source.setPointerCapture(e.pointerId); } catch (_) {}
  }

  function moveCamDrag(e) {
    if (!camDrag.active || e.pointerId !== camDrag.pointerId) return;
    const dx = e.clientX - camDrag.lastX;
    const dy = e.clientY - camDrag.lastY;
    camDrag.lastX = e.clientX;
    camDrag.lastY = e.clientY;

    camYaw -= dx * 0.0085;
    camPitch = Math.max(0.24, Math.min(1.22, camPitch + dy * 0.0055));

    if (camDrag.source === camBase) {
      const rect = camBase.getBoundingClientRect();
      const ox = Math.max(-28, Math.min(28, e.clientX - (rect.left + rect.width / 2)));
      const oy = Math.max(-28, Math.min(28, e.clientY - (rect.top + rect.height / 2)));
      camKnob.style.transform = `translate(${ox}px, ${oy}px)`;
    }
  }

  function endCamDrag(e) {
    if (!camDrag.active || e.pointerId !== camDrag.pointerId) return;
    camDrag.active = false;
    camDrag.pointerId = null;
    camKnob.style.transform = 'translate(0px, 0px)';
  }

  camBase.addEventListener('pointerdown', (e) => { e.stopPropagation(); startCamDrag(e, camBase); });
  camBase.addEventListener('pointermove', moveCamDrag);
  camBase.addEventListener('pointerup', endCamDrag);
  camBase.addEventListener('pointercancel', endCamDrag);

  lookZone.addEventListener('pointerdown', (e) => startCamDrag(e, lookZone));
  lookZone.addEventListener('pointermove', moveCamDrag);
  lookZone.addEventListener('pointerup', endCamDrag);
  lookZone.addEventListener('pointercancel', endCamDrag);

  // Desktop buttons
  document.getElementById('btn-start').onclick = () => {
    window.hospitalAudio.ensureContext();
    window.hospitalAudio.babble();
    state.phase = 'playing';
    document.body.classList.toggle('theme-cad', dayMode);
    document.getElementById('title-screen').classList.add('hidden');
    document.getElementById('hud-top').classList.remove('hidden');
    document.getElementById('hud-bottom').classList.remove('hidden');
    document.getElementById('touch-controls').classList.remove('hidden');
    document.getElementById('look-touch-zone').classList.remove('hidden');
    toast('¡Aguu! Habla con Enfermera Carmen o ve a Urgencias.', 'info');
    updateHud();
  };
  document.getElementById('btn-how').onclick = () => { document.getElementById('how-modal').classList.remove('hidden'); modalOpen = true; };
  document.getElementById('btn-cam-mode').onclick = toggleCamMode;
  document.getElementById('btn-theme').onclick = toggleTheme;
  document.getElementById('btn-map').onclick = openFullMap;
  document.getElementById('btn-journal').onclick = openJournal;
  document.getElementById('btn-interact').onclick = interactNearest;
  document.getElementById('btn-quick-babble').onclick = () => {
    window.hospitalAudio.babble();
    state.player.waveTimer = 1.0;
    const phrases = ['¡Aguu!', '¡Gugú, ta-ta!', '¡Ba-ba!', '¡Miiia!'];
    toast(phrases[Math.floor(Math.random() * phrases.length)], 'info');
  };
  document.getElementById('btn-audio').onclick = () => {
    const on = window.hospitalAudio.toggle();
    document.getElementById('audio-icon-on').classList.toggle('hidden', !on);
    document.getElementById('audio-icon-off').classList.toggle('hidden', on);
  };
  document.getElementById('modal-close-btn').onclick = closeAllModals;
  document.getElementById('btn-replay').onclick = () => {
    document.getElementById('victory-screen').classList.add('hidden');
    resetState();
    state.phase = 'playing';
    document.getElementById('hud-top').classList.remove('hidden');
    document.getElementById('hud-bottom').classList.remove('hidden');
    document.getElementById('touch-controls').classList.remove('hidden');
    document.getElementById('look-touch-zone').classList.remove('hidden');
    window.hospitalAudio.babble();
  };
  document.querySelectorAll('[data-close-modal]').forEach(b => b.onclick = closeAllModals);
  document.querySelectorAll('.modal-backdrop').forEach(bd => {
    bd.addEventListener('pointerdown', (e) => { if (e.target === bd) closeAllModals(); });
  });

  // ==========================================================================
  // Simulation Loop
  // ==========================================================================
  function update(dt) {
    animTime += dt;
    if (lockedToastCooldown > 0) lockedToastCooldown -= dt;
    if (state.player.waveTimer > 0) state.player.waveTimer -= dt;

    DOORS.forEach(d => {
      d.animOpen += ((d.open ? 1 : 0) - d.animOpen) * Math.min(1, dt * 5.5);
    });

    if (state.phase !== 'playing') return;
    if (!modalOpen) state.elapsed += dt;

    // Camera keyboard rotation Q/R
    if (!modalOpen) {
      if (keys.has('q')) camYaw += dt * 1.9;
      if (keys.has('r')) camYaw -= dt * 1.9;
    }

    // Gather movement input in camera-screen space (sx = right, sy = down)
    let sx = 0, sy = 0;
    if (!modalOpen) {
      if (keys.has('w') || keys.has('arrowup')) sy -= 1;
      if (keys.has('s') || keys.has('arrowdown')) sy += 1;
      if (keys.has('a') || keys.has('arrowleft')) sx -= 1;
      if (keys.has('d') || keys.has('arrowright')) sx += 1;
      if (joyVec.active || Math.abs(joyVec.x) > 0.04 || Math.abs(joyVec.y) > 0.04) {
        sx += joyVec.x;
        sy += joyVec.y;
      }
    }

    const mag = Math.hypot(sx, sy);
    state.player.moving = mag > 0.08;

    if (state.player.moving) {
      const clamped = Math.min(1, mag);
      sx /= mag; sy /= mag;

      // Convert screen direction to 2D map coordinates relative to camYaw
      // At camYaw=0, camera looks north (map -Y).
      const forwardX = -Math.sin(camYaw);
      const forwardY = -Math.cos(camYaw);
      const rightX = Math.cos(camYaw);
      const rightY = -Math.sin(camYaw);

      const vx = forwardX * (-sy) + rightX * sx;
      const vy = forwardY * (-sy) + rightY * sx;
      const speed = BASE_SPEED * clamped * (state.coffeeBoost ? 1.18 : 1);

      const nx = state.player.x + vx * speed * dt;
      const ny = state.player.y + vy * speed * dt;

      const targetAng = Math.atan2(vy, vx);
      let diff = targetAng - state.player.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      state.player.angle += diff * Math.min(1, dt * 12);

      let moved = false;
      if (canOccupy(nx, state.player.y)) { state.player.x = nx; moved = true; }
      if (canOccupy(state.player.x, ny)) { state.player.y = ny; moved = true; }
      if (moved) {
        state.player.walkPhase += dt * (8 + clamped * 5);
        window.hospitalAudio.step();
      } else {
        const ld = findLockedDoorNear(nx, ny);
        if (ld && lockedToastCooldown <= 0) {
          window.hospitalAudio.doorLocked();
          toast(`Puerta cerrada · Requiere ${keyLabel(ld.reqKey)}`, 'warn');
          lockedToastCooldown = 2.0;
        }
      }
    }

    // Track current room
    const room = getRoomAt(state.player.x, state.player.y);
    if (room && room.id !== state.currentRoomId) {
      state.currentRoomId = room.id;
      if (!state.visitedRooms.has(room.id)) {
        state.visitedRooms.add(room.id);
        toast(`${room.code} · ${room.name}`, 'info');
      }
      updateHud();
    }

    // Nearest interactable NPC or POI
    let best = null;
    let bestDist = 92;
    for (const n of HOSPITAL_NPCS) {
      const d = Math.hypot(state.player.x - n.x, state.player.y - n.y);
      if (d < bestDist) { bestDist = d; best = { type: 'npc', item: n, dist: d }; }
    }
    for (const p of POIS) {
      const d = Math.hypot(state.player.x - p.x, state.player.y - p.y);
      if (d < bestDist) { bestDist = d; best = { type: 'poi', item: p, dist: d }; }
    }
    state.nearestTarget = best;

    const fab = document.getElementById('btn-interact');
    if (best && !modalOpen) {
      fab.classList.remove('hidden');
      fab.classList.toggle('is-poi', best.type === 'poi');
      document.getElementById('action-fab-icon').textContent = best.type === 'npc' ? '💬' : '🔍';
      document.getElementById('action-fab-text').textContent = best.type === 'npc' ? `HABLAR (${best.item.name.split(' ')[1] || best.item.name})` : best.item.prompt.toUpperCase();
    } else {
      fab.classList.add('hidden');
    }

    // Update timer
    if (Math.floor(state.elapsed * 2) !== Math.floor((state.elapsed - dt) * 2)) {
      document.getElementById('hud-timer').textContent = formatTime(state.elapsed);
    }

    // Smooth camera distance interpolation
    const desiredDist = camMode === 'maquette' ? 22.0 : 10.2;
    camDist += (desiredDist - camDist) * Math.min(1, dt * 5);
  }

  // ==========================================================================
  // 3D Scene Rendering (Hospital + Baby + NPCs + Floating Speech Labels)
  // ==========================================================================
  function drawBaby(bx, bz, angle, walkPhase, moving, waveTimer) {
    const bt = BABY_THEMES[babyColorKey] || BABY_THEMES.celeste;
    const isBlink = (animTime % 3.8) > 3.66;
    // Convert 2D map angle (x,y) to 3D rotation Y where forward is local +Z
    const yaw3D = Math.atan2(Math.cos(angle), Math.sin(angle));
    const bob = moving ? Math.abs(Math.sin(walkPhase)) * 0.06 : Math.sin(animTime * 2.5) * 0.015;
    const waddle = moving ? Math.sin(walkPhase) * 0.14 : 0;

    // Ground soft shadow
    engine.drawMesh('cylinder', bx, 0.02, bz, 0.68, 0.01, 0.68, '#0c1821', { opacity: 0.28, depthWrite: false });

    const fwdX = Math.sin(yaw3D), fwdZ = Math.cos(yaw3D);
    const rtX = Math.cos(yaw3D), rtZ = -Math.sin(yaw3D);
    const at = (fwd, up, right) => [bx + fwdX * fwd + rtX * right, up + bob, bz + fwdZ * fwd + rtZ * right];

    // Cute chubby legs & tiny booties
    const legSwing = moving ? Math.sin(walkPhase) * 0.14 : 0;
    const lPos = at(legSwing, 0.16, -0.13);
    const rPos = at(-legSwing, 0.16, 0.13);
    engine.drawMesh('cylinder', lPos[0], lPos[1], lPos[2], 0.16, 0.26, 0.16, '#f2f7fa', { ry: yaw3D });
    engine.drawMesh('cylinder', rPos[0], rPos[1], rPos[2], 0.16, 0.26, 0.16, '#f2f7fa', { ry: yaw3D });
    const lBoot = at(legSwing + 0.04, 0.07, -0.13);
    const rBoot = at(-legSwing + 0.04, 0.07, 0.13);
    engine.drawMesh('sphere', lBoot[0], lBoot[1], lBoot[2], 0.17, 0.12, 0.22, bt.boot, { ry: yaw3D });
    engine.drawMesh('sphere', rBoot[0], rBoot[1], rBoot[2], 0.17, 0.12, 0.22, bt.boot, { ry: yaw3D });

    // Puffy newborn diaper + onesie torso
    const hip = at(-0.04, 0.34, 0);
    engine.drawMesh('sphere', hip[0], hip[1], hip[2], 0.48, 0.34, 0.48, '#ffffff', { ry: yaw3D, rz: waddle });
    const chest = at(0.0, 0.56, 0);
    engine.drawMesh('cylinder', chest[0], chest[1], chest[2], 0.42, 0.36, 0.38, bt.onesie, { ry: yaw3D, rz: waddle });
    // Tiny green 12O cross patch on chest
    const patch = at(0.18, 0.58, 0);
    engine.drawMesh('box', patch[0], patch[1], patch[2], 0.12, 0.04, 0.04, bt.band, { ry: yaw3D });
    engine.drawMesh('box', patch[0], patch[1], patch[2], 0.04, 0.12, 0.04, bt.band, { ry: yaw3D });

    // Arms + cute maternity wristband on right wrist!
    const armWave = waveTimer > 0 ? 0.45 + Math.sin(animTime * 16) * 0.25 : 0;
    const armSwing = moving ? Math.sin(walkPhase) * 0.16 : 0;
    const la = at(-armSwing, 0.56, -0.28);
    const ra = at(armSwing, 0.56 + armWave * 0.35, 0.28);
    engine.drawMesh('sphere', la[0], la[1], la[2], 0.15, 0.24, 0.15, bt.onesie, { ry: yaw3D });
    engine.drawMesh('sphere', ra[0], ra[1], ra[2], 0.15, 0.24, 0.15, bt.onesie, { ry: yaw3D });
    // Hands
    const lh = at(-armSwing + 0.04, 0.46, -0.30);
    const rh = at(armSwing + 0.04, 0.46 + armWave * 0.55, 0.30);
    engine.drawMesh('sphere', lh[0], lh[1], lh[2], 0.12, 0.12, 0.12, '#f2cbb0');
    engine.drawMesh('sphere', rh[0], rh[1], rh[2], 0.12, 0.12, 0.12, '#f2cbb0');
    // Maternity wristband
    engine.drawMesh('torus', rh[0], rh[1] + 0.04, rh[2], 0.10, 0.06, 0.10, '#347fd1', { emissive: '#103860' });

    // Big adorable baby head
    const head = at(0.02, 0.96, 0);
    engine.drawMesh('sphere', head[0], head[1], head[2], 0.54, 0.50, 0.54, '#f5d0b5', { ry: yaw3D, rz: waddle * 0.7 });

    // Newborn beanie hat (themed + cute pom-pom!)
    const hat = at(0.0, 1.07, 0);
    engine.drawMesh('sphere', hat[0], hat[1], hat[2], 0.56, 0.36, 0.56, bt.hat, { ry: yaw3D });
    const band = at(0.0, 1.06, 0);
    engine.drawMesh('cylinder', band[0], band[1], band[2], 0.56, 0.07, 0.56, bt.band, { ry: yaw3D });
    const pom = at(-0.08, 1.29, 0);
    engine.drawMesh('sphere', pom[0], pom[1], pom[2], 0.13, 0.13, 0.13, '#ffffff');

    // Big sparkling eyes (with cute blink!) + rosy cheeks + pacifier
    const le = at(0.25, 0.97, -0.11);
    const re = at(0.25, 0.97, 0.11);
    const eyeH = isBlink ? 0.022 : 0.10;
    engine.drawMesh('sphere', le[0], le[1], le[2], 0.09, eyeH, 0.07, '#1b2329');
    engine.drawMesh('sphere', re[0], re[1], re[2], 0.09, eyeH, 0.07, '#1b2329');
    if (!isBlink) {
      const lShine = at(0.28, 0.99, -0.12);
      const rShine = at(0.28, 0.99, 0.10);
      engine.drawMesh('sphere', lShine[0], lShine[1], lShine[2], 0.03, 0.03, 0.03, '#ffffff', { emissive: '#ffffff' });
      engine.drawMesh('sphere', rShine[0], rShine[1], rShine[2], 0.03, 0.03, 0.03, '#ffffff', { emissive: '#ffffff' });
    }
    // Rosy cheeks
    const lc = at(0.23, 0.90, -0.17);
    const rc = at(0.23, 0.90, 0.17);
    engine.drawMesh('sphere', lc[0], lc[1], lc[2], 0.08, 0.05, 0.06, '#eb8a91');
    engine.drawMesh('sphere', rc[0], rc[1], rc[2], 0.08, 0.05, 0.06, '#eb8a91');
    // Pacifier
    const pac = at(0.28, 0.87, 0);
    engine.drawMesh('sphere', pac[0], pac[1], pac[2], 0.10, 0.08, 0.08, bt.pac);
  }

  function drawNpc(npc, isNear) {
    const [nx, nz] = to3D(npc.x, npc.y);
    let ang = npc.angle;
    if (isNear && state.phase === 'playing') {
      ang = Math.atan2(state.player.y - npc.y, state.player.x - npc.x);
    }
    const yaw3D = Math.atan2(Math.cos(ang), Math.sin(ang));
    const idleBob = Math.sin(animTime * 2.2 + npc.x * 0.03) * 0.025;
    const wave = isNear ? Math.sin(animTime * 8) * 0.18 : 0;

    // Ground shadow
    engine.drawMesh('cylinder', nx, 0.02, nz, 0.85, 0.01, 0.85, '#0c1821', { opacity: 0.28, depthWrite: false });

    const fwdX = Math.sin(yaw3D), fwdZ = Math.cos(yaw3D);
    const rtX = Math.cos(yaw3D), rtZ = -Math.sin(yaw3D);
    const at = (fwd, up, right) => [nx + fwdX * fwd + rtX * right, up + idleBob, nz + fwdZ * fwd + rtZ * right];

    // Legs
    const ll = at(0, 0.42, -0.14);
    const rl = at(0, 0.42, 0.14);
    engine.drawMesh('cylinder', ll[0], ll[1], ll[2], 0.20, 0.82, 0.20, npc.pants);
    engine.drawMesh('cylinder', rl[0], rl[1], rl[2], 0.20, 0.82, 0.20, npc.pants);

    // Torso (doctor white coat or colored uniform)
    const torso = at(0, 1.12, 0);
    engine.drawMesh('box', torso[0], torso[1], torso[2], 0.56, 0.72, 0.36, npc.coat ? '#f5f8fa' : npc.outfit, { ry: yaw3D });
    if (npc.coat) {
      const inner = at(0.14, 1.12, 0);
      engine.drawMesh('box', inner[0], inner[1], inner[2], 0.24, 0.64, 0.12, npc.outfit, { ry: yaw3D });
    }
    // Badge / stethoscope accent
    const badge = at(0.20, 1.24, 0.12);
    engine.drawMesh('box', badge[0], badge[1], badge[2], 0.10, 0.10, 0.04, npc.accent, { ry: yaw3D });

    // Arms
    const la = at(0, 1.12, -0.36);
    const ra = at(wave * 0.4, 1.12 + (isNear ? 0.24 : 0), 0.36);
    engine.drawMesh('cylinder', la[0], la[1], la[2], 0.16, 0.58, 0.16, npc.coat ? '#f5f8fa' : npc.outfit);
    engine.drawMesh('cylinder', ra[0], ra[1], ra[2], 0.16, 0.58, 0.16, npc.coat ? '#f5f8fa' : npc.outfit, { rx: isNear ? -0.9 + wave : 0 });

    // Head
    const head = at(0, 1.72, 0);
    engine.drawMesh('sphere', head[0], head[1], head[2], 0.48, 0.48, 0.48, npc.skin);
    const hair = at(-0.04, 1.80, 0);
    engine.drawMesh('sphere', hair[0], hair[1], hair[2], 0.50, 0.34, 0.50, npc.hair);

    // Role hat
    if (npc.hat === 'nurse') {
      const h = at(0.02, 2.02, 0);
      engine.drawMesh('box', h[0], h[1], h[2], 0.34, 0.14, 0.22, '#ffffff', { ry: yaw3D });
    } else if (npc.hat === 'scrub') {
      const h = at(0, 1.90, 0);
      engine.drawMesh('sphere', h[0], h[1], h[2], 0.52, 0.26, 0.52, '#22a885');
    } else if (npc.hat === 'guard') {
      const h = at(0, 1.96, 0);
      engine.drawMesh('cylinder', h[0], h[1], h[2], 0.50, 0.16, 0.50, '#13243b');
      const v = at(0.22, 1.92, 0);
      engine.drawMesh('box', v[0], v[1], v[2], 0.28, 0.04, 0.18, '#0b1524', { ry: yaw3D });
    }
  }

  function drawProp3D(p) {
    const cx = (p.x + p.w / 2) * S;
    const cz = (p.y + p.h / 2) * S;
    const w = p.w * S;
    const d = p.h * S;

    switch (p.type) {
      case 'desk':
      case 'counter':
      case 'console':
      case 'cabinet':
      case 'scrub':
      case 'panel':
        engine.drawMesh('box', cx, 0.52, cz, w, 1.04, d, '#dbe6ec');
        engine.drawMesh('box', cx, 1.06, cz, w + 0.08, 0.08, d + 0.08, '#2b4a5e');
        break;
      case 'bench':
        engine.drawMesh('box', cx, 0.30, cz, w, 0.16, d, '#8aa3b0');
        engine.drawMesh('box', cx - w * 0.38, 0.14, cz, 0.14, 0.28, d * 0.8, '#2b3f4d');
        engine.drawMesh('box', cx + w * 0.38, 0.14, cz, 0.14, 0.28, d * 0.8, '#2b3f4d');
        break;
      case 'bed':
      case 'crib':
        engine.drawMesh('box', cx, 0.32, cz, w, 0.24, d, '#cbd8df');
        engine.drawMesh('box', cx, 0.50, cz, w * 0.94, 0.20, d * 0.90, p.type === 'crib' ? '#f7d8b5' : '#e8f5f0');
        engine.drawMesh('box', cx - w * 0.32, 0.64, cz, w * 0.22, 0.14, d * 0.72, '#ffffff');
        engine.drawMesh('box', cx + w * 0.12, 0.61, cz, w * 0.64, 0.12, d * 0.88, p.type === 'crib' ? '#6db3e8' : '#35b08f');
        break;
      case 'mri':
        // Iconic 3D MRI scanner gantry!
        engine.drawMesh('box', cx, 0.18, cz, w, 0.36, d * 0.6, '#d6e3e9');
        engine.drawMesh('torus', cx, 1.25, cz - 0.1, 1.75, 1.75, 1.75, '#f0f5f7', { rx: Math.PI / 2 });
        engine.drawMesh('box', cx, 0.65, cz + 0.75, 0.85, 0.16, 1.7, '#8db4c7');
        break;
      case 'op_table':
        engine.drawMesh('cylinder', cx, 0.35, cz, 0.45, 0.70, 0.45, '#6a828f');
        engine.drawMesh('box', cx, 0.78, cz, w * 0.86, 0.16, d * 0.68, '#d4ece6');
        // Twin floating surgical lamps
        engine.drawMesh('cylinder', cx - 0.55, 2.35, cz, 0.95, 0.14, 0.95, '#e8f7f3', { emissive: '#58b8a0' });
        engine.drawMesh('cylinder', cx + 0.65, 2.35, cz, 0.75, 0.14, 0.75, '#e8f7f3', { emissive: '#58b8a0' });
        break;
      case 'monitor':
      case 'keypad':
        engine.drawMesh('box', cx, 0.62, cz, w, 1.24, d * 0.55, '#1d3240');
        engine.drawMesh('box', cx, 0.96, cz + d * 0.30, w * 0.82, 0.42, 0.08, p.accent || '#347fd1', { emissive: p.accent || '#194f8a' });
        break;
      case 'shelf':
        engine.drawMesh('box', cx, 0.92, cz, w, 1.84, d, '#cbd9e0');
        engine.drawMesh('box', cx - w * 0.25, 1.15, cz + d * 0.45, w * 0.22, 0.25, 0.16, '#22a885');
        engine.drawMesh('box', cx + w * 0.15, 0.75, cz + d * 0.45, w * 0.22, 0.25, 0.16, '#d99b26');
        break;
      case 'column':
        engine.drawMesh('box', cx, WALL_H * 0.55, cz, w, WALL_H * 1.1, d, '#dce6ec');
        break;
      case 'kiosk':
        engine.drawMesh('box', cx, 0.75, cz, w, 1.5, d, '#1c3544');
        engine.drawMesh('box', cx, 1.05, cz + d * 0.51, w * 0.76, 0.5, 0.06, '#35cea3', { emissive: '#1a8566' });
        break;
      case 'fountain': {
        engine.drawMesh('cylinder', cx, 0.26, cz, w, 0.52, d, '#b5c8d1');
        engine.drawMesh('cylinder', cx, 0.46, cz, w * 0.82, 0.22, d * 0.82, '#4ba8cc', { emissive: '#164d66' });
        const sp = 0.25 + Math.sin(animTime * 6) * 0.08;
        engine.drawMesh('sphere', cx, 0.72 + sp * 0.5, cz, 0.28, 0.36 + sp, 0.28, '#bfefff', { emissive: '#3a90b5', opacity: 0.8 });
        break;
      }
      case 'tree':
      case 'plant': {
        const trunkH = p.type === 'tree' ? 1.05 : 0.42;
        engine.drawMesh('cylinder', cx, trunkH / 2, cz, p.type === 'tree' ? 0.28 : 0.24, trunkH, p.type === 'tree' ? 0.28 : 0.24, '#7a5638');
        const sway = Math.sin(animTime * 1.8 + cx) * 0.06;
        engine.drawMesh('sphere', cx + sway, trunkH + (p.type === 'tree' ? 0.72 : 0.38), cz, w * 0.96, p.type === 'tree' ? 1.3 : 0.72, d * 0.96, '#3fa663');
        break;
      }
      case 'playrug':
        engine.drawMesh('plane', cx, 0.03, cz, w, 1, d, '#f2c15c', { opacity: 0.55 });
        break;
      case 'board':
        engine.drawMesh('box', cx, 0.82, cz, w, 1.35, 0.22, '#f0d8a8');
        ['#22a885', '#d99b26', '#347fd1', '#d94d4d'].forEach((c, i) => {
          engine.drawMesh('box', cx - 0.72 + i * 0.48, 0.86, cz + 0.14, 0.34, 0.34, 0.06, c, { emissive: c });
        });
        break;
      case 'table_rd':
        engine.drawMesh('cylinder', cx, 0.38, cz, 0.25, 0.76, 0.25, '#5f7785');
        engine.drawMesh('cylinder', cx, 0.78, cz, w, 0.12, d, '#eaf1f5');
        break;
      case 'metro_sign':
        // Iconic 3D Metro Madrid L3 entrance pylon!
        engine.drawMesh('cylinder', cx, 1.4, cz, 0.16, 2.8, 0.16, '#2f3d47');
        engine.drawMesh('box', cx, 2.85, cz, 1.75, 1.25, 0.18, '#1b2b36', { tex: 'metro', emissive: '#1e1014' });
        break;
    }
  }

  function renderWorldLabels() {
    const used = new Set();
    const putTag = (id, wx, wy, wz, text, cls) => {
      used.add(id);
      const pt = engine.projectToScreen(wx, wy, wz);
      let el = activeLabels.get(id);
      if (!pt || pt.x < -80 || pt.x > engine.width + 80 || pt.y < -40 || pt.y > engine.height + 40) {
        if (el) el.style.opacity = '0';
        return;
      }
      if (!el) {
        el = document.createElement('div');
        labelsLayer.appendChild(el);
        activeLabels.set(id, el);
      }
      el.className = `world-tag ${cls}`;
      el.textContent = text;
      el.style.left = `${pt.x}px`;
      el.style.top = `${pt.y}px`;
      el.style.opacity = pt.z > 32 ? '0.45' : '1';
    };

    if (state.phase === 'playing' && !modalOpen) {
      // NPC floating name/chat bubbles
      for (const n of HOSPITAL_NPCS) {
        const [nx, nz] = to3D(n.x, n.y);
        const isNear = state.nearestTarget && state.nearestTarget.type === 'npc' && state.nearestTarget.item.id === n.id;
        const talked = state.talkedNpcs.has(n.id);
        const label = isNear ? `💬 Hablar con ${n.name}` : (talked ? `✓ ${n.name.split(' ')[1] || n.name}` : `💬 ${n.name}`);
        putTag(`npc_${n.id}`, nx, 2.38, nz, label, isNear ? 'active-prompt' : `npc-tag${talked ? ' talked' : ''}`);
      }

      // POI floating prompts
      for (const p of POIS) {
        const [px, pz] = to3D(p.x, p.y);
        const isNear = state.nearestTarget && state.nearestTarget.type === 'poi' && state.nearestTarget.item.id === p.id;
        const solved = state.solvedPois.has(p.id) || state.readClues.has(p.id);
        if (isNear || !solved || p.kind === 'exit') {
          const distToBaby = Math.hypot(state.player.x - p.x, state.player.y - p.y);
          if (distToBaby < 520 || p.kind === 'exit') {
            const label = isNear ? `🔍 ${p.prompt}` : (solved ? `✓ ${p.label}` : `• ${p.label}`);
            putTag(`poi_${p.id}`, px, 1.85, pz, label, isNear ? 'active-prompt' : 'poi-tag');
          }
        }
      }
    }

    for (const [id, el] of activeLabels.entries()) {
      if (!used.has(id)) {
        el.remove();
        activeLabels.delete(id);
      }
    }
  }

  function render3D() {
    if (!engine) return;
    const bg = dayMode ? '#c8dae5' : '#0b1822';
    const amb = dayMode ? '#b2c0c8' : '#3a4f5e';
    const fogNear = camMode === 'maquette' ? 38 : 19;
    const fogFar = camMode === 'maquette' ? 92 : 52;

    let target, eye;
    if (state.phase === 'title') {
      const a = animTime * 0.16;
      target = [26, 0.5, 16];
      eye = [26 + Math.cos(a) * 28, 22, 16 + Math.sin(a) * 24];
    } else {
      const [px, pz] = to3D(state.player.x, state.player.y);
      target = [px, 0.85, pz];
      const horiz = Math.cos(camPitch) * camDist;
      const elev = Math.sin(camPitch) * camDist;
      eye = [
        px + Math.sin(camYaw) * horiz,
        0.85 + elev,
        pz + Math.cos(camYaw) * horiz
      ];
    }

    engine.beginFrame(eye, target, camMode === 'maquette' ? 44 : 52, bg, amb, fogNear, fogFar);

    // Base ground slab
    engine.drawMesh('plane', 28, -0.04, 18, 86, 1, 66, dayMode ? '#b4c6d1' : '#09131c');

    // Room floors
    for (const r of ROOMS) {
      const cx = (r.x + r.w / 2) * S;
      const cz = (r.y + r.h / 2) * S;
      const w = r.w * S;
      const d = r.h * S;
      const texName = r.floor === 'glass' ? 'tile' : (engine.textures[r.floor] ? r.floor : 'tile');
      const tint = r.floor === 'glass' ? '#d4ecf7' : '#ffffff';
      engine.drawMesh('plane', cx, 0, cz, w, 1, d, tint, { tex: texName, uvX: w / 2.6, uvY: d / 2.6 });
    }

    // 3D Walls with real wing accent top strips
    for (const w of WALL_SEGMENTS) {
      const cx = w.x * S, cz = w.y * S;
      const sw = w.w * S, sd = w.h * S;
      if (w.glass) {
        engine.drawMesh('box', cx, WALL_H * 0.45, cz, sw, WALL_H * 0.9, sd, '#b8e0f2', { opacity: 0.45 });
        engine.drawMesh('box', cx, WALL_H * 0.92, cz, sw + 0.04, 0.12, sd + 0.04, w.accent);
      } else {
        engine.drawMesh('box', cx, WALL_H / 2, cz, sw, WALL_H, sd, dayMode ? '#e8eef2' : '#254052');
        engine.drawMesh('box', cx, WALL_H + 0.06, cz, sw + 0.05, 0.12, sd + 0.05, w.accent);
      }
    }

    // 3D Sliding security doors
    const keyColors = { verde: '#22a885', blanca: '#edf4f7', mostaza: '#d99b26', azul: '#347fd1', codigo: '#38f0ba' };
    for (const d of DOORS) {
      const cx = (d.x + d.w / 2) * S;
      const cz = (d.y + d.h / 2) * S;
      const col = d.reqKey ? (keyColors[d.reqKey] || '#d94d4d') : '#6ca6b8';
      const closed = 1 - d.animOpen;
      if (closed > 0.04) {
        if (d.orientation === 'h') {
          const span = (d.w * S) * closed;
          engine.drawMesh('box', cx, WALL_H * 0.48, cz, span, WALL_H * 0.96, 0.24, col, { opacity: d.open ? 0.5 : 0.95, emissive: d.open ? '#000000' : '#221414' });
        } else {
          const span = (d.h * S) * closed;
          engine.drawMesh('box', cx, WALL_H * 0.48, cz, 0.24, WALL_H * 0.96, span, col, { opacity: d.open ? 0.5 : 0.95, emissive: d.open ? '#000000' : '#221414' });
        }
      }
    }

    // 3D Props
    for (const p of PROPS) drawProp3D(p);

    // Floating glowing rings for POIs
    for (const p of POIS) {
      const [px, pz] = to3D(p.x, p.y);
      const solved = state.solvedPois.has(p.id) || state.readClues.has(p.id);
      const col = p.kind === 'exit' ? '#347fd1' : solved ? '#22a885' : '#f0b44b';
      const pulse = 0.72 + Math.sin(animTime * 4) * 0.14;
      engine.drawMesh('torus', px, 0.14, pz, 0.95 * pulse, 0.2, 0.95 * pulse, col, { emissive: col, opacity: 0.75 });
    }

    // NPCs
    for (const n of HOSPITAL_NPCS) {
      const isNear = state.nearestTarget && state.nearestTarget.type === 'npc' && state.nearestTarget.item.id === n.id;
      drawNpc(n, isNear);
    }

    // Our newborn baby hero!
    const [bx, bz] = to3D(state.player.x, state.player.y);
    drawBaby(bx, bz, state.player.angle, state.player.walkPhase, state.player.moving, state.player.waveTimer);

    // 3D Overhead Doorway Signage (authentic Hospital 12 de Octubre wing plaques)
    const signDefs = [
      { id: 'urg',   x: 480,  y: 450, rot: 0,           text: 'URGENCIAS',     col: '#d94d4d' },
      { id: 'pas',   x: 710,  y: 540, rot: Math.PI / 2, text: 'EJE A–E',       col: '#22a885' },
      { id: 'modb',  x: 950,  y: 450, rot: 0,           text: 'MÓD. B · RX',   col: '#22a885' },
      { id: 'modc',  x: 1420, y: 450, rot: 0,           text: 'FARMACIA · C',  col: '#22a885' },
      { id: 'modd',  x: 1920, y: 450, rot: 0,           text: 'UCI · MÓD. D',  col: '#22a885' },
      { id: 'jard',  x: 950,  y: 630, rot: 0,           text: 'JARDÍN',        col: '#41b56e' },
      { id: 'pasr',  x: 1380, y: 630, rot: 0,           text: 'PASARELA CAA',  col: '#d99b26' },
      { id: 'mode',  x: 1920, y: 630, rot: 0,           text: 'PEDIATRÍA · E', col: '#22a885' },
      { id: 'azul',  x: 710,  y: 1110,rot: Math.PI / 2, text: 'ED. AZUL',      col: '#347fd1' },
      { id: 'exit',  x: 250,  y: 1080,rot: Math.PI / 2, text: 'SALIDA L3',     col: '#347fd1' }
    ];
    for (const sg of signDefs) {
      const tex = engine.getSignTexture(sg.id, sg.text, sg.col);
      const sx = sg.x * S, sz = sg.y * S;
      engine.drawMesh('cylinder', sx, WALL_H + 0.30, sz, 0.08, 0.56, 0.08, '#4a6575');
      engine.drawMesh('box', sx, WALL_H + 0.62, sz, 2.25, 0.56, 0.14, '#ffffff', { ry: sg.rot, tex, emissive: '#101c24' });
    }

    // 3D Hospital Details: IV poles next to beds in Urgencias & Quirófanos
    const ivSpots = [
      [398, 146], [398, 226], [398, 306], [2025, 152], [2025, 252]
    ];
    for (const [ix, iy] of ivSpots) {
      const [px, pz] = to3D(ix, iy);
      engine.drawMesh('cylinder', px, 0.72, pz, 0.05, 1.44, 0.05, '#b8cad4');
      engine.drawMesh('cylinder', px, 0.04, pz, 0.28, 0.06, 0.28, '#536c7a');
      engine.drawMesh('box', px + 0.10, 1.24, pz, 0.12, 0.22, 0.08, '#c6eef7', { opacity: 0.85, emissive: '#22596e' });
    }

    // Spinning colorful crib mobile above Materno-Infantil cribs
    const [mx, mz] = to3D(1751, 761);
    const mRot = animTime * 1.1;
    engine.drawMesh('cylinder', mx, 1.35, mz, 0.05, 0.9, 0.05, '#ffffff');
    ['#22a885', '#f0b44b', '#347fd1', '#eb8aa8'].forEach((c, i) => {
      const a = mRot + (i * Math.PI) / 2;
      engine.drawMesh('sphere', mx + Math.cos(a) * 0.36, 1.65 + Math.sin(animTime * 2 + i) * 0.05, mz + Math.sin(a) * 0.36, 0.14, 0.14, 0.14, c, { emissive: c });
    });

    // Stylized 3D SAMUR/Ambulance parked outside Urgencias (north side)
    const [ax, az] = to3D(480, 32);
    engine.drawMesh('box', ax, 0.72, az, 3.6, 1.45, 1.55, '#f2f5f7');
    engine.drawMesh('box', ax, 0.62, az, 3.64, 0.24, 1.58, '#e3c022');
    engine.drawMesh('box', ax + 1.15, 0.92, az, 0.95, 0.56, 1.46, '#233b4d');
    const flashBlue = Math.sin(animTime * 10) > 0;
    engine.drawMesh('box', ax + 0.55, 1.52, az - 0.35, 0.30, 0.16, 0.30, flashBlue ? '#3489eb' : '#d94d4d', { emissive: flashBlue ? '#2f82e6' : '#e03e3e' });
    engine.drawMesh('box', ax + 0.55, 1.52, az + 0.35, 0.30, 0.16, 0.30, flashBlue ? '#d94d4d' : '#3489eb', { emissive: flashBlue ? '#e03e3e' : '#2f82e6' });

    // Golden morning sunlight shaft over Metro L3 plaza when exit is unlocked!
    if (state.exitUnlocked) {
      const [sx, sz] = to3D(160, 1090);
      engine.drawMesh('cylinder', sx, 2.2, sz, 4.4, 4.4, 4.4, '#ffe194', { opacity: 0.22, emissive: '#ffce63', depthWrite: false });
    }

    // Subtle 3D Guide Arrow hovering near the baby's feet pointing to active objective
    if (state.phase === 'playing' && guideEnabled && !modalOpen) {
      const goal = getActiveGoalPoint();
      const dx = goal.x - state.player.x;
      const dy = goal.y - state.player.y;
      if (Math.hypot(dx, dy) > 95) {
        const gAng = Math.atan2(dy, dx);
        const gx = bx + Math.cos(gAng) * 0.95;
        const gz = bz + Math.sin(gAng) * 0.95;
        const yawG = Math.atan2(Math.cos(gAng), Math.sin(gAng));
        const gPulse = 0.05 + Math.sin(animTime * 5) * 0.03;
        engine.drawMesh('box', gx, 0.16 + gPulse, gz, 0.18, 0.06, 0.42, goal.color, { ry: yawG, emissive: goal.color, opacity: 0.88 });
        engine.drawMesh('sphere', gx + Math.cos(gAng) * 0.20, 0.16 + gPulse, gz + Math.sin(gAng) * 0.20, 0.22, 0.09, 0.22, goal.color, { emissive: goal.color, opacity: 0.95 });
      }
    }

    // 3D Sparkle / Heart particles
    for (const pt of particles) {
      const t = pt.life / pt.maxLife;
      const op = Math.max(0, 1 - t);
      const sc = pt.size * (1 + t * 0.5);
      engine.drawMesh('sphere', pt.x, pt.y, pt.z, sc, sc, sc, pt.color, { emissive: pt.color, opacity: op, depthWrite: false });
    }

    renderWorldLabels();
  }

  // Minimap overview
  function drawMinimap() {
    const mw = miniCanvas.width, mh = miniCanvas.height;
    const scale = Math.min((mw - 40) / WORLD_W, (mh - 40) / WORLD_H);
    const ox = (mw - WORLD_W * scale) / 2;
    const oy = (mh - WORLD_H * scale) / 2;
    miniCtx.fillStyle = '#09141d';
    miniCtx.fillRect(0, 0, mw, mh);

    miniCtx.save();
    miniCtx.translate(ox, oy);
    miniCtx.scale(scale, scale);

    const labels = {
      salida_plaza: ['Metro L3', 'Av. Córdoba'], pasarela: ['Pasarela', '15 m'], galeria: ['Galería Sur'],
      caa: ['Centro Act. Ambulatorias'], azul: ['Edificio Azul · Salida'], materno: ['Materno-Infantil'],
      quirofano: ['Quirófanos y UCI'], farmacia: ['Farmacia'], radiologia: ['Radiodiagnóstico'],
      urgencias: ['Urgencias'], vestibulo: ['Vestíbulo Principal'], pasillo: ['Pasillo Central A–E'], jardin: ['Jardín Terapéutico']
    };

    for (const r of ROOMS) {
      const wing = WING_COLORS[r.wing] || WING_COLORS.green;
      miniCtx.fillStyle = state.visitedRooms.has(r.id) ? wing.soft : 'rgba(255,255,255,0.03)';
      miniCtx.strokeStyle = wing.main;
      miniCtx.lineWidth = 4;
      miniCtx.fillRect(r.x, r.y, r.w, r.h);
      miniCtx.strokeRect(r.x, r.y, r.w, r.h);

      const lines = labels[r.id] || [r.name];
      const ly = (r.id === 'pasillo' || r.id === 'galeria') ? r.y + r.h / 2 - 10 : (r.id === 'pasarela' || r.id === 'salida_plaza') ? r.y + r.h / 2 - 14 : r.y + 38;
      miniCtx.textAlign = 'center';
      miniCtx.textBaseline = 'middle';
      miniCtx.fillStyle = '#e5f0f5';
      miniCtx.font = r.w < 200 ? '700 18px "Space Grotesk", sans-serif' : '700 21px "Space Grotesk", sans-serif';
      lines.forEach((ln, i) => miniCtx.fillText(ln, r.x + r.w / 2, ly + i * 22));
    }

    for (const d of DOORS) {
      miniCtx.fillStyle = d.open ? '#22a885' : '#d94d4d';
      miniCtx.fillRect(d.x - 4, d.y - 4, d.w + 8, d.h + 8);
    }
    for (const p of POIS) {
      const done = state.solvedPois.has(p.id) || state.readClues.has(p.id);
      miniCtx.fillStyle = p.kind === 'exit' ? '#347fd1' : done ? '#22a885' : '#f0b44b';
      miniCtx.beginPath(); miniCtx.arc(p.x, p.y, 15, 0, Math.PI * 2); miniCtx.fill();
    }
    for (const n of HOSPITAL_NPCS) {
      miniCtx.fillStyle = '#e8927c';
      miniCtx.strokeStyle = '#09141d'; miniCtx.lineWidth = 3;
      miniCtx.beginPath(); miniCtx.arc(n.x, n.y, 12, 0, Math.PI * 2); miniCtx.fill(); miniCtx.stroke();
    }
    miniCtx.fillStyle = '#ffffff';
    miniCtx.strokeStyle = '#62b6ea'; miniCtx.lineWidth = 6;
    miniCtx.beginPath(); miniCtx.arc(state.player.x, state.player.y, 20, 0, Math.PI * 2); miniCtx.fill(); miniCtx.stroke();
    miniCtx.restore();
  }

  function frame(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    render3D();
    requestAnimationFrame(frame);
  }

  resetState();
  refreshBestTimeBadge();
  requestAnimationFrame(frame);
})();
