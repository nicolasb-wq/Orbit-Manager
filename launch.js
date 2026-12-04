/* =========================================================================
   ORBIT MANAGER — launch.js
   Interaktive 2D-Start-, Flug-, Wiedereintritts- und Landungssimulation.
   Reines Canvas 2D, alle Effekte prozedural.
   ========================================================================= */

class LaunchSim {
  constructor(cfg) {
    this.canvas = cfg.canvas;
    this.ctx = this.canvas.getContext('2d');
    this.stats = cfg.stats;
    this.contract = cfg.contract || null;
    this.designName = cfg.designName || 'Rakete';
    this.payload = (this.contract && this.contract.payload) || 0;
    this.weather = cfg.weather || WEATHERS[0];
    this.options = cfg.options || {};
    this.onFinish = cfg.onFinish || function () {};
    this.autopilot = !!this.options.autopilot;

    this.dom = {
      prep: document.getElementById('launchPrep'),
      hud: document.getElementById('flightHud'),
      alt: document.getElementById('hudAlt'),
      speed: document.getElementById('hudSpeed'),
      vy: document.getElementById('hudVy'),
      dv: document.getElementById('hudDv'),
      g: document.getElementById('hudG'),
      time: document.getElementById('hudTime'),
      throttle: document.getElementById('hudThrottle'),
      throttleSlider: document.getElementById('throttleSlider'),
      mission: document.getElementById('hudMission'),
      objective: document.getElementById('hudObjective'),
      progress: document.getElementById('hudProgress'),
      stages: document.getElementById('hudStages'),
      log: document.getElementById('missionLogBox'),
      landing: document.getElementById('landingPrompt'),
      landingText: document.getElementById('landingText'),
      landingZone: document.getElementById('landingZone'),
      landingMarker: document.getElementById('landingMarker'),
      stageBtn: document.getElementById('btnStageSep')
    };

    this.mode = 'prep';           // prep | countdown | flight | phase | landing | over
    this.countdown = 4;
    this.clock = 0;
    this.dropped = [];
    this.particles = [];
    this.logs = [];
    this.flags = {
      goalReached: false,
      orbitReached: false,
      phaseDone: false,
      reentryStarted: false,
      chuteDeployed: false,
      landed: false,
      crashed: false,
      crewLost: false,
      defect: false,
      aborted: false
    };
    this.dvAtOrbit = 0;
    this.phaseQueue = [];
    this.phaseTimer = 0;
    this.landingPos = 0;
    this.landingDir = 1;
    this.landingZoneCenter = 0.55;
    this.landingZoneWidth = 0.22;
    this.landingResolved = false;

    this.stars = [];
    for (let i = 0; i < 160; i++) {
      this.stars.push({ x: Math.random(), y: Math.random() * 0.82, r: Math.random() * 1.4 + 0.3, a: Math.random() * 0.7 + 0.3 });
    }

    this.reset();
    this.bindInput();
    this.running = true;
    this.lastT = performance.now();
    this.frame = this.frame.bind(this);
    requestAnimationFrame(this.frame);
  }

  /* ------------------------------------------------------------------ */
  reset() {
    const stages = this.stats.stages.map(s => ({
      dryKg: s.dry * 1000,
      fuelKgMax: Math.max(0, s.usableFuel * 1000),
      thrustN: s.thrust * 1000,
      isp: Math.max(60, s.ispEff || 300),
      dv: s.dv,
      parts: s.parts || [],
      heightM: (s.parts || []).reduce((a, p) => a + (p.h || 0), 0),
      engines: s.engines,
      radial: s.radial
    }));
    let mass = this.payload * 1000;
    stages.forEach(s => { mass += s.dryKg + s.fuelKgMax; });
    this.ship = {
      stages,
      stageIdx: 0,
      fuel: stages.length ? stages[0].fuelKgMax : 0,
      mass: Math.max(50, mass),
      h: 0, x: 0, vx: 0, vy: 0,
      pitch: 0,
      throttle: 1,
      onPad: true,
      engineDead: false,
      throttleCap: 1,
      chute: false,
      chuteT: 0,
      heat: 0,
      gLoad: 1,
      landed: false,
      warp: 1,
      time: 0
    };
    this.dvBudget = this.stats.totalDv;
  }

  bindInput() {
    this.keyHandler = (e) => {
      if (this.mode !== 'flight' && this.mode !== 'landing') return;
      const k = e.key.toLowerCase();
      if (k === ' ' || e.code === 'Space') {
        e.preventDefault();
        if (this.mode === 'landing') this.resolveLanding();
        else this.separate();
      } else if (k === 'a' || e.key === 'ArrowLeft') {
        this.ship.pitch -= 0.05;
        this.autopilot = false;
      } else if (k === 'd' || e.key === 'ArrowRight') {
        this.ship.pitch += 0.05;
        this.autopilot = false;
      }
      this.ship.pitch = Math.max(-0.35, Math.min(1.62, this.ship.pitch));
    };
    window.addEventListener('keydown', this.keyHandler);
    if (this.dom.throttleSlider) {
      this.dom.throttleSlider.addEventListener('input', (e) => {
        this.ship.throttle = Math.max(0, Math.min(1, e.target.value / 100));
        this.autopilot = false;
      });
    }
  }

  destroy() {
    this.running = false;
    window.removeEventListener('keydown', this.keyHandler);
  }

  /* ------------------------------------------------------------------ */
  beginCountdown() {
    if (this.mode !== 'prep') return;
    this.mode = 'countdown';
    this.countdown = 4;
    this.dom.prep.classList.add('hidden');
    this.dom.hud.classList.remove('hidden');
    this.dom.mission.textContent = this.contract ? this.contract.title : 'Testflug';
    this.log('Startfreigabe erteilt. Countdown läuft.', 'good');
    this.buildStageHud();
  }

