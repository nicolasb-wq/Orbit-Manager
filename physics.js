/* =========================================================================
   ORBIT MANAGER — physics.js
   Raketenberechnung: Masse, Stufen-Delta-v (Ziolkowski), TWR, Zuverlässigkeit,
   Treibstoffkompatibilität, Orbiter-Erkennung, Missionsvalidierung.
   ========================================================================= */

const G0 = 9.81;
/* Skalierter Planet: Erdähnliche Schwerkraft, aber kompakte Orbits.
   v_Orbit(150 km) ≈ 2.140 m/s — erreichbar mit ~2.600 m/s Delta-v. */
const PLANET = { R: 600000, mu: 3.5316e12, rho0: 1.225, scaleH: 8500, atmTop: 100000 };

const REQUIREMENT_LABELS = {
  heat:'Hitzeschild', heatM:'Hitzeschild M (Mond)', chute:'Fallschirm', antenna:'Orbit-Antenne',
  deepAntenna:'Tiefenraum-Antenne', dock:'Andockadapter', cargo:'Frachtbucht', arm:'Roboterarm',
  lander:'Landemodul', rover:'Rover-Kit', wing:'Flügel', orbiter:'Shuttle-Orbiter',
  shuttleCockpit:'Shuttle-Cockpit', runway:'Landebahn & Hangar', xlAdapter:'XL-Adapter',
  power:'Stromversorgung', capsule:'Kapsel/Sonde', rcs:'RCS-Kit', science:'Wissenschaftsnutzlast',
  legs:'Landebeine'
};

