/* ==========================================================================
   Interactive Escape Room Puzzles & Hospital Clues
   Every puzzle provides real tactile feedback, optional hints, and clean
   cleanup hooks for animation frames when modals close.
   ========================================================================== */

(function () {
  let activeCleanup = null;

  function setCleanup(fn) {
    if (typeof activeCleanup === 'function') {
      try { activeCleanup(); } catch (_) {}
    }
    activeCleanup = fn;
  }

  function clearCleanup() {
    if (typeof activeCleanup === 'function') {
      try { activeCleanup(); } catch (_) {}
    }
    activeCleanup = null;
  }

  function roman(i) {
    return ['I', 'II', 'III', 'IV'][i] || String(i + 1);
  }

  function openPoiModal(poi, api) {
    const modal = document.getElementById('interaction-modal');
    const tag = document.getElementById('modal-room-tag');
    const title = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    const footer = document.getElementById('modal-footer');
    const room = ROOMS.find(r => r.id === poi.roomId);

    tag.textContent = room ? `${room.code} · ${room.name.toUpperCase()}` : poi.roomId.toUpperCase();
    title.textContent = poi.label;
    body.innerHTML = '';
    footer.innerHTML = '';
    clearCleanup();

    modal.classList.remove('hidden');
    window.hospitalAudio.interact();

    const closeBtn = () => {
      const b = document.createElement('button');
      b.className = 'btn-ghost';
      b.type = 'button';
      b.textContent = 'Cerrar';
      b.onclick = () => api.closeModal();
      return b;
    };

    const hintBtn = (text) => {
      const b = document.createElement('button');
      b.className = 'btn-ghost';
      b.type = 'button';
      b.textContent = 'Ver pista';
      b.onclick = () => {
        let el = body.querySelector('.hint-box');
        if (!el) {
          el = document.createElement('div');
          el.className = 'puzzle-status info hint-box';
          body.appendChild(el);
        }
        el.textContent = `Pista: ${text}`;
        window.hospitalAudio.interact();
      };
      return b;
    };

    const solvedAlready = api.state.solvedPois.has(poi.id);

    switch (poi.puzzleType) {
      case 'note_intro': {
        body.innerHTML = `
          <div class="clue-paper">
            <div class="paper-head">Parte de Guardia · Planta Baja · Módulo A</div>
            <p><strong>Aviso de Protocolo Nocturno:</strong> El corte eléctrico ha cerrado automáticamente las puertas de seguridad entre edificios del Hospital 12 de Octubre.</p>
            <p>Para salir por el <strong>Edificio Azul hacia Avda. de Córdoba / Metro L3</strong>, necesitas:</p>
            <p>1. Conseguir las tarjetas de acceso en cadena: <strong>Verde → Blanca → Mostaza → Azul</strong>.<br>
               2. Anotar las <strong>4 cifras del código de evacuación (I · II · III · IV)</strong> repartidas por Urgencias, Radiodiagnóstico, Quirófanos/UCI y el CAA.</p>
            <p><em>Primera parada:</em> entra en <strong>Urgencias Generales</strong> (al norte de este vestíbulo) y revisa el Monitor de Triaje.</p>
          </div>
        `;
        api.recordClue(poi.id, 'Parte de Guardia (Admisión)', 'Ruta: Urgencias (Verde + I) → Mód. B (II) y Mód. C (Blanca) → Mód. D (III) y Mód. E (Mostaza) → CAA (Azul + IV) → Salida Ed. Azul.');
        footer.appendChild(closeBtn());
        break;
      }

      case 'note_1973': {
        body.innerHTML = `
          <div class="clue-paper">
            <div class="paper-head">Archivo Histórico · Comunidad de Madrid</div>
            <p>El <strong>Hospital Universitario 12 de Octubre</strong> abrió su emblemática Residencia General en <strong>1973</strong> junto a la Avenida de Córdoba. En 2024 culminó el traslado al nuevo Edificio Técnico y de Hospitalización, organizado en cinco grandes módulos (A–E) conectados por pasarelas acristaladas de 15 metros con el Centro de Actividades Ambulatorias.</p>
            <p>El <em>Edificio Azul</em> (antiguo Materno-Infantil) sigue siendo la referencia directa junto a la boca de <strong>Metro Hospital 12 de Octubre (Línea 3)</strong>.</p>
          </div>
        `;
        api.recordClue(poi.id, 'Historia del 12 de Octubre', 'Inaugurado en 1973. El nuevo bloque agrupa los módulos A–E y conecta con el CAA Mostaza y el Edificio Azul.');
        footer.appendChild(closeBtn());
        break;
      }

      case 'note_celador': {
        const firstTime = !api.state.coffeeBoost;
        body.innerHTML = `
          <div class="clue-paper">
            <div class="paper-head">Nota en el Jardín Terapéutico</div>
            <p><em>«Si te has quedado encerrado con el relevo de noche, tómate un sorbo de este café caliente de la cafetería. En Radiodiagnóstico (Módulo B) el negatoscopio guarda una cifra bajo <strong>luz UV y alto contraste</strong>. En Farmacia (Módulo C), revisa bien las etiquetas de la receta antes de llenar los viales.»</em></p>
            <p>— Juan, celador del turno de noche.</p>
          </div>
          <div class="puzzle-status ok">${firstTime ? 'Has tomado un café caliente: +18% de velocidad al caminar.' : 'Ya te has tomado el café. El jardín huele a lluvia fresca sobre Madrid.'}</div>
        `;
        if (firstTime) {
          api.state.coffeeBoost = true;
          api.toast('¡Café de guardia! +18% velocidad al caminar', 'success');
          window.hospitalAudio.keycard();
        }
        api.recordClue(poi.id, 'Nota del Celador (Jardín)', 'En Radiodiagnóstico ajusta Luz UV y Contraste para revelar la cifra II. En Farmacia sigue las dosis exactas de la receta.');
        footer.appendChild(closeBtn());
        break;
      }

      case 'note_campus': {
        body.innerHTML = `
          <div class="clue-paper">
            <div class="paper-head">Directorio de Campus · Edificio Mostaza</div>
            <p><strong>Código de colores oficial del campus:</strong></p>
            <p>• <strong>Verde:</strong> Nuevo Hospital 12 de Octubre (Mód. A–E)<br>
               • <strong>Mostaza:</strong> Centro de Actividades Ambulatorias (CAA)<br>
               • <strong>Azul:</strong> Antiguo Materno-Infantil (Salida Metro L3 / Cercanías C-5 «Doce de Octubre»)</p>
            <p>Cruza la <strong>Galería Sur</strong> hacia el oeste en cuanto tengas la Tarjeta Azul y el cuarto dígito.</p>
          </div>
        `;
        api.recordClue(poi.id, 'Directorio CAA', 'Salida inmediata al oeste por la Galería Sur hacia el Edificio Azul y Metro Línea 3.');
        footer.appendChild(closeBtn());
        break;
      }

      case 'triage': {
        if (solvedAlready) {
          const d = api.state.codeDigits[0];
          body.innerHTML = `
            <p>El protocolo de triaje ya está validado y la puerta al <strong>Pasillo Central (Eje A–E)</strong> permanece abierta.</p>
            <div class="puzzle-status ok">Tarjeta <strong>Verde</strong> obtenida · Cifra <strong>I = ${d}</strong> registrada en tu cuaderno.</div>
          `;
          footer.appendChild(closeBtn());
          return;
        }
        const cases = [
          { id: 'v', color: '#2ea85d', name: 'Esguince leve de tobillo', sub: 'Constantes estables · Prioridad no urgente (Verde)', rank: 4 },
          { id: 'r', color: '#d94d4d', name: 'Parada cardiorrespiratoria', sub: 'Riesgo vital inmediato · Resucitación (Rojo)', rank: 1 },
          { id: 'a', color: '#e3c037', name: 'Fiebre alta con deshidratación', sub: 'Urgente · Valoración en 60 min (Amarillo)', rank: 3 },
          { id: 'n', color: '#e37e2d', name: 'Dolor torácico agudo', sub: 'Emergencia · Atención en 10 min (Naranja)', rank: 2 }
        ];
        let picked = [];

        body.innerHTML = `
          <p>Para liberar la <strong>Tarjeta Verde</strong> y acceder al Pasillo Central, ordena estos 4 pacientes según la prioridad clínica del <strong>Triaje Manchester</strong> (del más urgente al menos urgente).</p>
          <div class="triage-grid" id="triage-grid"></div>
          <div id="triage-msg"></div>
        `;

        const grid = body.querySelector('#triage-grid');
        const msg = body.querySelector('#triage-msg');

        const render = () => {
          grid.innerHTML = '';
          cases.forEach(c => {
            const idx = picked.indexOf(c.id);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'triage-card' + (idx !== -1 ? ' selected' : '');
            btn.innerHTML = `
              <span class="triage-swatch" style="background:${c.color}"></span>
              <span class="triage-info">
                <strong>${c.name}</strong>
                <span>${c.sub}</span>
              </span>
              <span class="triage-order-pill">${idx !== -1 ? idx + 1 : '·'}</span>
            `;
            btn.onclick = () => {
              if (idx !== -1) {
                picked = picked.slice(0, idx);
                window.hospitalAudio.interact();
                render();
                return;
              }
              picked.push(c.id);
              window.hospitalAudio.keypad(picked.length);
              render();
              if (picked.length === 4) {
                const ok = picked.every((id, i) => cases.find(x => x.id === id).rank === i + 1);
                if (ok) {
                  const d = api.state.codeDigits[0];
                  api.solvePoi(poi, `¡Triaje correcto! Tarjeta Verde desbloqueada y cifra I = ${d}.`, 'Triaje Manchester (Urgencias)', `Prioridad correcta. Cifra I del código de evacuación: ${d}.`);
                  msg.innerHTML = `<div class="puzzle-status ok">¡Triaje correcto! Has obtenido la <strong>Tarjeta Verde</strong> (abre el Pasillo Central) y la primera cifra del código: <strong>I = ${d}</strong>.</div>`;
                  Array.from(grid.querySelectorAll('button')).forEach(b => b.disabled = true);
                } else {
                  window.hospitalAudio.error();
                  msg.innerHTML = `<div class="puzzle-status err">El orden de prioridad no coincide con Manchester. Pulsa para reiniciar e inténtalo de nuevo.</div>`;
                  setTimeout(() => { picked = []; render(); }, 650);
                }
              }
            };
            grid.appendChild(btn);
          });
        };
        render();

        const resetBtn = document.createElement('button');
        resetBtn.className = 'btn-ghost';
        resetBtn.type = 'button';
        resetBtn.textContent = 'Reiniciar orden';
        resetBtn.onclick = () => { picked = []; msg.innerHTML = ''; render(); };
        footer.appendChild(hintBtn('Rojo (inmediato) → Naranja (muy urgente) → Amarillo (urgente) → Verde (estándar).'));
        footer.appendChild(resetBtn);
        footer.appendChild(closeBtn());
        break;
      }

      case 'xray': {
        const digit = api.state.codeDigits[1];
        if (solvedAlready) {
          body.innerHTML = `
            <p>Ya has revelado la placa del negatoscopio en Radiodiagnóstico.</p>
            <div class="puzzle-status ok">Cifra <strong>II = ${digit}</strong> registrada en tu cuaderno.</div>
          `;
          footer.appendChild(closeBtn());
          return;
        }
        body.innerHTML = `
          <p>Alguien marcó con tinta radiopaca una cifra sobre esta radiografía. Ajusta los controles de <strong>Contraste</strong> y <strong>Luz UV</strong> del negatoscopio para hacerla legible e introdúcela abajo.</p>
          <div class="xray-frame">
            <canvas id="xray-canvas" width="540" height="240"></canvas>
          </div>
          <div class="slider-row">
            <label for="xray-contrast">CONTRASTE</label>
            <input id="xray-contrast" type="range" min="0" max="100" value="22">
          </div>
          <div class="slider-row">
            <label for="xray-uv">LUZ UV</label>
            <input id="xray-uv" type="range" min="0" max="100" value="10">
          </div>
          <div class="digit-entry-row">
            <span class="mono-label">CIFRA II REVELADA:</span>
            <input id="xray-input" class="digit-input" type="text" inputmode="numeric" maxlength="1" placeholder="?" aria-label="Cifra II">
            <button id="xray-check" class="btn-primary" type="button">Confirmar</button>
          </div>
          <div id="xray-msg"></div>
        `;

        const canvas = body.querySelector('#xray-canvas');
        const ctx = canvas.getContext('2d');
        const contrastEl = body.querySelector('#xray-contrast');
        const uvEl = body.querySelector('#xray-uv');
        const inputEl = body.querySelector('#xray-input');
        const msgEl = body.querySelector('#xray-msg');

        const drawXray = () => {
          const c = Number(contrastEl.value) / 100;
          const u = Number(uvEl.value) / 100;

          // Base radiograph film background
          const bg = ctx.createRadialGradient(270, 120, 20, 270, 120, 320);
          bg.addColorStop(0, `rgb(${Math.round(18 + c * 28)}, ${Math.round(28 + c * 32 + u * 26)}, ${Math.round(38 + c * 28 + u * 54)})`);
          bg.addColorStop(1, '#050b11');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, 540, 240);

          // Film border notches
          ctx.strokeStyle = `rgba(180, 215, 235, ${0.18 + c * 0.25})`;
          ctx.lineWidth = 2;
          ctx.strokeRect(12, 12, 516, 216);

          // Stylized ribcage silhouette
          ctx.save();
          ctx.translate(270, 125);
          ctx.strokeStyle = `rgba(215, 238, 250, ${0.18 + c * 0.55})`;
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          // Spine
          ctx.beginPath();
          ctx.moveTo(0, -92);
          ctx.lineTo(0, 92);
          ctx.stroke();
          // Ribs
          for (let i = 0; i < 6; i++) {
            const ry = -62 + i * 24;
            const rw = 66 + Math.sin((i / 5) * Math.PI) * 32;
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(-10, ry);
            ctx.quadraticCurveTo(-rw, ry - 4, -rw * 0.72, ry + 18);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(10, ry);
            ctx.quadraticCurveTo(rw, ry - 4, rw * 0.72, ry + 18);
            ctx.stroke();
          }
          // Clavicles
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(-8, -76);
          ctx.lineTo(-98, -68);
          ctx.moveTo(8, -76);
          ctx.lineTo(98, -68);
          ctx.stroke();
          ctx.restore();

          // Reveal hidden UV marker digit cleanly when sliders are elevated
          const reveal = Math.max(0, Math.min(1, (c - 0.32) * 1.4) * Math.min(1, (u - 0.35) * 1.55));
          if (reveal > 0.02) {
            ctx.save();
            ctx.fillStyle = `rgba(88, 247, 200, ${reveal * 0.96})`;
            ctx.font = '700 84px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.shadowColor = 'rgba(56, 232, 185, 0.85)';
            ctx.shadowBlur = 18 * reveal;
            ctx.fillText(String(digit), 270, 126);
            ctx.font = '600 13px "JetBrains Mono", monospace';
            ctx.shadowBlur = 0;
            ctx.fillStyle = `rgba(140, 255, 224, ${reveal * 0.88})`;
            ctx.fillText('MÓD. B · POSICIÓN II', 270, 198);
            ctx.restore();
          } else {
            // Subtle noise hint
            ctx.fillStyle = 'rgba(155, 190, 210, 0.25)';
            ctx.font = '500 11px "JetBrains Mono", monospace';
            ctx.fillText('RX-12O · TORAX AP · FILTRO INACTIVO', 24, 34);
          }

          // Metadata
          ctx.fillStyle = 'rgba(165, 205, 225, 0.55)';
          ctx.font = '600 11px "JetBrains Mono", monospace';
          ctx.fillText(`CONTRASTE ${contrastEl.value}%`, 26, 216);
          ctx.textAlign = 'right';
          ctx.fillText(`UV ${uvEl.value}%`, 514, 216);
          ctx.textAlign = 'left';
        };

        contrastEl.addEventListener('input', drawXray);
        uvEl.addEventListener('input', drawXray);
        drawXray();

        body.querySelector('#xray-check').onclick = () => {
          if (inputEl.value.trim() === String(digit)) {
            api.solvePoi(poi, `Cifra II = ${digit} registrada desde Radiodiagnóstico.`, 'Negatoscopio Rayos X (Mód. B)', `Marca radiopaca revelada bajo luz UV. Cifra II del código: ${digit}.`);
            msgEl.innerHTML = `<div class="puzzle-status ok">¡Exacto! Cifra <strong>II = ${digit}</strong> guardada en tu cuaderno.</div>`;
            inputEl.disabled = true;
            body.querySelector('#xray-check').disabled = true;
          } else {
            window.hospitalAudio.error();
            msgEl.innerHTML = `<div class="puzzle-status err">No coincide. Sube tanto el Contraste como la Luz UV por encima del 70% para ver la marca nítida.</div>`;
          }
        };

        footer.appendChild(hintBtn('Arrastra ambos reguladores (Contraste y Luz UV) hacia la derecha para revelar el número brillante.'));
        footer.appendChild(closeBtn());
        break;
      }

      case 'pharmacy': {
        if (solvedAlready) {
          body.innerHTML = `
            <p>La vitrina de Farmacia ya está abierta. Los accesos a <strong>Módulo D (Quirófanos y UCI)</strong> y <strong>Módulo E (Materno-Infantil)</strong> están desbloqueados.</p>
            <div class="puzzle-status ok">Tarjeta <strong>Blanca</strong> obtenida.</div>
          `;
          footer.appendChild(closeBtn());
          return;
        }
        const vials = [
          { code: 'B-12', name: 'Vitamina', color: '#22a885', target: 4, value: 1 },
          { code: 'O-2',  name: 'Oxígeno',  color: '#347fd1', target: 6, value: 2 },
          { code: 'K-4',  name: 'Potasio',  color: '#d99b26', target: 3, value: 1 }
        ];

        body.innerHTML = `
          <div class="rx-sheet">
            <strong>RECETA MAESTRA · MÓDULO C</strong><br>
            Prepara la mezcla exacta para desbloquear la Tarjeta Blanca:<br>
            • <strong>B-12</strong> = mitad de 8 ml &nbsp; | &nbsp; <strong>O-2</strong> = doble de K-4 &nbsp; | &nbsp; <strong>K-4</strong> = 3 ml
          </div>
          <div class="vials-grid" id="vials-grid"></div>
          <div id="pharma-msg"></div>
        `;
        const grid = body.querySelector('#vials-grid');
        const msgEl = body.querySelector('#pharma-msg');

        const renderVials = () => {
          grid.innerHTML = '';
          vials.forEach(v => {
            const card = document.createElement('div');
            card.className = 'vial-card';
            const pct = Math.min(100, (v.value / 8) * 100);
            card.innerHTML = `
              <span class="mono-label">${v.code} · ${v.name}</span>
              <div class="vial-tube">
                <div class="vial-liquid" style="height:${pct}%; background:${v.color}"></div>
              </div>
              <div class="vial-controls">
                <button type="button" class="v-minus" aria-label="Menos">−</button>
                <span class="mono-value">${v.value} ml</span>
                <button type="button" class="v-plus" aria-label="Más">+</button>
              </div>
            `;
            card.querySelector('.v-minus').onclick = () => {
              if (v.value > 0) { v.value--; window.hospitalAudio.keypad(v.value); renderVials(); }
            };
            card.querySelector('.v-plus').onclick = () => {
              if (v.value < 8) { v.value++; window.hospitalAudio.keypad(v.value); renderVials(); }
            };
            grid.appendChild(card);
          });
        };
        renderVials();

        const checkBtn = document.createElement('button');
        checkBtn.className = 'btn-primary';
        checkBtn.type = 'button';
        checkBtn.textContent = 'Comprobar dosis';
        checkBtn.onclick = () => {
          const ok = vials.every(v => v.value === v.target);
          if (ok) {
            api.solvePoi(poi, '¡Dosis exacta! Tarjeta Blanca obtenida (Mód. D y E abiertos).', 'Farmacia Hospitalaria (Mód. C)', 'Fórmula verificada (B-12: 4 ml, O-2: 6 ml, K-4: 3 ml). Tarjeta Blanca desbloqueada.');
            msgEl.innerHTML = `<div class="puzzle-status ok">¡Vitrina abierta! Has obtenido la <strong>Tarjeta Blanca</strong>: ya puedes entrar en <strong>Quirófanos/UCI (Mód. D)</strong> y <strong>Materno-Infantil (Mód. E)</strong>.</div>`;
            checkBtn.disabled = true;
          } else {
            window.hospitalAudio.error();
            msgEl.innerHTML = `<div class="puzzle-status err">Alguna dosis no coincide con la receta. Revisa las proporciones.</div>`;
          }
        };

        footer.appendChild(hintBtn('B-12 = 4 ml, K-4 = 3 ml y O-2 = 6 ml (el doble de K-4).'));
        footer.appendChild(checkBtn);
        footer.appendChild(closeBtn());
        break;
      }

      case 'ecg': {
        const digit = api.state.codeDigits[2];
        if (solvedAlready) {
          body.innerHTML = `
            <p>El monitor cardíaco de Quirófano está sincronizado y estable.</p>
            <div class="puzzle-status ok">Cifra <strong>III = ${digit}</strong> registrada en tu cuaderno.</div>
          `;
          footer.appendChild(closeBtn());
          return;
        }
        const targetFreq = 3;
        const targetAmp = 72;

        body.innerHTML = `
          <p>El monitor de la UCI se ha descalibrado durante el apagón. Ajusta <strong>Frecuencia</strong> y <strong>Amplitud</strong> hasta alinear tu onda verde con la referencia punteada y desbloquear la cifra.</p>
          <div class="ecg-frame">
            <canvas id="ecg-canvas" width="540" height="185"></canvas>
          </div>
          <div class="sync-meter"><div id="ecg-sync-fill" class="sync-fill"></div></div>
          <div class="slider-row">
            <label for="ecg-freq">FRECUENCIA</label>
            <input id="ecg-freq" type="range" min="1" max="5" step="0.1" value="1.5">
            <span id="ecg-freq-val" class="mono-value" style="min-width:38px;text-align:right">1.5</span>
          </div>
          <div class="slider-row">
            <label for="ecg-amp">AMPLITUD</label>
            <input id="ecg-amp" type="range" min="20" max="95" step="1" value="38">
            <span id="ecg-amp-val" class="mono-value" style="min-width:38px;text-align:right">38</span>
          </div>
          <div id="ecg-msg"></div>
        `;

        const canvas = body.querySelector('#ecg-canvas');
        const ctx = canvas.getContext('2d');
        const freqEl = body.querySelector('#ecg-freq');
        const ampEl = body.querySelector('#ecg-amp');
        const freqVal = body.querySelector('#ecg-freq-val');
        const ampVal = body.querySelector('#ecg-amp-val');
        const fillEl = body.querySelector('#ecg-sync-fill');
        const msgEl = body.querySelector('#ecg-msg');

        let raf = 0;
        let phase = 0;
        let holdFrames = 0;
        let done = false;

        const ecgShape = (t) => {
          const p = ((t % 1) + 1) % 1;
          if (p > 0.14 && p < 0.22) return -Math.sin(((p - 0.14) / 0.08) * Math.PI) * 0.2;
          if (p >= 0.30 && p < 0.33) return 0.22;
          if (p >= 0.33 && p < 0.38) return -1.0 * Math.sin(((p - 0.33) / 0.05) * Math.PI);
          if (p >= 0.38 && p < 0.42) return 0.42 * Math.sin(((p - 0.38) / 0.04) * Math.PI);
          if (p >= 0.56 && p < 0.72) return -Math.sin(((p - 0.56) / 0.16) * Math.PI) * 0.3;
          return 0;
        };

        const tick = () => {
          phase += 0.008;
          const f = Number(freqEl.value);
          const a = Number(ampEl.value);
          freqVal.textContent = f.toFixed(1);
          ampVal.textContent = String(a);

          ctx.fillStyle = '#061311';
          ctx.fillRect(0, 0, 540, 185);

          // Fine oscilloscope grid
          ctx.strokeStyle = 'rgba(34, 168, 133, 0.12)';
          ctx.lineWidth = 1;
          for (let x = 0; x < 540; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 185); ctx.stroke(); }
          for (let y = 0; y < 185; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(540, y); ctx.stroke(); }

          // Target dashed reference
          ctx.save();
          ctx.strokeStyle = 'rgba(240, 180, 75, 0.65)';
          ctx.setLineDash([6, 5]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let x = 0; x <= 540; x += 2) {
            const y = 104 + ecgShape((x / 540) * targetFreq + phase) * targetAmp;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.restore();

          // Player live ECG line
          ctx.save();
          ctx.strokeStyle = '#38f0ba';
          ctx.lineWidth = 2.6;
          ctx.shadowColor = 'rgba(56, 240, 186, 0.55)';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          for (let x = 0; x <= 540; x += 2) {
            const y = 104 + ecgShape((x / 540) * f + phase) * a;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.restore();

          const fErr = Math.abs(f - targetFreq) / 2.2;
          const aErr = Math.abs(a - targetAmp) / 55;
          const sync = Math.max(0, Math.min(100, Math.round((1 - (fErr * 0.62 + aErr * 0.38)) * 100)));
          fillEl.style.width = `${sync}%`;

          ctx.fillStyle = sync >= 88 ? '#6ff0c8' : '#f0b44b';
          ctx.font = '600 12px "JetBrains Mono", monospace';
          ctx.fillText(`SINCRONÍA: ${sync}%`, 16, 24);

          if (!done && sync >= 90) {
            holdFrames++;
            if (holdFrames >= 24) {
              done = true;
              freqEl.disabled = true;
              ampEl.disabled = true;
              api.solvePoi(poi, `¡Monitor estabilizado! Cifra III = ${digit}.`, 'Monitor ECG Quirófano (Mód. D)', `Onda cardíaca sincronizada. Cifra III del código: ${digit}.`);
              msgEl.innerHTML = `<div class="puzzle-status ok">¡Señal estable! Cifra <strong>III = ${digit}</strong> registrada en tu cuaderno.</div>`;
            }
          } else {
            holdFrames = Math.max(0, holdFrames - 1);
          }

          if (!done) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        setCleanup(() => cancelAnimationFrame(raf));

        footer.appendChild(hintBtn('Prueba con Frecuencia alrededor de 3.0 y Amplitud alrededor de 72.'));
        footer.appendChild(closeBtn());
        break;
      }

      case 'pediatric': {
        if (solvedAlready) {
          body.innerHTML = `
            <p>El panel sensorial de Materno-Infantil ha emitido tu pase hacia el <strong>Edificio Mostaza (CAA)</strong>.</p>
            <div class="puzzle-status ok">Tarjeta <strong>Mostaza</strong> obtenida.</div>
          `;
          footer.appendChild(closeBtn());
          return;
        }
        const seq = [0, 2, 1, 3];
        const pads = [
          { label: 'Estrella', sym: '★' },
          { label: 'Sol',      sym: '☀' },
          { label: 'Nube',     sym: '☁' },
          { label: 'Corazón',  sym: '♥' }
        ];
        let playerInput = [];
        let playing = false;

        body.innerHTML = `
          <p>En la sala sensorial del <strong>Módulo E (Materno-Infantil)</strong>, observa la secuencia luminosa de 4 símbolos y repítela para liberar la <strong>Tarjeta Mostaza</strong> (abre la pasarela de vidrio al CAA).</p>
          <div class="ped-grid" id="ped-grid">
            ${pads.map((p, i) => `<button type="button" class="ped-pad" data-pad="${i}"><span>${p.sym}</span><small>${p.label}</small></button>`).join('')}
          </div>
          <div id="ped-msg" class="puzzle-status info">Pulsa «Reproducir secuencia» para empezar.</div>
        `;

        const padEls = Array.from(body.querySelectorAll('.ped-pad'));
        const msgEl = body.querySelector('#ped-msg');

        const flash = (i, ms = 420) => new Promise(resolve => {
          padEls[i].classList.add('lit');
          window.hospitalAudio.padNote(i);
          setTimeout(() => {
            padEls[i].classList.remove('lit');
            setTimeout(resolve, 140);
          }, ms);
        });

        const playSeq = async () => {
          if (playing) return;
          playing = true;
          playerInput = [];
          msgEl.className = 'puzzle-status info';
          msgEl.textContent = 'Observa atentamente...';
          for (const s of seq) {
            await flash(s);
          }
          playing = false;
          msgEl.textContent = 'Tu turno: repite los 4 símbolos en orden.';
        };

        padEls.forEach((btn, i) => {
          btn.onclick = () => {
            if (playing) return;
            window.hospitalAudio.padNote(i);
            btn.classList.add('lit');
            setTimeout(() => btn.classList.remove('lit'), 180);
            playerInput.push(i);
            const pos = playerInput.length - 1;
            if (playerInput[pos] !== seq[pos]) {
              window.hospitalAudio.error();
              msgEl.className = 'puzzle-status err';
              msgEl.textContent = 'Secuencia incorrecta. Pulsa «Reproducir secuencia» para verla otra vez.';
              playerInput = [];
              return;
            }
            if (playerInput.length === seq.length) {
              api.solvePoi(poi, '¡Secuencia completada! Tarjeta Mostaza obtenida.', 'Materno-Infantil (Mód. E)', 'Panel sensorial desbloqueado. Tarjeta Mostaza conseguida para cruzar la pasarela al CAA.');
              msgEl.className = 'puzzle-status ok';
              msgEl.innerHTML = '¡Genial! Has obtenido la <strong>Tarjeta Mostaza</strong>. Ya puedes cruzar la <strong>Pasarela de Vidrio</strong> al Edificio Mostaza (CAA).';
              padEls.forEach(p => p.disabled = true);
            } else {
              msgEl.className = 'puzzle-status info';
              msgEl.textContent = `Bien (${playerInput.length}/4)...`;
            }
          };
        });

        const playBtn = document.createElement('button');
        playBtn.className = 'btn-primary';
        playBtn.type = 'button';
        playBtn.textContent = 'Reproducir secuencia';
        playBtn.onclick = playSeq;

        footer.appendChild(hintBtn('Orden de símbolos: Estrella (Verde) → Nube (Azul) → Sol (Mostaza) → Corazón (Rojo).'));
        footer.appendChild(playBtn);
        footer.appendChild(closeBtn());
        break;
      }

      case 'breakers': {
        const digit = api.state.codeDigits[3];
        if (solvedAlready) {
          body.innerHTML = `
            <p>El cuadro eléctrico del CAA suministra energía al <strong>Edificio Azul</strong>.</p>
            <div class="puzzle-status ok">Tarjeta <strong>Azul</strong> obtenida · Cifra <strong>IV = ${digit}</strong> registrada.</div>
          `;
          footer.appendChild(closeBtn());
          return;
        }
        // Start state: clicking switch 1 (idx 1) and switch 4 (idx 4) solves it cleanly!
        // Verify: all true [1,1,1,1,1] toggled by 1 -> [0,0,0,1,1], toggled by 4 -> [0,0,0,0,0]
        let state = [false, false, false, false, false];
        const names = ['C1', 'C2', 'C3', 'C4', 'C5'];

        body.innerHTML = `
          <p>Enciende los <strong>5 interruptores (LED verde)</strong> del Centro de Actividades Ambulatorias. Cada interruptor invierte su propio estado y el de sus vecinos inmediatos.</p>
          <div class="breaker-grid" id="breaker-grid"></div>
          <div id="breaker-msg" class="puzzle-status info">Enciende los 5 circuitos para activar el Edificio Azul.</div>
        `;
        const grid = body.querySelector('#breaker-grid');
        const msgEl = body.querySelector('#breaker-msg');

        const toggleIdx = (i) => {
          [i - 1, i, i + 1].forEach(k => {
            if (k >= 0 && k < state.length) state[k] = !state[k];
          });
        };

        const render = () => {
          grid.innerHTML = '';
          state.forEach((on, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'breaker-btn' + (on ? ' on' : '');
            btn.innerHTML = `<span class="led"></span><span>${names[i]}</span><small>${on ? 'ON' : 'OFF'}</small>`;
            btn.onclick = () => {
              toggleIdx(i);
              window.hospitalAudio.keypad(i + 2);
              render();
              if (state.every(Boolean)) {
                api.solvePoi(poi, `¡Energía restablecida! Tarjeta Azul y cifra IV = ${digit}.`, 'Cuadro Eléctrico CAA (Ed. Mostaza)', `Circuitos en verde. Tarjeta Azul obtenida y cifra IV del código: ${digit}.`);
                msgEl.className = 'puzzle-status ok';
                msgEl.innerHTML = `¡Todos los circuitos operativos! Has obtenido la <strong>Tarjeta Azul</strong> (abre la Galería Sur y el acceso directo al Edificio Azul) y la última cifra: <strong>IV = ${digit}</strong>.`;
                Array.from(grid.querySelectorAll('button')).forEach(b => b.disabled = true);
              }
            };
            grid.appendChild(btn);
          });
        };
        render();

        const resetBtn = document.createElement('button');
        resetBtn.className = 'btn-ghost';
        resetBtn.type = 'button';
        resetBtn.textContent = 'Reiniciar';
        resetBtn.onclick = () => { state = [false, false, false, false, false]; render(); };

        footer.appendChild(hintBtn('Pulsa únicamente C2 y C5 desde el estado inicial (todo apagado) — ¡encenderán los 5!'));
        footer.appendChild(resetBtn);
        footer.appendChild(closeBtn());
        break;
      }

      case 'exit_keypad': {
        const expected = api.state.codeDigits.join('');
        let entered = '';

        const knownCount = api.state.discoveredDigits.filter(Boolean).length;
        body.innerHTML = `
          <p>Terminal de evacuación hacia <strong>Avda. de Córdoba · Metro Hospital 12 de Octubre (L3)</strong>. Introduce las 4 cifras en orden (I · II · III · IV).</p>
          <div class="puzzle-status ${knownCount === 4 ? 'ok' : 'info'}">
            Cifras descubiertas: <strong>${[0,1,2,3].map(i => `${roman(i)}: ${api.state.discoveredDigits[i] ? api.state.codeDigits[i] : '?'}`).join(' · ')}</strong>
          </div>
          <div class="keypad-display" id="kp-display">
            <span class="kp-digit">–</span>
            <span class="kp-digit">–</span>
            <span class="kp-digit">–</span>
            <span class="kp-digit">–</span>
          </div>
          <div class="keypad-grid" id="kp-grid"></div>
          <div id="kp-msg"></div>
        `;
        const disp = body.querySelectorAll('.kp-digit');
        const kpGrid = body.querySelector('#kp-grid');
        const msgEl = body.querySelector('#kp-msg');

        const updateDisp = () => {
          disp.forEach((el, i) => {
            el.textContent = entered[i] !== undefined ? entered[i] : '–';
          });
        };

        const submitCode = () => {
          if (entered.length < 4) return;
          if (entered === expected) {
            api.triggerExitSuccess();
          } else {
            window.hospitalAudio.error();
            msgEl.innerHTML = `<div class="puzzle-status err">Código incorrecto. Revisa tu cuaderno de pistas (J) para confirmar el orden I–IV.</div>`;
            entered = '';
            setTimeout(updateDisp, 350);
          }
        };

        const keys = ['1','2','3','4','5','6','7','8','9','BORRAR','0','ABRIR'];
        keys.forEach(k => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'kp-btn' + (k === 'BORRAR' ? ' kp-action' : '') + (k === 'ABRIR' ? ' kp-action kp-ok' : '');
          btn.textContent = k;
          btn.onclick = () => {
            if (k === 'BORRAR') {
              entered = entered.slice(0, -1);
              window.hospitalAudio.interact();
              updateDisp();
            } else if (k === 'ABRIR') {
              submitCode();
            } else if (entered.length < 4) {
              entered += k;
              window.hospitalAudio.keypad(Number(k));
              updateDisp();
              if (entered.length === 4) {
                setTimeout(submitCode, 180);
              }
            }
          };
          kpGrid.appendChild(btn);
        });

        footer.appendChild(closeBtn());
        break;
      }
    }
  }

  window.HospitalPuzzles = { openPoiModal, clearCleanup };
})();