  log(msg, cls) {
    this.logs.push({ msg, cls: cls || '' });
    const box = this.dom.log;
    if (!box) return;
    const d = document.createElement('div');
    d.className = cls || '';
    d.textContent = msg;
    box.appendChild(d);
    while (box.children.length > 40) box.removeChild(box.firstChild);
    box.scrollTop = box.scrollHeight;
  }

  buildStageHud() {
    if (!this.dom.stages) return;
    this.dom.stages.innerHTML = this.ship.stages.map((s, i) =>
      '<div class="hud-stage" data-i="' + i + '">Stufe ' + (i + 1) + ' · ' + Math.round(s.dv) + ' m/s' +
      '<div class="bar"><i style="width:100%"></i></div></div>'
    ).join('');
  }

  updateStageHud() {
    if (!this.dom.stages) return;
    const s = this.ship;
    Array.from(this.dom.stages.children).forEach((el, i) => {
      if (i < s.stageIdx) { el.className = 'hud-stage spent'; }
      else if (i === s.stageIdx) { el.className = 'hud-stage active'; }
      else el.className = 'hud-stage';
      const bar = el.querySelector('i');
      if (!bar) return;
      let pct = 0;
      if (i < s.stageIdx) pct = 0;
      else if (i === s.stageIdx) pct = s.stages[i].fuelKgMax > 0 ? s.fuel / s.stages[i].fuelKgMax : 0;
      else pct = 1;
      bar.style.width = Math.max(0, Math.min(1, pct)) * 100 + '%';
    });
    if (this.dom.stageBtn) {
      this.dom.stageBtn.disabled = s.stageIdx >= s.stages.length - 1;
    }
  }

  separate() {
    const s = this.ship;
    if (this.mode !== 'flight') return;
    if (s.stageIdx >= s.stages.length - 1) { this.log('Keine weitere Stufe vorhanden.', 'warn'); return; }
    const cur = s.stages[s.stageIdx];
    const dropMass = cur.dryKg + Math.max(0, s.fuel);
    s.mass = Math.max(100, s.mass - dropMass);
    this.dropped.push(s.stageIdx);
    s.stageIdx++;
    s.fuel = s.stages[s.stageIdx].fuelKgMax;
    s.engineDead = false;
    s.throttleCap = 1;
    s.throttle = 1;
    s.chute = false;
    if (this.dom.throttleSlider) this.dom.throttleSlider.value = 100;
    this.spawnDebris();
    this.log('Stufentrennung — Stufe ' + (s.stageIdx + 1) + ' gezündet.', 'good');
    if (s.stages[s.stageIdx].thrustN <= 0) this.log('Achtung: Diese Stufe hat kein Triebwerk!', 'bad');
  }

  abort() {
    if (this.mode === 'prep' || this.mode === 'over') return;
    const crew = this.stats.crew;
    const les = this.stats.flags.les;
    const saved = crew > 0 && les && Math.random() < 0.95;
    this.flags.aborted = true;
    this.flags.crewLost = crew > 0 && !saved;
    if (saved) this.log('Notabbruch: Fluchtturm zündet — Crew gerettet.', 'warn');
    else if (crew > 0) this.log('Notabbruch — die Crew konnte nicht gerettet werden.', 'bad');
    else this.log('Mission abgebrochen.', 'warn');
    this.finish(false, 'Mission abgebrochen');
  }

  /* ---------------------------- Hauptschleife ------------------------ */
  frame(now) {
    if (!this.running) return;
    let dt = (now - this.lastT) / 1000;
    this.lastT = now;
    if (dt > 0.1) dt = 0.1;
    if (dt < 0) dt = 0;
    this.tick(dt);
    this.render(dt);
    if (this.running) requestAnimationFrame(this.frame);
  }

  tick(dt) {
    if (this.mode === 'countdown') {
      this.countdown -= dt;
      if (this.countdown <= 2.4 && !this.ignited) {
        this.ignited = true;
        this.log('Zündung! Triebwerke laufen hoch.', 'good');
        for (let i = 0; i < 26; i++) this.spawnSmoke();
      }
      if (this.countdown <= 0) {
        this.mode = 'flight';
        this.ship.onPad = false;
        this.log('Abheben!', 'good');
      }
      return;
    }
    if (this.mode === 'phase') { this.updatePhase(dt); return; }
    if (this.mode === 'landing') { this.updateLanding(dt); return; }
    if (this.mode !== 'flight') return;

    const warp = this.ship.warp || 1;
    let simTime = dt * warp;
    let guard = 0;
    while (simTime > 0 && guard++ < 40) {
      const step = Math.min(simTime, 1 / 30);
      this.stepPhysics(step);
      simTime -= step;
    }
    this.updateStageHud();
  }