const PHYSICS = {
  G0, PLANET,

  /* Alle Bauteile einer Stufe als Objektliste (qty beachtet) */
  expandStage(stage) {
    const out = [];
    (stage.parts || []).forEach(entry => {
      const p = PART_BY_ID[entry.id];
      if (!p) return;
      const n = Math.max(1, Math.min(20, entry.qty || 1));
      for (let i = 0; i < n; i++) out.push(p);
    });
    return out;
  },

  /* Brenngruppen bilden: radiale Stufen brennen parallel zur vorherigen Stufe */
  buildGroups(design) {
    const groups = [];
    let pending = [];
    (design.stages || []).forEach(stage => {
      const parts = PHYSICS.expandStage(stage);
      if (!parts.length) return;
      if (stage.radial) {
        if (!groups.length) {
          pending = pending.concat(parts);
        } else {
          const g = groups[groups.length - 1];
          g.parts = g.parts.concat(parts);
          g.radial = true;
        }
      } else {
        const merged = pending.length ? pending.concat(parts) : parts.slice();
        groups.push({ parts: merged, radial: pending.length > 0 });
        pending = [];
      }
    });
    if (pending.length) {
      if (groups.length) {
        const g = groups[groups.length - 1];
        g.parts = g.parts.concat(pending);
        g.radial = true;
      } else {
        groups.push({ parts: pending, radial: true });
      }
    }
    return groups;
  },

  /* Hauptberechnung. opts: { payload, exp } */
  compute(design, opts) {
    opts = opts || {};
    const payload = Math.max(0, opts.payload || 0);
    const expMap = opts.exp || {};
    const groups = PHYSICS.buildGroups(design);
    const flags = {};
    let totalCost = 0, stackHeight = 0, maxWidth = 0, partsCount = 0;
    let crew = 0, payloadCap = 0, battery = 0, power = 0, chuteCap = 0, heatMax = 0;
    let scienceParts = [], totalDry = 0, totalFuel = 0, hasFins = false;
    const warnings = [];
    const engineSummary = [];

    /* Grunddaten aller Gruppen */
    groups.forEach(g => {
      g.dry = 0; g.fuel = 0; g.fuelByType = {}; g.engines = []; g.stackHeight = 0;
      g.parts.forEach(p => {
        g.dry += p.mass || 0;
        if (p.fuel) {
          g.fuel += p.fuel;
          g.fuelByType[p.fuelType] = (g.fuelByType[p.fuelType] || 0) + p.fuel;
        }
        if (p.thrust) g.engines.push(p);
        (p.fn || []).forEach(f => { flags[f] = true; });
        if (p.crew) crew += p.crew;
        if (p.payload) payloadCap = Math.max(payloadCap, p.payload);
        if (p.battery) battery += p.battery;
        if (p.power) power += p.power;
        if (p.chute) chuteCap += p.chute;
        if (p.heatMax) heatMax = Math.max(heatMax, p.heatMax);
        if (p.fn && p.fn.includes('science')) scienceParts.push(p);
        if (p.fn && p.fn.includes('fin')) hasFins = true;
      });
      g.usableFuel = PHYSICS.usableFuel(g);
      g.thrust = 0; g.ispSum = 0;
      g.engines.forEach(e => {
        if ((g.fuelByType[e.fuelType] || 0) > 0 || e.fn.includes('anyFuel')) {
          g.thrust += e.thrust;
          g.ispSum += e.thrust / e.isp;
        }
      });
      g.ispEff = g.ispSum > 0 ? g.thrust / g.ispSum : 0;
    });

    /* Massen kumulativ von oben nach unten */
    let above = payload;
    for (let i = groups.length - 1; i >= 0; i--) {
      groups[i].massAbove = above;
      groups[i].massStart = above + groups[i].dry + groups[i].fuel;
      groups[i].massEnd = groups[i].massStart - groups[i].usableFuel;
      above = groups[i].massStart;
    }

    /* Delta-v, TWR, Brennzeit je Gruppe */
    let totalDv = 0;
    groups.forEach((g, idx) => {
      g.dv = 0; g.burnTime = 0; g.twr = 0;
      if (g.thrust > 0 && g.usableFuel > 0) {
        g.dv = g.ispEff * G0 * Math.log(g.massStart / Math.max(0.001, g.massEnd));
        g.twr = g.thrust / (g.massStart * G0);
        const fuelKg = g.usableFuel * 1000;
        g.burnTime = fuelKg * g.ispEff * G0 / (g.thrust * 1000);
        totalDv += g.dv;
      } else if (g.engines.length === 0) {
        warnings.push('Stufe ' + (idx + 1) + ' hat kein Triebwerk.');
      } else if (g.usableFuel <= 0) {
        warnings.push('Stufe ' + (idx + 1) + ': kein passender Treibstoff für das Triebwerk.');
      }
    });

    /* Gesamtkennzahlen */
    groups.forEach(g => { totalDry += g.dry; totalFuel += g.fuel; });
    (design.stages || []).forEach(stage => {
      if (stage.radial) return;
      const parts = PHYSICS.expandStage(stage);
      parts.forEach(p => {
        stackHeight += p.h || 0;
        maxWidth = Math.max(maxWidth, p.w || 1);
        totalCost += p.cost || 0;
        partsCount++;
      });
    });
    groups.forEach(g => {
      if (g.radial && !(design.stages || []).some(s => s.radial)) return;
    });

    const massDry = totalDry + payload;
    const massTotal = totalDry + totalFuel + payload;

    /* Zuverlässigkeit: schubgewichteter Mittelwert aller Triebwerke */
    let relW = 0, relSum = 0;
    groups.forEach(g => {
      g.engines.forEach(e => {
        if (!(g.fuelByType[e.fuelType] > 0)) return;
        const bonus = Math.min(0.07, (expMap[e.id] || 0) * 0.01);
        const rel = Math.min(0.99, (e.rel / 100) + bonus);
        const w = e.thrust;
        relSum += rel * w;
        relW += w;
      });
    });
    let reliability = relW > 0 ? relSum / relW : 0;

    /* Komplexitätsstrafe: viele unterschiedliche Triebwerkstypen */
    const engineTypes = {};
    groups.forEach(g => g.engines.forEach(e => engineTypes[e.id] = true));
    const typeCount = Object.keys(engineTypes).length;
    if (typeCount > 1) reliability -= (typeCount - 1) * 0.012;
    reliability = Math.max(0.35, Math.min(0.99, reliability));

    /* Luftwiderstandsfläche */
    const fairing = flags.fairing ? 0.7 : 1;
    const dragArea = Math.PI * Math.pow(Math.max(0.6, maxWidth) / 2, 2) * fairing * 1.1 + 0.6;

    /* Orbiter-Erkennung: Cockpit + Flügel */
    const orbiter = !!(flags.orbiter && flags.shuttleCockpit && flags.wing);
    const reusableBooster = !!(flags.reuse && flags.gridfin && flags.legs);
    const glideCapable = !!(flags.wing && (flags.glider || flags.shuttleCockpit));

    const stages = groups.map((g, i) => ({
      index: i + 1,
      parts: g.parts,
      dry: g.dry,
      fuel: g.fuel,
      usableFuel: g.usableFuel,
      dryMass: g.dry,
      fuelMass: g.fuel,
      massStart: g.massStart,
      massEnd: g.massEnd,
      thrust: g.thrust,
      ispEff: g.ispEff,
      dv: g.dv,
      twr: g.twr,
      burnTime: g.burnTime,
      engines: g.engines,
      radial: g.radial
    }));

    const launchTwr = stages.length ? (stages[0].thrust / (stages[0].massStart * G0)) : 0;

    if (!stages.length) warnings.push('Noch keine Bauteile montiert.');
    else if (launchTwr > 0 && launchTwr < 1.15) warnings.push('Start-TWR zu niedrig (' + launchTwr.toFixed(2) + ') — die Rakete hebt nicht ab.');
    if (launchTwr > 4) warnings.push('Start-TWR sehr hoch — strukturelle Belastung, aber fliegbar.');
    if (stackHeight > 60) warnings.push('Sehr hohe Rakete — VAB-Limit prüfen.');

    return {
      stages, groups,
      partsCount, stackHeight, maxWidth,
      massDry, massFuel: totalFuel, massTotal,
      cost: totalCost,
      crew, payloadCap, battery, power, chuteCap, heatMax,
      scienceParts,
      totalDv, launchTwr,
      reliability,
      dragArea,
      flags,
      orbiter, reusableBooster, glideCapable, hasFins,
      warnings,
      height: stackHeight
    };
  },

  usableFuel(group) {
    let usable = 0;
    const types = {};
    group.engines.forEach(e => { if (!e.fn.includes('anyFuel')) types[e.fuelType] = true; });
    Object.keys(group.fuelByType).forEach(t => {
      if (types[t]) usable += group.fuelByType[t];
    });
    /* Allround-Triebwerk (Aerospike) verbrennt den Rest */
    if (group.engines.some(e => e.fn.includes('anyFuel'))) {
      let other = 0;
      Object.keys(group.fuelByType).forEach(t => { if (!types[t]) other += group.fuelByType[t]; });
      usable += other * 0.9;
    }
    return usable;
  },

  /* Missionsvalidierung: liefert Liste von Checks */
  validate(stats, contract, game) {
    const checks = [];
    const add = (label, ok, detail) => checks.push({ label, ok: !!ok, detail: detail || '' });
    const limits = PHYSICS.buildLimits(game);

    add('Start-TWR > 1,15', stats.launchTwr > 1.15,
      'Aktuell: ' + (stats.launchTwr || 0).toFixed(2));
    add('Stufen mit Triebwerk', stats.stages.some(s => s.dv > 0), '');
    add('Startmasse ≤ ' + limits.maxMass + ' t', stats.massTotal <= limits.maxMass + 0.001,
      'Aktuell: ' + stats.massTotal.toFixed(1) + ' t');
    add('Teile ≤ ' + limits.maxParts, stats.partsCount <= limits.maxParts,
      'Aktuell: ' + stats.partsCount);
    add('Höhe ≤ ' + limits.maxHeight + ' m', stats.stackHeight <= limits.maxHeight + 0.01,
      'Aktuell: ' + stats.stackHeight.toFixed(1) + ' m');

    if (contract) {
      add('Delta-v ≥ ' + contract.dv + ' m/s', stats.totalDv >= contract.dv,
        'Aktuell: ' + Math.round(stats.totalDv) + ' m/s');
      if (contract.payload > 0) {
        add('Nutzlastkapazität ≥ ' + contract.payload + ' t', stats.payloadCap >= contract.payload,
          'Aktuell: ' + stats.payloadCap + ' t');
      }
      if (contract.crew > 0) {
        add('Crew-Plätze ≥ ' + contract.crew, stats.crew >= contract.crew,
          'Aktuell: ' + stats.crew);
      }
      (contract.requires || []).forEach(req => {
        let ok = !!stats.flags[req];
        if (req === 'runway') ok = (game.buildings && game.buildings.runway >= 2);
        if (req === 'power') ok = !!(stats.flags.power || stats.flags.battery);
        if (req === 'capsule') ok = !!(stats.flags.capsule || stats.flags.probe);
        add('Benötigt: ' + (REQUIREMENT_LABELS[req] || req), ok, ok ? '' : 'fehlt im Bauplan');
      });
    }
    return checks;
  },

  buildLimits(game) {
    const b = game.buildings || {};
    const lv = id => Math.max(0, ((b[id] || 1) - 1));
    const vab = BUILDING_BY_ID.vab.levels[Math.min(3, lv('vab'))].eff;
    const pad = BUILDING_BY_ID.pad.levels[Math.min(3, lv('pad'))].eff;
    return { maxParts: vab.maxParts, maxHeight: vab.maxHeight, maxMass: pad.maxMass };
  },

  /* Technische Kurzinfo für die VAB-Anzeige */
  stageLabel(stage, i) {
    return 'Stufe ' + (i + 1) + (stage.radial ? ' (Booster)' : '');
  },

  /* Delta-v-Bedarf eines Auftrags aufschlüsseln */
  dvBreakdown(contract) {
    if (!contract) return [];
    const out = [];
    if (contract.kind === 'altitude' || contract.kind === 'recover') {
      out.push({ label:'Aufstieg auf ' + contract.targetAlt + ' km', dv: contract.dv });
    } else {
      const ascent = 3100;
      out.push({ label:'Aufstieg in LEO', dv: ascent });
      if (contract.kind !== 'orbit') out.push({ label:'Oberstufenmanöver', dv: Math.max(0, contract.dv - ascent) });
      else out.push({ label:'Reserve & Circularisierung', dv: Math.max(0, contract.dv - ascent) });
    }
    return out;
  },

  /* Für die FlugSimulation: Triebwerksdaten je Stufe */
  flightStages(stats) {
    return stats.stages.map(s => ({
      fuelKg: s.usableFuel * 1000,
      dryKg: s.dry * 1000,
      thrustN: s.thrust * 1000,
      isp: s.ispEff,
      dv: s.dv,
      engines: s.engines
    }));
  }
};