  stepPhysics(dt) {
    const s = this.ship;
    const R = PLANET.R, mu = PLANET.mu;
    const r = R + Math.max(0, s.h);
    const g = mu / (r * r);
    const cent = (s.vx * s.vx) / r;
    const speed = Math.hypot(s.vx, s.vy);

    /* --- Schwerkraftwende / Autopilot --- */
    if (this.autopilot) {
      const target = this.autopilotPitch();
      s.pitch += Math.max(-0.5 * dt, Math.min(0.5 * dt, target - s.pitch));
    }

    /* --- Triebwerk --- */
    const stage = s.stages[s.stageIdx];
    let thrust = 0;
    let mdot = 0;
    const canThrust = stage && s.fuel > 0 && !s.engineDead && stage.thrustN > 0;
    if (canThrust) {
      const thr = Math.min(s.throttle, s.throttleCap);
      thrust = stage.thrustN * thr;
      mdot = thrust / (stage.isp * G0);
    }

    /* --- Atmosphäre --- */
    const rho = s.h < PLANET.atmTop ? PLANET.rho0 * Math.exp(-s.h / PLANET.scaleH) : 0;
    let dragF = 0;
    if (rho > 0 && speed > 0.2) {
      dragF = 0.5 * rho * speed * speed * this.stats.dragArea * (s.chute ? 14 : 1);
    }

    /* --- Beschleunigungen --- */
    let ax = 0;
    let ay = -g + cent;
    if (thrust > 0) {
      const m = Math.max(1, s.mass);
      ax += (thrust * Math.sin(s.pitch)) / m;
      ay += (thrust * Math.cos(s.pitch)) / m;
    }
    if (dragF > 0) {
      const m = Math.max(1, s.mass);
      ax -= (dragF * (s.vx / speed)) / m;
      ay -= (dragF * (s.vy / speed)) / m;
    }

    /* --- Wetter: Seitenwind in Bodennähe --- */
    if (this.weather.id !== 'clear' && s.h < 12000) {
      const w = this.weather.id === 'storm' ? 0.9 : 0.35;
      ax += w * (1 - s.h / 12000) * dt * 2.2;
    }

    /* --- Treibstoff --- */
    if (thrust > 0) {
      s.fuel -= mdot * dt;
      s.mass -= mdot * dt;
      if (s.fuel <= 0) {
        s.fuel = 0;
        s.throttleCap = 0;
        this.log('Triebwerk der Stufe ' + (s.stageIdx + 1) + ' ausgebrannt.', 'warn');
      }
    }

    /* --- Flugzustand --- */
    s.vy += ay * dt;
    s.vx += ax * dt;
    s.vx = Math.max(-3000, Math.min(3000, s.vx));
    s.x += s.vx * dt;
    s.h += s.vy * dt;
    s.time += dt;
    s.gLoad = Math.hypot(ax, ay + g) / G0;

    if (s.h <= 0) {
      s.h = 0;
      if (s.onPad) {
        s.vy = 0;
        s.vx = 0;
      } else if (s.vy < 0) {
        this.touchdown();
        return;
      }
    }

    /* --- Mission-Trigger --- */
    this.checkTriggers();

    /* --- Defekte --- */
    this.defectRoll(dt);

    /* --- Partikel --- */
    if (thrust > 0) {
      if (Math.random() < 0.65) this.spawnExhaust(s);
      if (s.h < 400 && Math.random() < 0.5) this.spawnSmoke();
    }
    this.updateParticles(dt);
  }

  autopilotPitch() {
    const h = this.ship.h;
    if (h < 1200) return 0;
    if (h < 12000) return (h - 1200) / 10800 * 0.45;
    if (h < 32000) return 0.45 + (h - 12000) / 20000 * 0.55;
    if (h < 65000) return 1.0 + (h - 32000) / 33000 * 0.45;
    return 1.52;
  }

  checkTriggers() {
    const s = this.ship;
    const c = this.contract;
    if (!c) return;

    /* Reentry-Effekt */
    if (!this.flags.reentryStarted && s.h < 80000 && s.vy < -40 && Math.hypot(s.vx, s.vy) > 1800) {
      this.flags.reentryStarted = true;
      this.log('Wiedereintritt beginnt. Hitzeschild arbeitet.', 'warn');
      if (!this.stats.flags.heat) {
        this.log('Ohne Hitzeschild verglüht die Struktur!', 'bad');
        this.flags.crewLost = this.stats.crew > 0;
        this.finish(false, 'Struktur beim Wiedereintritt verglüht');
        return;
      }
      if (this.stats.heatMax > 0 && s.mass / 1000 > this.stats.heatMax * 1.6) {
        this.log('Hitzeschild überlastet — Stabilitätsverlust.', 'bad');
      }
    }

    /* Zielhöhe / Orbit */
    if (!this.flags.goalReached) {
      if (c.kind === 'altitude' || c.kind === 'recover') {
        if (s.h >= c.targetAlt * 1000) {
          this.flags.goalReached = true;
          this.log('Zielhöhe erreicht: ' + c.targetAlt + ' km!', 'good');
        }
      } else {
        const targetAlt = Math.max(100000, Math.min(300000, c.targetAlt * 1000));
        const vOrb = Math.sqrt(PLANET.mu / (PLANET.R + targetAlt));
        if (s.h >= targetAlt && s.vx >= vOrb * 0.97 && s.vy > -110) {
          this.flags.goalReached = true;
          this.flags.orbitReached = true;
          this.dvAtOrbit = this.dvBudget - this.remainingDv();
          this.log('ORBIT ERREICHT — ' + Math.round(vOrb) + ' m/s Umlaufgeschwindigkeit.', 'good');
          this.startPhase();
        }
      }
    }

    /* Fallschirm */
    if (!this.flags.chuteDeployed && s.h < 4000 && s.vy < -5 && s.chute === false) {
      if (this.stats.flags.chute) {
        s.chute = true;
        this.flags.chuteDeployed = true;
        this.log('Fallschirme entfaltet.', 'good');
        for (let i = 0; i < 14; i++) this.spawnSmoke();
      }
    }

    /* Shuttle-/Gleiter-Landung */
    if (this.stats.glideCapable && this.mode === 'flight' && s.h < 3200 && s.vy < 0 && !this.landingStarted) {
      this.landingStarted = true;
      this.startLanding();
    }
  }

  defectRoll(dt) {
    const s = this.ship;
    if (s.h < 200) return;
    if (this.mode !== 'flight') return;
    const risk = this.weather.risk + (this.options.weatherPenalty || 0);
    const base = (1 - this.stats.reliability) * 0.0045 * (1 + risk * 2.6);
    if (Math.random() < base * dt * 60) {
      this.flags.defect = true;
      const roll = Math.random();
      if (roll < 0.45) {
        s.throttleCap = 0.55;
        this.log('DEFEKT: Schubverlust an Stufe ' + (s.stageIdx + 1) + '!', 'bad');
      } else if (roll < 0.8) {
        s.engineDead = true;
        s.throttleCap = 0;
        this.log('DEFEKT: Triebwerk ausgefallen!', 'bad');
      } else {
        this.log('DEFEKT: Triebwerksbrand — Explosion!', 'bad');
        this.explode();
      }
    }
  }

  explode() {
    const s = this.ship;
    for (let i = 0; i < 40; i++) this.spawnExplosion(s);
    const crew = this.stats.crew;
    const les = this.stats.flags.les;
    const saved = crew > 0 && les && Math.random() < 0.95;
    this.flags.crewLost = crew > 0 && !saved;
    if (saved) this.log('Fluchtturm rettet die Crew!', 'warn');
    this.finish(false, 'Triebwerks-Explosion');
  }

  /* ---------------------------- Oberstufenphase ---------------------- */
  startPhase() {
    this.mode = 'phase';
    const c = this.contract;
    const kind = c ? c.kind : 'orbit';
    const programs = {
      geo: ['Transferbahn berechnen', 'Perigäumsburn zünden', 'Apogäumsburn zünden', 'Satellit freigeben'],
      moon: ['Trans-Lunar-Injection', 'Kurskorrektur', 'Mond-Vorbeiflug', 'Datenübertragung'],
      moonLand: ['Mond-Transfer', 'Mondorbit einschwenken', 'Abstieg zum Mond', 'Aufstieg & Rückkehr'],
      mars: ['Interplanetarer Transfer', 'Mars-Orbit einschwenken', 'Atmosphärischer Abstieg', 'Rover aussetzen'],
      dock: ['Rendezvous-Manöver', 'Annäherung an die Station', 'Weich andocken', 'Fracht umladen'],
      glide: ['Circularisierung', 'Deorbit-Burn', 'Eintrittswinkel ausrichten'],
      orbit: ['Circularisierung', 'Nutzlast freigeben', 'Deorbit-Burn']
    };
    this.phaseQueue = (programs[kind] || programs.orbit).map(n => ({ name: n, t: 0, dur: 1.15 }));
    this.phaseTimer = 0;
    this.log('Oberstufe übernimmt: ' + (MISSION_PHASES[kind] ? MISSION_PHASES[kind].name : 'Orbit-Manöver'), 'good');
  }

  updatePhase(dt) {
    if (!this.phaseQueue.length) return;
    const cur = this.phaseQueue[0];
    cur.t += dt;
    if (cur.t >= cur.dur) {
      this.log(cur.name + ' abgeschlossen.', 'good');
      this.phaseQueue.shift();
      if (!this.phaseQueue.length) this.evaluatePhase();
    }
  }

  evaluatePhase() {
    const c = this.contract;
    const used = this.dvBudget - this.remainingDv();
    const need = Math.max(0, (c ? c.dv : 0) - this.dvAtOrbit);
    const avail = this.remainingDv();

    if (avail < need * 0.85) {
      this.log('Treibstoff reicht nicht für die Oberstufenmanöver (' + Math.round(avail) + ' / ' + Math.ceil(need) + ' m/s).', 'bad');
      this.finish(false, 'Treibstoffmangel in der Oberstufe');
      return;
    }
    const successChance = Math.min(0.995, 0.72 + this.stats.reliability * 0.28);
    if (Math.random() > successChance) {
      this.log('Kritischer Fehler in der Oberstufe.', 'bad');
      this.finish(false, 'Fehlfunktion der Oberstufe');
      return;
    }
    this.flags.phaseDone = true;
    this.log('Alle Oberstufenmanöver erfolgreich.', 'good');

    /* Crew heimholen / Nutzlast bleibt im Orbit */
    const crew = this.stats.crew || 0;
    const returns = crew > 0 || c.kind === 'glide' || c.kind === 'recover' || this.stats.orbiter;
    if (returns) {
      this.log('Deorbit-Bremse gezündet — Rückkehr zur Erde.', 'warn');
      const s = this.ship;
      s.vx *= 0.55;
      s.vy = -260;
      s.h = Math.max(s.h, 120000);
      this.mode = 'flight';
      this.flags.goalReached = true;
      if (this.stats.glideCapable) this.landingStarted = false;
    } else {
      this.log('Nutzlast erfolgreich im Zielorbit ausgesetzt.', 'good');
      this.finish(true, 'Nutzlast ausgesetzt');
    }
  }

  remainingDv() {
    const s = this.ship;
    let dv = 0;
    for (let i = s.stageIdx; i < s.stages.length; i++) {
      const st = s.stages[i];
      if (i === s.stageIdx) {
        if (s.fuel > 0 && !s.engineDead && st.isp > 0) {
          const m0 = s.mass;
          const m1 = Math.max(1, m0 - s.fuel);
          dv += st.isp * G0 * Math.log(m0 / m1);
        }
      } else {
        dv += st.dv;
      }
    }
    return Math.max(0, dv);
  }

  /* ---------------------------- Landung ------------------------------ */
  startLanding() {
    this.mode = 'landing';
    this.landingResolved = false;
    this.landingPos = 0;
    this.landingDir = 1;
    this.landingZoneWidth = 0.2;
    this.landingZoneCenter = 0.35 + Math.random() * 0.4;
    this.dom.landing.classList.remove('hidden');
    this.dom.landingZone.style.left = ((this.landingZoneCenter - this.landingZoneWidth / 2) * 100) + '%';
    this.dom.landingZone.style.width = (this.landingZoneWidth * 100) + '%';
    const isShuttle = this.stats.orbiter;
    this.dom.landingText.innerHTML = (isShuttle
      ? 'Orbiter im Gleitflug. Drücke <kbd>Space</kbd> im grünen Bereich, um auf der Landebahn aufzusetzen!'
      : 'Gleiter im Anflug. Drücke <kbd>Space</kbd> im grünen Bereich!');
    this.log('Landeanflug eingeleitet.', 'warn');
  }

  updateLanding(dt) {
    if (this.landingResolved) return;
    this.landingPos += this.landingDir * dt * 0.55;
    if (this.landingPos > 1) { this.landingPos = 1; this.landingDir = -1; }
    if (this.landingPos < 0) { this.landingPos = 0; this.landingDir = 1; }
    this.dom.landingMarker.style.left = (this.landingPos * 100) + '%';
  }

  resolveLanding() {
    if (this.landingResolved) return;
    this.landingResolved = true;
    this.dom.landing.classList.add('hidden');
    const dist = Math.abs(this.landingPos - this.landingZoneCenter);
    const half = this.landingZoneWidth / 2;
    const crew = this.stats.crew || 0;
    const pilotBonus = this.options.pilotBonus || 0;
    if (dist <= half) {
      this.flags.landed = true;
      this.log('Perfekte Landung auf der Landebahn!', 'good');
      this.finish(true, 'Saubere Landung');
    } else if (dist <= half * 2.1 + pilotBonus) {
      this.flags.landed = true;
      this.log('Harte, aber kontrollierte Landung — Orbiter beschädigt.', 'warn');
      this.finish(true, 'Harte Landung', { damaged: true });
    } else {
      this.log('Landebahn verfehlt!', 'bad');
      this.flags.crashed = true;
      this.flags.crewLost = crew > 0 && Math.random() < 0.35;
      this.finish(false, 'Landung fehlgeschlagen');
    }
  }

  touchdown() {
    const s = this.ship;
    const vy = Math.abs(s.vy);
    const speed = Math.hypot(s.vx, s.vy);
    s.vy = 0;
    s.vx = 0;
    if (this.mode !== 'flight') return;
    this.flags.landed = true;

    if (vy > 22) {
      this.flags.crashed = true;
      this.flags.crewLost = this.stats.crew > 0;
      this.log('Aufschlag mit ' + vy.toFixed(0) + ' m/s — die Kapsel zerbricht.', 'bad');
      this.finish(false, 'Aufschlag zu hart');
      return;
    }
    if (!s.chute && vy > 8) {
      this.flags.crashed = true;
      this.flags.crewLost = this.stats.crew > 0;
      this.log('Ohne Fallschirm aufgeschlagen.', 'bad');
      this.finish(false, 'Keine sichere Landung');
      return;
    }
    this.log('Sichere Landung (' + vy.toFixed(1) + ' m/s).', 'good');

    if (this.contract && (this.contract.kind === 'altitude' || this.contract.kind === 'recover')) {
      if (!this.flags.goalReached) {
        this.finish(false, 'Zielhöhe wurde nie erreicht');
      } else {
        this.finish(true, 'Mission erfüllt');
      }
    } else if (this.flags.phaseDone || this.flags.orbitReached) {
      this.finish(true, 'Rückkehr erfolgreich');
    } else {
      this.finish(false, 'Mission ohne Orbit abgeschlossen');
    }
  }

  /* ---------------------------- Abschluss ---------------------------- */
  finish(success, reason, extra) {
    if (this.mode === 'over') return;
    extra = extra || {};
    const s = this.ship;
    this.mode = 'over';
    this.dom.landing.classList.add('hidden');

    const dvUsed = Math.max(0, this.dvBudget - this.remainingDv());
    const dvLeftPct = this.dvBudget > 0 ? (this.dvBudget - dvUsed) / this.dvBudget : 0;
    let stars = 0;
    if (success) {
      stars = 1;
      if (dvLeftPct > 0.1) stars = 2;
      if (dvLeftPct > 0.22 && !this.flags.defect) stars = 3;
    }
    const orbiterSaved = !!(this.stats.orbiter && success && this.flags.landed && !extra.damaged);
    const result = {
      success: !!success,
      reason,
      stars,
      dvUsed: Math.round(dvUsed),
      dvBudget: Math.round(this.dvBudget),
      goalReached: this.flags.goalReached,
      landed: this.flags.landed,
      crashed: this.flags.crashed,
      crewLost: this.flags.crewLost,
      defect: this.flags.defect,
      orbiterSaved,
      damaged: !!extra.damaged,
      aborted: this.flags.aborted,
      stagesDropped: this.dropped.length,
      stagesTotal: s.stages.length,
      altitudeRecord: Math.round(this.maxAlt || s.h),
      time: Math.round(s.time)
    };
    this.log((success ? 'MISSION ERFOLGREICH' : 'MISSION FEHLGESCHLAGEN') + ' — ' + reason + '.', success ? 'good' : 'bad');
    setTimeout(() => this.onFinish(result), 900);
  }

  /* ---------------------------- Partikel ----------------------------- */
  spawnExhaust(s) {
    this.particles.push({ kind: 'flame', x: 0, y: 0, life: 0.35, max: 0.35, vx: (Math.random() - 0.5) * 60, vy: 120 + Math.random() * 120, size: 6 + Math.random() * 8 });
    if (this.particles.length > 260) this.particles.splice(0, this.particles.length - 260);
  }

  spawnSmoke() {
    this.particles.push({ kind: 'smoke', x: (Math.random() - 0.5) * 30, y: -Math.random() * 10, life: 1.8, max: 1.8, vx: (Math.random() - 0.5) * 90, vy: -10 - Math.random() * 40, size: 8 + Math.random() * 16 });
    if (this.particles.length > 260) this.particles.splice(0, this.particles.length - 260);
  }

  spawnDebris() {
    for (let i = 0; i < 10; i++) {
      this.particles.push({ kind: 'smoke', x: (Math.random() - 0.5) * 40, y: 0, life: 1.2, max: 1.2, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120, size: 5 + Math.random() * 9 });
    }
  }

  spawnExplosion(s) {
    this.particles.push({ kind: 'fire', x: (Math.random() - 0.5) * 20, y: (Math.random() - 0.5) * 20, life: 1.4, max: 1.4, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.5) * 260, size: 10 + Math.random() * 22 });
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.kind === 'flame') { p.life -= dt * 2; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  /* ---------------------------- Rendering ---------------------------- */
  render(dt) {
    const cv = this.canvas;
    const ctx = this.ctx;
    const W = cv.clientWidth || 900;
    const H = cv.clientHeight || 520;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.floor(W * dpr) || cv.height !== Math.floor(H * dpr)) {
      cv.width = Math.floor(W * dpr);
      cv.height = Math.floor(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const s = this.ship;
    const alt = s ? s.h : 0;
    this.maxAlt = Math.max(this.maxAlt || 0, alt);
    const skyT = Math.min(1, alt / 100000);

    /* Himmel */
    const topL = 14 - 14 * skyT;
    const botL = 26 - 24 * skyT;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'hsl(218,68%,' + Math.max(2, topL) + '%)');
    grad.addColorStop(0.72, 'hsl(205,72%,' + Math.max(4, botL) + '%)');
    grad.addColorStop(1, 'hsl(196,60%,' + Math.max(6, botL + 6) + '%)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    /* Sterne */
    if (skyT > 0.12) {
      ctx.save();
      this.stars.forEach(st => {
        ctx.globalAlpha = (skyT - 0.1) * st.a;
        ctx.fillStyle = '#e8f6ff';
        ctx.beginPath();
        ctx.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    /* Planetenrand im hohen Flug */
    if (alt > 30000) {
      const t = Math.min(1, (alt - 30000) / 90000);
      ctx.save();
      ctx.globalAlpha = 0.85 * t;
      const r = Math.max(W, H) * 2.4;
      const cx = W / 2 - s.x * 0.00004;
      const cy = H + r - H * (0.15 + t * 0.1);
      const g3 = ctx.createRadialGradient(cx, cy, r * 0.86, cx, cy, r);
      g3.addColorStop(0, '#0d3b56');
      g3.addColorStop(0.86, '#10577a');
      g3.addColorStop(0.9, '#2d8fb8');
      g3.addColorStop(1, 'rgba(63,224,255,0.0)');
      ctx.fillStyle = g3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const rocketX = W / 2;
    const rocketY = H * 0.62;
    const pxPerM = 0.1;

    /* Boden / Startrampe */
    const groundY = rocketY + alt * pxPerM;
    if (groundY < H + 120) {
      ctx.fillStyle = '#0b1b26';
      ctx.fillRect(0, groundY, W, H - groundY + 120);
      ctx.strokeStyle = '#1d3a4d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(W, groundY);
      ctx.stroke();
      /* Landebahn */
      if (this.stats.flags.wing) {
        ctx.fillStyle = '#182c3a';
        ctx.fillRect(W / 2 - 220, groundY - 4, 440, 8);
        ctx.strokeStyle = '#4d7c96';
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.moveTo(W / 2 - 200, groundY);
        ctx.lineTo(W / 2 + 200, groundY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      /* Startturm */
      ctx.strokeStyle = '#2a4a5e';
      ctx.lineWidth = 4;
      const tx = rocketX + 46;
      ctx.beginPath();
      ctx.moveTo(tx, groundY);
      ctx.lineTo(tx, groundY - 96);
      ctx.moveTo(tx + 16, groundY);
      ctx.lineTo(tx + 16, groundY - 96);
      ctx.moveTo(tx, groundY - 30);
      ctx.lineTo(tx + 16, groundY - 30);
      ctx.moveTo(tx, groundY - 62);
      ctx.lineTo(tx + 16, groundY - 62);
      ctx.stroke();
      ctx.strokeStyle = '#1e3a4b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx, groundY - 80);
      ctx.lineTo(rocketX + 8, groundY - 80);
      ctx.stroke();
    }

    /* Partikel (unter dem Schiff) */
    ctx.save();
    ctx.translate(rocketX, rocketY);
    this.particles.forEach(p => {
      const a = Math.max(0, p.life / p.max);
      if (p.kind === 'flame') {
        ctx.globalAlpha = a;
        ctx.fillStyle = '#ffb347';
        ctx.beginPath();
        ctx.arc(p.x, p.y + 40, p.size * a, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff1c9';
        ctx.beginPath();
        ctx.arc(p.x, p.y + 34, p.size * a * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'smoke') {
        ctx.globalAlpha = a * 0.35;
        ctx.fillStyle = '#b9d3e3';
        ctx.beginPath();
        ctx.arc(p.x, p.y + 30, p.size * (1.6 - a * 0.6), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = a;
        ctx.fillStyle = '#ff7a3c';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.restore();

    /* Raumschiff */
    if (this.mode !== 'over' || this.flags.landed) {
      this.drawVessel(ctx, rocketX, rocketY, s.pitch, W, H);
    }

    /* Wiedereintritts-Glühen */
    if (this.flags.reentryStarted && this.mode === 'flight' && alt < 90000) {
      const gl = Math.min(1, Math.hypot(s.vx, s.vy) / 2400);
      ctx.save();
      const g2 = ctx.createRadialGradient(rocketX, rocketY, 4, rocketX, rocketY, 130);
      g2.addColorStop(0, 'rgba(255,180,90,' + (0.45 * gl) + ')');
      g2.addColorStop(1, 'rgba(255,80,20,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(rocketX - 140, rocketY - 140, 280, 280);
      ctx.restore();
    }

    /* Countdown */
    if (this.mode === 'countdown') {
      const n = Math.ceil(this.countdown);
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '700 96px ui-monospace,monospace';
      ctx.fillStyle = 'rgba(63,224,255,0.92)';
      ctx.shadowColor = 'rgba(63,224,255,0.7)';
      ctx.shadowBlur = 30;
      ctx.fillText(n > 0 ? 'T-' + n : 'T-0', W / 2, H * 0.28);
      ctx.font = '600 14px ui-monospace,monospace';
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#8fb2c9';
      ctx.fillText('COUNTDOWN — ZÜNDUNG BEI T-2', W / 2, H * 0.28 + 34);
      ctx.restore();
    }

    /* Oberstufenphase Overlay */
    if (this.mode === 'phase') {
      ctx.save();
      ctx.fillStyle = 'rgba(2,8,14,0.55)';
      ctx.fillRect(0, H * 0.32, W, 120);
      ctx.textAlign = 'center';
      ctx.font = '600 13px ui-monospace,monospace';
      ctx.fillStyle = '#3fe0ff';
      ctx.fillText('OBERSTUFE — ' + (this.phaseQueue[0] ? this.phaseQueue[0].name.toUpperCase() : 'ABSCHLUSS'), W / 2, H * 0.4);
      const prog = this.phaseQueue.length ? this.phaseQueue[0].t / this.phaseQueue[0].dur : 1;
      ctx.fillStyle = '#12283a';
      ctx.fillRect(W / 2 - 150, H * 0.44, 300, 8);
      ctx.fillStyle = '#3fe0ff';
      ctx.fillRect(W / 2 - 150, H * 0.44, 300 * Math.min(1, prog), 8);
      ctx.restore();
    }

    /* Absturz / Explosion Overlay */
    if (this.mode === 'over' && !this.flags.landed) {
      ctx.save();
      ctx.fillStyle = 'rgba(20,4,6,0.35)';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    this.updateHudDom();
  }

  drawVessel(ctx, x, y, pitch, W, H) {
    const s = this.ship;
    const st = s.stages;
    const drawHeight = 128;
    const totalM = Math.max(4, this.stats.stackHeight);
    const pxm = drawHeight / totalM;
    const baseW = Math.min(44, Math.max(16, (this.stats.maxWidth || 1.6) * 11));

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(pitch);

    let cursor = 0;
    for (let i = 0; i < st.length; i++) {
      if (i < s.stageIdx) continue;
      const stg = st[i];
      const radialParts = stg.radial ? stg.parts.filter(p => (p.fn || []).indexOf('booster') !== -1) : [];
      const coreParts = radialParts.length ? stg.parts.filter(p => radialParts.indexOf(p) === -1) : stg.parts;
      const coreH = coreParts.reduce((a, p) => a + (p.h || 0), 0);
      const hh = Math.max(10, coreH * pxm);
      const w = baseW * (i === 0 ? 1 : 0.94);
      const by = cursor - hh;
      const isActive = i === s.stageIdx;

      /* Radial-Booster an den Seiten */
      if (radialParts.length) {
        const bH = Math.max(10, radialParts.reduce((a, p) => a + (p.h || 0), 0) * pxm);
        for (const side of [-1, 1]) {
          const bx = side * (w * 0.85 + 8);
          const bg = ctx.createLinearGradient(bx - 7, 0, bx + 7, 0);
          bg.addColorStop(0, '#49555f');
          bg.addColorStop(0.5, '#e7eef5');
          bg.addColorStop(1, '#49555f');
          ctx.fillStyle = bg;
          ctx.fillRect(bx - 6, cursor - bH, 12, bH);
          ctx.fillStyle = '#4b5865';
          ctx.beginPath();
          ctx.moveTo(bx - 7, cursor);
          ctx.lineTo(bx + 7, cursor);
          ctx.lineTo(bx + 5, cursor + 8);
          ctx.lineTo(bx - 5, cursor + 8);
          ctx.closePath();
          ctx.fill();
          if (isActive && s.fuel > 0 && s.throttle > 0) {
            ctx.fillStyle = 'rgba(255,180,80,0.8)';
            ctx.beginPath();
            ctx.moveTo(bx - 4, cursor + 8);
            ctx.lineTo(bx + 4, cursor + 8);
            ctx.lineTo(bx, cursor + 20 + Math.random() * 10);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      /* Körper */
      const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 1);
      g.addColorStop(0, '#6d7d8c');
      g.addColorStop(0.35, '#e6eef6');
      g.addColorStop(0.7, '#c3d0dc');
      g.addColorStop(1, '#5d6b78');
      ctx.fillStyle = g;
      this.roundRect(ctx, -w / 2, by, w, hh, 4);
      ctx.fill();

      /* Akzentstreifen */
      ctx.fillStyle = 'rgba(255,154,60,0.75)';
      ctx.fillRect(-w / 2 + 1, by + hh * 0.42, w - 2, 2);
      if (i === 0) {
        ctx.fillStyle = 'rgba(63,224,255,0.55)';
        ctx.fillRect(-w / 2 + 1, by + hh * 0.6, w - 2, 1.5);
      }

      /* Triebwerksdüse */
      if (stg.engines && stg.engines.length) {
        ctx.fillStyle = '#4b5865';
        ctx.beginPath();
        ctx.moveTo(-w * 0.42, cursor);
        ctx.lineTo(w * 0.42, cursor);
        ctx.lineTo(w * 0.3, cursor + 9);
        ctx.lineTo(-w * 0.3, cursor + 9);
        ctx.closePath();
        ctx.fill();
        if (isActive && s.fuel > 0 && s.throttle > 0) {
          const fl = 22 + Math.random() * 26;
          const fg = ctx.createLinearGradient(0, cursor, 0, cursor + fl);
          fg.addColorStop(0, 'rgba(255,240,200,0.95)');
          fg.addColorStop(0.4, 'rgba(255,160,60,0.8)');
          fg.addColorStop(1, 'rgba(255,80,20,0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.moveTo(-w * 0.3, cursor + 6);
          ctx.lineTo(w * 0.3, cursor + 6);
          ctx.lineTo(0, cursor + fl);
          ctx.closePath();
          ctx.fill();
        }
      }

      /* Flossen an der ersten Stufe */
      if (i === 0 && this.stats.flags.fin) {
        ctx.fillStyle = '#8d9dab';
        ctx.beginPath();
        ctx.moveTo(-w / 2, by + hh);
        ctx.lineTo(-w / 2 - 9, by + hh);
        ctx.lineTo(-w / 2, by + hh * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(w / 2, by + hh);
        ctx.lineTo(w / 2 + 9, by + hh);
        ctx.lineTo(w / 2, by + hh * 0.55);
        ctx.closePath();
        ctx.fill();
      }

      cursor = by;

      /* Shuttle-Nase / Kapsel ganz oben */
      if (i === st.length - 1) {
        ctx.fillStyle = '#dbe6f0';
        ctx.beginPath();
        ctx.moveTo(-w / 2, cursor);
        ctx.lineTo(w / 2, cursor);
        ctx.lineTo(0, cursor - 18);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#7d8b99';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    /* Flügel / Orbiter */
    if (this.stats.flags.wing) {
      const wy = cursor + 34;
      const span = 38;
      ctx.fillStyle = '#cfdae5';
      ctx.beginPath();
      ctx.moveTo(-6, wy - 18);
      ctx.lineTo(-span, wy + 6);
      ctx.lineTo(-span, wy + 12);
      ctx.lineTo(-6, wy + 8);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(6, wy - 18);
      ctx.lineTo(span, wy + 6);
      ctx.lineTo(span, wy + 12);
      ctx.lineTo(6, wy + 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(90,110,128,0.8)';
      ctx.stroke();
    }

    /* Fallschirm */
    if (s.chute) {
      ctx.strokeStyle = '#cfdae5';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, cursor - 18);
      ctx.lineTo(0, cursor - 52);
      ctx.stroke();
      const cg = ctx.createLinearGradient(-26, cursor - 78, 26, cursor - 52);
      cg.addColorStop(0, '#ff9a3c');
      cg.addColorStop(1, '#ffe1b8');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, cursor - 54, 26, Math.PI, 0);
      ctx.fill();
    }

    ctx.restore();
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  updateHudDom() {
    const s = this.ship;
    if (!s) return;
    const d = this.dom;
    if (d.alt) d.alt.textContent = (s.h / 1000).toFixed(1).replace('.', ',') + ' km';
    if (d.speed) d.speed.textContent = Math.round(Math.hypot(s.vx, s.vy)) + ' m/s';
    if (d.vy) d.vy.textContent = Math.round(s.vy) + ' m/s';
    if (d.dv) d.dv.textContent = Math.round(this.remainingDv()) + ' m/s';
    if (d.g) d.g.textContent = s.gLoad.toFixed(1).replace('.', ',') + ' g';
    if (d.time) {
      const t = Math.max(0, s.time);
      d.time.textContent = 'T+' + String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0');
    }
    if (d.throttle) d.throttle.textContent = Math.round(Math.min(s.throttle, s.throttleCap) * 100) + ' %';

    const c = this.contract;
    if (d.objective) {
      if (!c) d.objective.textContent = 'Testflug ohne Auftrag — lande sicher.';
      else if (this.flags.orbitReached) d.objective.textContent = 'Orbit erreicht! Oberstufe übernimmt.';
      else if (this.flags.goalReached) d.objective.textContent = 'Zielhöhe erreicht — sicher landen.';
      else if (c.kind === 'altitude' || c.kind === 'recover') d.objective.textContent = 'Steige auf ' + c.targetAlt + ' km, dann landen.';
      else d.objective.textContent = 'Erreiche einen stabilen Orbit (A: links neigen, D: rechts).';
    }
    if (d.progress) {
      let p = 0;
      if (c) {
        if (c.kind === 'altitude' || c.kind === 'recover') p = Math.min(1, s.h / (c.targetAlt * 1000));
        else p = this.flags.orbitReached ? 1 : Math.min(0.95, (s.h / 120000) * 0.5 + (s.vx / 2200) * 0.5);
      }
      d.progress.style.width = Math.max(0, Math.min(1, p)) * 100 + '%';
    }
  }
}

/* Hilfsfunktion für die App */
function createLaunch(cfg) {
  return new LaunchSim(cfg);
}
