/* =========================================================================
   ORBIT MANAGER — data.js
   Vollständige Spieldaten: Bauteile, Tech-Baum, Gebäude, Aufträge,
   Zufallsereignisse, Wetter, Meilensteine.
   ========================================================================= */

const CATEGORIES = [
  { id: 'A', name: 'Kapseln, Sonden & Cockpits', short: 'Kapseln', color: '#7fd4ff' },
  { id: 'B', name: 'Treibstofftanks',             short: 'Tanks',   color: '#ffb86b' },
  { id: 'C', name: 'Triebwerke & Booster',        short: 'Triebwerke', color: '#ff6b8a' },
  { id: 'D', name: 'Struktur & Fracht',           short: 'Struktur', color: '#9b8cff' },
  { id: 'E', name: 'Aerodynamik & Landung',       short: 'Aero',    color: '#5cf2b0' },
  { id: 'F', name: 'Systeme & Wissenschaft',      short: 'Systeme', color: '#ffe066' }
];

/* -------------------------------------------------------------------------
   BAUTEILE (63) — mass in t, thrust in kN, isp in s, h/w in m
   ------------------------------------------------------------------------- */
const PARTS = [
  /* ---------- A: Kommandokapseln, Sonden & Shuttle-Cockpits (7) ---------- */
  { id:'cmd_probe_s', cat:'A', name:'Sonden-Kern Mk1', mass:0.4, crew:0, cost:4000, tech:'T0_START',
    h:1.2, w:1.0, battery:50, fn:['probe','capsule','battery'],
    desc:'Simpelster Nutzlastträger. Akku für kurze Suborbitalflüge.' },
  { id:'cmd_probe_m', cat:'A', name:'Tiefenraum-Sonde Mk2', mass:0.8, crew:0, cost:14000, tech:'T2_SCIENCE',
    h:1.6, w:1.2, battery:200, fpBonus:0.15, fn:['probe','capsule','battery'],
    desc:'Wissenschaftliche Sonde: +15 % Forschungsertrag.' },
  { id:'cmd_cap_1', cat:'A', name:'Merkur-Kapsel (1-Mann)', mass:1.2, crew:1, cost:18000, tech:'T2_CREW',
    h:2.4, w:1.8, fn:['capsule','lesReady'],
    desc:'Erste bemannte Kapsel. Nimmt einen Fluchtturm auf.' },
  { id:'cmd_cap_3', cat:'A', name:'Apollo-Kapsel (3-Mann)', mass:3.2, crew:3, cost:55000, tech:'T3_MULTICREW',
    h:3.0, w:2.4, fn:['capsule','longLife'],
    desc:'Langzeit-Lebenserhaltung für Mondmissionen.' },
  { id:'cmd_lander', cat:'A', name:'Mond-Landemodul', mass:2.2, crew:2, cost:75000, tech:'T4_LANDER',
    h:2.6, w:2.8, fn:['capsule','lander'],
    desc:'Leichtes Landemodul für Vakuumlandungen.' },
  { id:'sh_cockpit', cat:'A', name:'Shuttle-Cockpit Mk1', mass:4.5, crew:6, cost:150000, tech:'T4_SHUTTLE',
    h:3.2, w:4.0, fn:['capsule','orbiter','shuttleCockpit','rcs'],
    desc:'Orbiter-Bug mit Bord-RCS für 6 Astronauten.' },
  { id:'sh_cockpit_mk2', cat:'A', name:'Star-Shuttle-Cockpit Mk2', mass:5.5, crew:8, cost:280000, tech:'T5_SHUTTLE_MK2',
    h:3.6, w:4.4, fn:['capsule','orbiter','shuttleCockpit','rcs','heat'], heatMax:30,
    desc:'Next-Gen-Orbiter mit integriertem Hitzeschild und Tiefenraumtauglichkeit.' },

  /* ---------- B: Treibstofftanks (7) ---------- */
  { id:'tank_s', cat:'B', name:'Treibstofftank S', mass:0.3, fuel:2.2, fuelType:'liquid', cost:3000, tech:'T1_LIQUID',
    h:2.0, w:1.2, fn:['tank'], desc:'Kleiner Treibstofftank für Oberstufen.' },
  { id:'tank_m', cat:'B', name:'Treibstofftank M', mass:0.6, fuel:4.4, fuelType:'liquid', cost:6000, tech:'T1_LIQUID',
    h:3.2, w:1.6, fn:['tank'], desc:'Standardtank für mittlere Raketen.' },
  { id:'tank_l', cat:'B', name:'Treibstofftank L', mass:1.2, fuel:8.8, fuelType:'liquid', cost:12000, tech:'T2_ORBIT',
    h:6.0, w:2.0, fn:['tank'], desc:'Großer Tank für Orbitalmissionen.' },
  { id:'tank_xl', cat:'B', name:'Schwerlasttank XL', mass:2.5, fuel:22.5, fuelType:'liquid', cost:28000, tech:'T3_HEAVY',
    h:10.0, w:2.6, fn:['tank'], desc:'Schwerlasttank für Mondklasse-Raketen.' },
  { id:'sh_oms_tank', cat:'B', name:'Shuttle OMS-Tank', mass:0.5, fuel:3.5, fuelType:'liquid', cost:15000, tech:'T4_SHUTTLE',
    h:2.0, w:1.6, fn:['tank','orbiter'], desc:'Interner Orbiter-Tank für Manöver im Orbit.' },
  { id:'tank_et', cat:'B', name:'Externer Cryo-Tank (ET)', mass:3.0, fuel:42.0, fuelType:'cryo', cost:45000, tech:'T4_SHUTTLE_PROP',
    h:12.0, w:3.4, fn:['tank'], desc:'Riesiger Kryotank für das RS-25-Trio. Wird pro Flug verbraucht.' },
  { id:'tank_xenon', cat:'B', name:'Xenon-Drucktank', mass:0.4, fuel:1.6, fuelType:'xenon', cost:22000, tech:'T5_ION_NUC',
    h:1.5, w:1.2, fn:['tank'], desc:'Arbeitsgas für Ionen- und Nukleartriebwerke.' },

  /* ---------- C: Triebwerke & Booster (15) ---------- */
  { id:'eng_srb_s', cat:'C', name:'Funke S-1 (Feststoff)', mass:0.5, fuel:2.5, fuelType:'solid', thrust:90, isp:210,
    rel:92, cost:3500, tech:'T0_START', h:3.0, w:2.2, fn:['engine','booster'],
    desc:'Einfacher Feststoffmotor. Läuft nach der Zündung voll durch.' },
  { id:'eng_srb_m', cat:'C', name:'Donner M-2 (Booster)', mass:1.2, fuel:6.0, fuelType:'solid', thrust:220, isp:230,
    rel:93, cost:9500, tech:'T1_BOOSTER', h:5.0, w:2.6, fn:['engine','booster'],
    desc:'Radial montierbarer Booster für mehr Startschub.' },
  { id:'eng_srb_l', cat:'C', name:'Shuttle-SRB „Titan“', mass:3.5, fuel:21.5, fuelType:'solid', thrust:650, isp:245,
    rel:95, cost:30000, tech:'T4_SHUTTLE_PROP', h:11.0, w:3.0, fn:['engine','booster','recoverable'],
    desc:'Großer bergbarer Booster — mit Fallschirmen teilweise wiederverwendbar.' },
  { id:'eng_liq_s', cat:'C', name:'Sperber L-1', mass:0.6, fuel:0, fuelType:'liquid', thrust:120, isp:285,
    rel:91, cost:8500, tech:'T1_LIQUID', h:1.6, w:1.4, fn:['engine','atm'],
    desc:'Kleines Flüssigkeitstriebwerk für die erste Stufe.' },
  { id:'eng_liq_m', cat:'C', name:'Vulkan L-2', mass:1.5, fuel:0, fuelType:'liquid', thrust:320, isp:295,
    rel:93, cost:18000, tech:'T2_ORBIT', h:2.4, w:1.8, fn:['engine','atm'],
    desc:'Solides Mitteltriebwerk, drosselbar.' },
  { id:'eng_liq_l', cat:'C', name:'Mammut L-3', mass:3.8, fuel:0, fuelType:'liquid', thrust:900, isp:305,
    rel:94, cost:52000, tech:'T3_HEAVY', h:3.4, w:2.4, fn:['engine','atm'],
    desc:'Schwerlasttriebwerk für Mondklasse-Raketen.' },
  { id:'eng_vac_s', cat:'C', name:'Vakuum V-1', mass:0.5, fuel:0, fuelType:'liquid', thrust:55, isp:340,
    rel:94, cost:12000, tech:'T2_ORBIT', h:1.4, w:1.0, fn:['engine','vac'],
    desc:'Oberstufentriebwerk, im Vakuum hocheffizient.' },
  { id:'eng_vac_m', cat:'C', name:'Vakuum V-2', mass:1.1, fuel:0, fuelType:'liquid', thrust:140, isp:350,
    rel:95, cost:26000, tech:'T3_DEEP_PROBE', h:2.0, w:1.4, fn:['engine','vac'],
    desc:'Tiefenraum-Antrieb für Sonden und Transferstufen.' },
  { id:'eng_vac_l', cat:'C', name:'Lander-Triebwerk', mass:0.8, fuel:0, fuelType:'liquid', thrust:110, isp:345,
    rel:96, cost:32000, tech:'T4_LANDER', h:1.2, w:1.0, fn:['engine','vac','landerEngine'],
    desc:'Drosselbares Triebwerk für präzise Vakuumlandungen.' },
  { id:'eng_oms', cat:'C', name:'Shuttle OMS-Doppelblock', mass:0.5, fuel:0, fuelType:'liquid', thrust:80, isp:330,
    rel:97, cost:25000, tech:'T4_SHUTTLE', h:1.0, w:0.9, fn:['engine','vac','orbiter'],
    desc:'Orbital-Manöversystem des Shuttles.' },
  { id:'eng_rs_trio', cat:'C', name:'RS-25 Shuttle-Trio', mass:3.5, fuel:0, fuelType:'cryo', thrust:950, isp:365,
    rel:96, cost:130000, tech:'T4_SHUTTLE_PROP', h:4.0, w:3.6, fn:['engine','orbiter','cryo'],
    desc:'Drei Kryo-Haupttriebwerke. Braucht den externen Tank (ET).' },
  { id:'eng_liq_reus', cat:'C', name:'Raptor-Reus', mass:2.4, fuel:0, fuelType:'liquid', thrust:680, isp:335,
    rel:96, cost:75000, tech:'T5_REUSE_BOOSTER', h:3.6, w:2.6, fn:['engine','atm','reuse'],
    desc:'Wiederverwendbares Triebwerk für landende Booster. Stark drosselbar.' },
  { id:'eng_aerospike', cat:'C', name:'Aerospike-Antrieb', mass:2.6, fuel:0, fuelType:'liquid', thrust:620, isp:375,
    rel:95, cost:140000, tech:'T5_SHUTTLE_MK2', h:2.6, w:2.4, fn:['engine','anyFuel'],
    desc:'Allround-Antrieb: arbeitet in Atmosphäre und Vakuum gleich gut.' },
  { id:'eng_nuc', cat:'C', name:'Nuklear-Triebwerk „Nerva“', mass:3.0, fuel:0, fuelType:'liquid', thrust:90, isp:780,
    rel:92, cost:110000, tech:'T5_ION_NUC', h:2.8, w:2.0, fn:['engine','vac','nuclear'],
    desc:'Nuklearer Antrieb mit enormem Isp für interplanetare Transfers.' },
  { id:'eng_ion', cat:'C', name:'Ionen-Triebwerk', mass:0.4, fuel:0, fuelType:'xenon', thrust:8, isp:3200,
    rel:98, cost:65000, tech:'T5_ION_NUC', h:1.0, w:1.0, fn:['engine','vac','ion'],
    desc:'Winziger Schub, gigantischer Isp. Braucht viel Strom.' },

  /* ---------- D: Struktur, Trenner & Frachtbuchten (9) ---------- */
  { id:'str_dec_s', cat:'D', name:'Stufentrenner S', mass:0.15, cost:1500, tech:'T0_START',
    h:0.3, w:1.2, fn:['decoupler'], desc:'Trennt kleine Stufen sauber ab.' },
  { id:'str_rad_dec', cat:'D', name:'Radial-Trenner (Paar)', mass:0.25, cost:2500, tech:'T1_BOOSTER',
    h:0.4, w:1.6, fn:['decoupler','radialDec'], desc:'Wirft seitliche Booster ab.' },
  { id:'str_fairing_s', cat:'D', name:'Nutzlastverkleidung S', mass:0.30, cost:3000, tech:'T1_LIQUID',
    h:3.0, w:1.8, fn:['fairing'], payload:2, desc:'Schützt bis 2 t Nutzlast (-30 % Luftwiderstand).' },
  { id:'str_dec_m', cat:'D', name:'Stufentrenner M', mass:0.40, cost:4000, tech:'T3_HEAVY',
    h:0.5, w:2.0, fn:['decoupler'], desc:'Trenner für mittlere und große Stufen.' },
  { id:'str_fairing_m', cat:'D', name:'Nutzlastverkleidung L', mass:0.80, cost:8500, tech:'T3_HEAVY',
    h:5.0, w:2.8, fn:['fairing'], payload:10, desc:'Schützt bis 10 t Nutzlast.' },
  { id:'str_dock', cat:'D', name:'Andockadapter', mass:0.30, cost:9000, tech:'T3_MULTICREW',
    h:0.6, w:1.2, fn:['dock'], desc:'Pflicht für Raumstationen und Rettungsmissionen.' },
  { id:'sh_cargo_s', cat:'D', name:'Mini-Frachtbucht (Gleiter)', mass:1.20, cost:25000, tech:'T3_GLIDER',
    h:2.4, w:3.0, fn:['cargo','glider'], payload:2, desc:'Fasst bis 2 t Nutzlast im Gleiter.' },
  { id:'sh_cargo_l', cat:'D', name:'Shuttle-Frachtbucht', mass:3.00, cost:70000, tech:'T4_SHUTTLE',
    h:4.0, w:4.0, fn:['cargo','orbiter','arm'], payload:8, desc:'Bis 8 t Fracht, inklusive Roboterarm (Satellitenbergung).' },
  { id:'str_dec_l', cat:'D', name:'Schwerlast-Adapter XL', mass:0.90, cost:10000, tech:'T4_STATION',
    h:1.0, w:3.0, fn:['decoupler','xlAdapter'], desc:'Verbindet Stationsmodule und XL-Stufen.' },

  /* ---------- E: Aerodynamik, Wiedereintritt & Landung (12) ---------- */
  { id:'aero_fin_s', cat:'E', name:'Steuerflossen S (4er-Set)', mass:0.15, cost:1000, tech:'T0_START',
    h:1.0, w:0.8, fn:['fin'], desc:'Stabilität in der Atmosphäre.' },
  { id:'rec_chute_s', cat:'E', name:'Fallschirm S', mass:0.10, cost:1000, tech:'T0_START',
    h:1.0, w:1.2, fn:['chute'], chute:2.5, desc:'Landet sicher bis 2,5 t.' },
  { id:'aero_fin_m', cat:'E', name:'Steuerflossen M (4er-Set)', mass:0.35, cost:3000, tech:'T1_BOOSTER',
    h:1.4, w:1.0, fn:['fin'], desc:'Aktive Steuerung für schwere Starts.' },
  { id:'rec_heat_s', cat:'E', name:'Hitzeschild S', mass:0.25, cost:2500, tech:'T1_RECOVERY',
    h:0.5, w:1.4, fn:['heat'], heatMax:3, desc:'Wiedereintritt bis 3 t.' },
  { id:'rec_chute_m', cat:'E', name:'Fallschirm M (Kapsel)', mass:0.25, cost:3500, tech:'T2_CREW',
    h:1.2, w:1.6, fn:['chute'], chute:6, desc:'Landet sicher bis 6 t.' },
  { id:'rec_heat_m', cat:'E', name:'Hitzeschild M', mass:0.60, cost:7000, tech:'T3_MULTICREW',
    h:0.8, w:2.2, fn:['heat','heatM'], heatMax:8, desc:'Wiedereintritt bis 8 t, auch aus Mondrückkehr.' },
  { id:'rec_chute_l', cat:'E', name:'Schwerlast-Fallschirm-Set', mass:0.50, cost:6500, tech:'T3_MULTICREW',
    h:1.4, w:2.0, fn:['chute'], chute:12, desc:'Bergt Booster bis 12 t Trockenmasse.' },
  { id:'rec_legs_s', cat:'E', name:'Landebeine S (4er-Set)', mass:0.30, cost:4500, tech:'T3_GLIDER',
    h:0.6, w:1.6, fn:['legs'], desc:'Sonden und kleine Lander.' },
  { id:'sh_wing_test', cat:'E', name:'Gleiter-Flügelset (Klein)', mass:1.80, cost:38000, tech:'T3_GLIDER',
    h:1.0, w:6.0, fn:['wing','heat','glider'], heatMax:8, desc:'Landebahn-Landung bis 8 t.' },
  { id:'sh_wings', cat:'E', name:'Shuttle-Deltaflügel + Fahrwerk', mass:4.00, cost:90000, tech:'T4_SHUTTLE',
    h:1.4, w:9.0, fn:['wing','heat','orbiter'], heatMax:30, desc:'Hitzekacheln und Fahrwerk, Landung bis 30 t.' },
  { id:'rec_legs_l', cat:'E', name:'Schwerlast-Landebeine', mass:0.90, cost:14000, tech:'T4_LANDER',
    h:1.0, w:2.0, fn:['legs'], desc:'Mondlander und landende Booster.' },
  { id:'aero_gridfins', cat:'E', name:'Gitterflossen (Grid Fins)', mass:0.45, cost:16000, tech:'T5_REUSE_BOOSTER',
    h:0.8, w:1.8, fn:['gridfin'], desc:'Punktgenaue Booster-Landung.' },

  /* ---------- F: Systeme, Sicherheit & Wissenschaft (13) ---------- */
  { id:'sci_thermo', cat:'F', name:'Atmosphären-Sensor', mass:0.10, cost:2000, tech:'T0_START',
    h:0.4, w:0.5, fn:['science','sensor'], desc:'+10 FP pro neuem Höhenbereich.' },
  { id:'sys_rcs_s', cat:'F', name:'Reaktionsrad / RCS-Kit', mass:0.20, cost:3000, tech:'T1_RECOVERY',
    h:0.5, w:0.6, fn:['rcs'], desc:'Steuerung im Vakuum.' },
  { id:'sys_batt_s', cat:'F', name:'Batteriepack S', mass:0.15, cost:1500, tech:'T1_RECOVERY',
    h:0.4, w:0.8, battery:200, fn:['battery','power'], desc:'+200 Strom.' },
  { id:'sys_solar_s', cat:'F', name:'Solarpanel S (Paar)', mass:0.15, cost:3000, tech:'T1_RECOVERY',
    h:0.6, w:1.4, power:10, fn:['solar','power'], desc:'+10 Strom/s.' },
  { id:'sys_les', cat:'F', name:'Fluchtturm (LES)', mass:0.50, cost:6000, tech:'T2_CREW',
    h:1.6, w:1.0, fn:['les'], desc:'Rettet die Crew zu 95 % bei einer Explosion.' },
  { id:'sys_ant_s', cat:'F', name:'Orbit-Antenne', mass:0.10, cost:2500, tech:'T2_ORBIT',
    h:0.4, w:0.8, fn:['antenna'], desc:'Pflicht für LEO-/GEO-Sonden.' },
  { id:'sci_orb_lab', cat:'F', name:'Orbital-Forschungsmodul', mass:0.60, cost:15000, tech:'T2_SCIENCE',
    h:1.0, w:1.0, fn:['science','lab'], fpFlat:30, desc:'+30 FP bei Orbitalmissionen.' },
  { id:'sys_solar_m', cat:'F', name:'Solarflügel M (Paar)', mass:0.35, cost:7500, tech:'T2_SCIENCE',
    h:1.0, w:2.4, power:35, fn:['solar','power'], desc:'+35 Strom/s.' },
  { id:'sys_ant_l', cat:'F', name:'Tiefenraum-Parabolantenne', mass:0.35, cost:12000, tech:'T3_DEEP_PROBE',
    h:0.6, w:2.0, fn:['antenna','deepAntenna'], desc:'Pflicht für Mond- und Marsmissionen.' },
  { id:'sci_rover_kit', cat:'F', name:'Rover-Forschungspaket', mass:1.20, cost:40000, tech:'T3_DEEP_PROBE',
    h:0.8, w:1.4, fn:['science','rover'], fpFlat:120, desc:'+120 FP auf Mond und Mars.' },
  { id:'sci_station_hab', cat:'F', name:'Raumstations-Habitat', mass:5.00, cost:120000, tech:'T4_STATION',
    h:3.0, w:3.0, fn:['station','science'], desc:'Passiv: +20 FP und +15.000 $ pro Monat.' },
  { id:'sys_solar_l', cat:'F', name:'Stations-Solararray', mass:0.80, cost:22000, tech:'T4_STATION',
    h:1.0, w:4.0, power:120, fn:['solar','power'], desc:'+120 Strom/s.' },
  { id:'sys_batt_l', cat:'F', name:'Hochleistungs-Akku', mass:0.50, cost:8000, tech:'T4_STATION',
    h:0.6, w:1.2, battery:1000, fn:['battery','power'], desc:'+1000 Strom.' }
];

const PART_BY_ID = {};
PARTS.forEach(p => { PART_BY_ID[p.id] = p; });

/* -------------------------------------------------------------------------
   TECH-BAUM (18 Knoten)
   x = Tier-Spalte, y = Zeilenposition für das Baum-Layout
   ------------------------------------------------------------------------- */
const TECH = [
  { id:'T0_START', tier:0, name:'Höhenforschung', cost:0, req:[], x:0, y:1.6,
    desc:'Basisausrüstung für Höhenforschungsraketen.' },
  { id:'T1_LIQUID', tier:1, name:'Flüssigantrieb', cost:25, req:['T0_START'], x:1, y:0.35,
    desc:'Drosselbare Flüssigkeitstriebwerke und größere Tanks.' },
  { id:'T1_RECOVERY', tier:1, name:'Bergung & Systeme', cost:25, req:['T0_START'], x:1, y:1.6,
    desc:'Hitzeschilde, RCS, Batterien und Solarpanels.' },
  { id:'T1_BOOSTER', tier:1, name:'Booster-Technik', cost:30, req:['T0_START'], x:1, y:2.9,
    desc:'Radiale Feststoffbooster für mehr Startschub.' },
  { id:'T2_ORBIT', tier:2, name:'Orbital-Antrieb', cost:60, req:['T1_LIQUID'], x:2, y:0.2,
    desc:'Vakuumtriebwerke, große Tanks und Orbit-Antennen.' },
  { id:'T2_CREW', tier:2, name:'Bemannte Kapsel', cost:60, req:['T1_RECOVERY'], x:2, y:1.5,
    desc:'Erste bemannte Kapsel samt Rettungssystem.' },
  { id:'T2_SCIENCE', tier:2, name:'Weltraumforschung', cost:55, req:['T1_RECOVERY'], x:2, y:3.0,
    desc:'Forschungssonde, Orbitallabor und große Solarflügel.' },
  { id:'T3_HEAVY', tier:3, name:'Schwerlastraketen', cost:120, req:['T2_ORBIT','T1_BOOSTER'], x:3, y:0.2,
    desc:'XL-Tanks, starke Triebwerke und große Verkleidungen.' },
  { id:'T3_MULTICREW', tier:3, name:'Mehrpersonen-Flug', cost:130, req:['T2_CREW','T2_ORBIT'], x:3, y:1.5,
    desc:'3-Mann-Kapsel, Andockadapter und Mond-Hitzeschild.' },
  { id:'T3_GLIDER', tier:3, name:'Wiedereintritts-Gleiter', cost:140, req:['T2_CREW','T1_RECOVERY'], x:3, y:2.5,
    desc:'Flügel, Frachtbucht und Landebeine für Gleitlandungen.' },
  { id:'T3_DEEP_PROBE', tier:3, name:'Tiefenraum-Sonden', cost:110, req:['T2_SCIENCE','T2_ORBIT'], x:3, y:3.45,
    desc:'Parabolantenne, Vakuumtriebwerk V-2, Rover-Kit.' },
  { id:'T4_SHUTTLE', tier:4, name:'Spaceshuttle-Orbiter', cost:260, req:['T3_GLIDER','T3_MULTICREW'], x:4, y:2.1,
    desc:'Cockpit, Deltaflügel, Frachtbucht und OMS.' },
  { id:'T4_SHUTTLE_PROP', tier:4, name:'Kryo-Antrieb & Groß-SRB', cost:240, req:['T3_HEAVY','T3_GLIDER'], x:4, y:0.2,
    desc:'RS-25-Trio, externer Cryo-Tank und Titan-SRB.' },
  { id:'T4_LANDER', tier:4, name:'Mondlandung', cost:220, req:['T3_HEAVY','T3_MULTICREW'], x:4, y:1.2,
    desc:'Landemodul, Lander-Triebwerk und Schwerlast-Landebeine.' },
  { id:'T4_STATION', tier:4, name:'Raumstationen', cost:230, req:['T3_MULTICREW','T2_SCIENCE'], x:4, y:3.3,
    desc:'Habitat, große Solararrays und XL-Adapter.' },
  { id:'T5_REUSE_BOOSTER', tier:5, name:'Landende Booster', cost:450, req:['T4_SHUTTLE_PROP'], x:5, y:0.2,
    desc:'Raptor-Reus und Gitterflossen für propulsive Landungen.' },
  { id:'T5_SHUTTLE_MK2', tier:5, name:'Next-Gen Star-Shuttle', cost:500, req:['T4_SHUTTLE','T4_SHUTTLE_PROP'], x:5, y:2.1,
    desc:'Mk2-Cockpit und Aerospike-Antrieb.' },
  { id:'T5_ION_NUC', tier:5, name:'Interplanetare Antriebe', cost:480, req:['T3_DEEP_PROBE','T4_LANDER'], x:5, y:3.45,
    desc:'Ionen- und Nukleartriebwerk, Xenon-Tanks.' }
];

const TECH_BY_ID = {};
TECH.forEach(t => {
  TECH_BY_ID[t.id] = t;
  t.unlocks = PARTS.filter(p => p.tech === t.id).map(p => p.id);
});
const TECH_ORDER = TECH.map(t => t.id);

/* -------------------------------------------------------------------------
   GEBÄUDE (7) mit je 4 Stufen
   levels[0] = Stufe 1 (Startzustand)
   ------------------------------------------------------------------------- */
const BUILDINGS = [
  { id:'vab', name:'Montagehalle (VAB)', icon:'🏗', desc:'Begrenzt Teileanzahl und Bauhöhe deiner Raketen.',
    levels:[
      { cost:0,      label:'8 Teile / 15 m',      eff:{ maxParts:8,   maxHeight:15 } },
      { cost:60000,  label:'16 Teile / 28 m',     eff:{ maxParts:16,  maxHeight:28 } },
      { cost:180000, label:'30 Teile / 45 m',     eff:{ maxParts:30,  maxHeight:45 } },
      { cost:450000, label:'Unbegrenzt',          eff:{ maxParts:999, maxHeight:999 } }
    ] },
  { id:'pad', name:'Startrampe', icon:'🚀', desc:'Maximale Startmasse deiner Rakete.',
    levels:[
      { cost:0,      label:'15 t Startmasse',     eff:{ maxMass:15 } },
      { cost:50000,  label:'45 t Startmasse',     eff:{ maxMass:45 } },
      { cost:160000, label:'150 t Startmasse',    eff:{ maxMass:150 } },
      { cost:420000, label:'500 t Startmasse',    eff:{ maxMass:500 } }
    ] },
  { id:'control', name:'Kontrollzentrum', icon:'🎛', desc:'Gleichzeitige Aufträge, Wettervorhersage, Autopilot.',
    levels:[
      { cost:0,      label:'2 Aufträge',                       eff:{ maxContracts:2 } },
      { cost:45000,  label:'4 Aufträge',                       eff:{ maxContracts:4 } },
      { cost:130000, label:'6 Aufträge + Wettervorhersage',    eff:{ maxContracts:6, forecast:true } },
      { cost:320000, label:'8 Aufträge + Autopilot (+5 % Zuverl.)', eff:{ maxContracts:8, forecast:true, autopilot:true, relBonus:0.05 } }
    ] },
  { id:'lab', name:'Forschungslabor', icon:'🔬', desc:'Maximal erforschbares Tech-Tier und FP-Bonus.',
    levels:[
      { cost:0,      label:'Tier 1',            eff:{ maxTier:1, fpBonus:0 } },
      { cost:70000,  label:'Tier 3, +10 % FP',  eff:{ maxTier:3, fpBonus:0.10 } },
      { cost:200000, label:'Tier 4, +20 % FP',  eff:{ maxTier:4, fpBonus:0.20 } },
      { cost:500000, label:'Tier 5, +35 % FP',  eff:{ maxTier:5, fpBonus:0.35 } }
    ] },
  { id:'crew', name:'Astronautenkomplex', icon:'👨‍🚀', desc:'Crew-Kapazität und Training.',
    levels:[
      { cost:0,      label:'Gesperrt (0 Crew)',        eff:{ maxCrew:0 } },
      { cost:65000,  label:'4 Astronauten',            eff:{ maxCrew:4 } },
      { cost:160000, label:'10 Astronauten + Training', eff:{ maxCrew:10, training:true } },
      { cost:350000, label:'20 Astronauten + 10 % Crew-Zuverl.', eff:{ maxCrew:20, training:true, relBonus:0.10 } }
    ] },
  { id:'runway', name:'Landebahn & Hangar', icon:'🛬', desc:'Voraussetzung für Shuttle-Orbiter und Gleiter.',
    levels:[
      { cost:0,      label:'Nicht vorhanden',               eff:{ built:false, slots:0, maint:0 } },
      { cost:150000, label:'1 Orbiter-Platz, Wartung 10 %', eff:{ built:true, slots:1, maint:0.10 } },
      { cost:350000, label:'3 Plätze, Wartung 8 %',         eff:{ built:true, slots:3, maint:0.08 } },
      { cost:700000, label:'6 Plätze, Wartung 6 %',         eff:{ built:true, slots:6, maint:0.06 } }
    ] },
  { id:'recovery', name:'Bergungsteam', icon:'🛟', desc:'Rückerstattung geborgener Bauteile.',
    levels:[
      { cost:0,      label:'40 % Bergungswert',              eff:{ recover:0.40 } },
      { cost:40000,  label:'55 % Bergungswert',              eff:{ recover:0.55 } },
      { cost:120000, label:'70 % Bergungswert',              eff:{ recover:0.70 } },
      { cost:280000, label:'85 % + Schnellbergung',          eff:{ recover:0.85, fast:true } }
    ] }
];

const BUILDING_BY_ID = {};
BUILDINGS.forEach(b => BUILDING_BY_ID[b.id] = b);

/* -------------------------------------------------------------------------
   AUFTRÄGE — 16 Kern-Aufträge
   requires: heat, heatM, chute, antenna, deepAntenna, dock, cargo, arm,
             lander, rover, wing, orbiter, shuttleCockpit, runway,
             xlAdapter, power, capsule, rcs, science
   ------------------------------------------------------------------------- */
const CONTRACTS = [
  { id:'c_alt20', tier:0, title:'Höhenrekord (20 km)', client:'AeroClub Nord',
    dv:900, payload:0, crew:0, kind:'altitude', targetAlt:20, days:20,
    pay:22000, fp:15, rep:3, requires:[], bonus:{ type:'cheap', value:12000, label:'Startkosten unter 12.000 $' },
    desc:'Eine einfache Höhenforschungsrakete soll die 20-km-Marke knacken.' },
  { id:'c_weather', tier:0, title:'Wetterballon-Sonde (60 km)', client:'Wetterdienst Meteo',
    dv:1600, payload:0.2, crew:0, kind:'altitude', targetAlt:60, days:24,
    pay:32000, fp:20, rep:4, requires:[], bonus:{ type:'science', label:'Atmosphären-Sensor an Bord' },
    desc:'Messdaten aus der Stratosphäre. Ein Sensor an Bord bringt Bonus-FP.' },
  { id:'c_karman', tier:1, title:'Kármán-Linie überqueren (100 km)', client:'Raumfahrtbehörde',
    dv:2100, payload:0.3, crew:0, kind:'altitude', targetAlt:100, days:28,
    pay:50000, fp:30, rep:5, requires:[], bonus:{ type:'cheap', value:30000, label:'Startkosten unter 30.000 $' },
    desc:'Der offizielle Eintritt in den Weltraum. Flüssigantrieb hilft enorm.' },
  { id:'c_heatshield', tier:1, title:'Hitzeschild-Test (Suborbital + Bergung)', client:'Institut für Materialforschung',
    dv:2200, payload:0.5, crew:0, kind:'recover', targetAlt:80, days:30,
    pay:65000, fp:35, rep:6, requires:['heat','chute'], bonus:{ type:'recoverAll', label:'Alle Stufen bergen' },
    desc:'Ein Hitzeschild muss den Wiedereintritt überstehen — und geborgen werden.' },
  { id:'c_leo', tier:2, title:'Kleinsatellit in LEO (150 km)', client:'OrbitalNet GmbH',
    dv:3500, payload:1.0, crew:0, kind:'orbit', targetAlt:150, days:35,
    pay:125000, fp:55, rep:8, requires:['antenna','power'], bonus:{ type:'science', label:'Wissenschaftsnutzlast an Bord' },
    desc:'Ein Kommunikationssatellit muss in einen stabilen Orbit.' },
  { id:'c_crew_sub', tier:2, title:'Erster Mensch im All (Suborbital)', client:'Regierung',
    dv:2300, payload:0, crew:1, kind:'altitude', targetAlt:100, days:40,
    pay:110000, fp:65, rep:12, requires:['capsule','heat','chute'], bonus:{ type:'cheap', value:80000, label:'Startkosten unter 80.000 $' },
    desc:'Ein Astronaut soll die Kármán-Linie erreichen und sicher landen.' },
  { id:'c_crew_orbit', tier:2, title:'Bemannter Orbit-Flug', client:'Regierung',
    dv:3600, payload:0, crew:1, kind:'orbit', targetAlt:160, days:45,
    pay:175000, fp:80, rep:15, requires:['capsule','heat','chute','rcs'],
    bonus:{ type:'recoverAll', label:'Kapsel sicher bergen' },
    desc:'Ein vollständiger Erdumlauf mit einem Astronauten an Bord.' },
  { id:'c_geo', tier:3, title:'Kommunikationssatellit (GEO)', client:'TeleSats AG',
    dv:5200, payload:1.5, crew:0, kind:'geo', targetAlt:35786, days:50,
    pay:240000, fp:110, rep:10, requires:['antenna','power'], bonus:{ type:'science', label:'Zusätzliche Forschungsnutzlast' },
    desc:'Geostationärer Orbit: ein Satellit, der über einem Punkt steht.' },
  { id:'c_moonfly', tier:3, title:'Mond-Vorbeiflug (Sonde)', client:'Deep Space Institute',
    dv:5000, payload:1.0, crew:0, kind:'moon', targetAlt:100, days:55,
    pay:260000, fp:140, rep:12, requires:['deepAntenna'], bonus:{ type:'science', label:'Kamera-Nutzlast aktiv' },
    desc:'Eine Sonde soll den Mond umrunden und Bilder zurücksenden.' },
  { id:'c_glider', tier:3, title:'Gleiter-Testflug (Wiedereintritt)', client:'Luftfahrtbundesamt',
    dv:3600, payload:0, crew:2, kind:'glide', targetAlt:150, days:55,
    pay:290000, fp:150, rep:14, requires:['wing','runway','chute'],
    bonus:{ type:'cheap', value:200000, label:'Startkosten unter 200.000 $' },
    desc:'Ein geflügelter Gleiter muss auf der Landebahn aufsetzen.' },
  { id:'c_shuttle_sat', tier:4, title:'Shuttle: Doppel-Satellit + Crew', client:'OrbitalNet GmbH',
    dv:3800, payload:5.0, crew:4, kind:'orbit', targetAlt:180, days:60,
    pay:420000, fp:180, rep:15, requires:['orbiter','cargo','runway','shuttleCockpit'],
    bonus:{ type:'recoverAll', label:'Orbiter wiederverwenden' },
    desc:'Zwei Satelliten aus der Frachtbucht aussetzen — mit vier Astronauten.' },
  { id:'c_shuttle_salvage', tier:4, title:'Shuttle: Defekten Satelliten bergen', client:'Versicherung StarAssure',
    dv:4000, payload:3.0, crew:2, kind:'orbit', targetAlt:200, days:60,
    pay:460000, fp:200, rep:18, requires:['orbiter','cargo','arm','runway','shuttleCockpit'],
    bonus:{ type:'cheap', value:300000, label:'Startkosten unter 300.000 $' },
    desc:'Mit dem Roboterarm einen ausgefallenen Satelliten einfangen und zurückbringen.' },
  { id:'c_station_mod', tier:4, title:'Raumstations-Modul liefern (LEO)', client:'Internationale Raumstation',
    dv:4000, payload:7.0, crew:0, kind:'dock', targetAlt:220, days:65,
    pay:520000, fp:220, rep:20, requires:['dock','xlAdapter','power'],
    bonus:{ type:'science', label:'Forschungsmodul mitgeliefert' },
    desc:'Ein 7-Tonnen-Modul muss präzise an die Station andocken.' },
  { id:'c_moon_land', tier:4, title:'Bemannte Mondlandung & Rückkehr', client:'Regierung',
    dv:7500, payload:0, crew:2, kind:'moonLand', targetAlt:100, days:80,
    pay:750000, fp:350, rep:30, requires:['lander','heatM','deepAntenna','chute'],
    bonus:{ type:'recoverAll', label:'Beide Astronauten gesund zurück' },
    desc:'Der Höhepunkt der Karriere: zwei Menschen betreten den Mond.' },
  { id:'c_mars_rover', tier:5, title:'Mars-Rover absetzen', client:'Mars Society',
    dv:7200, payload:3.5, crew:0, kind:'mars', targetAlt:100, days:120,
    pay:850000, fp:420, rep:25, requires:['deepAntenna','rover','heatM'],
    bonus:{ type:'science', label:'Rover-Forschungspaket aktiv' },
    desc:'Ein Rover landet auf dem Mars und beginnt die Erkundung.' },
  { id:'c_tourism', tier:5, title:'Weltraum-Tourismus (Shuttle-Flug)', client:'AstraTours',
    dv:3700, payload:0, crew:6, kind:'orbit', targetAlt:170, days:45,
    pay:550000, fp:100, rep:12, requires:['shuttleCockpit','runway','orbiter','capsule'],
    bonus:{ type:'cheap', value:400000, label:'Startkosten unter 400.000 $' },
    desc:'Sechs zahlende Gäste wollen einmal die Erde von oben sehen.' }
];

/* -------------------------------------------------------------------------
   PROZEDURALER AUFTRAGSGENERATOR (wiederholbare Varianten)
   ------------------------------------------------------------------------- */
const CONTRACT_TEMPLATES = [
  /* Tier 0/1: immer spielbar, ohne Nutzlast und ohne Spezialteile */
  { kind:'sounding', tier:0, names:['Höhenforschung','Sondensonde','Wetterrakete','Schallmesstrupp'],
    clients:['AeroClub Nord','Wetterdienst Meteo','Höhenlabor','Forschungsinstitut'], dv:1300, payload:0, crew:0,
    kindType:'altitude', alt:55, pay:34000, fp:20, rep:4, requires:[] },
  { kind:'test',     tier:0, names:['Bauteil-Test','Trennsystem-Test','Drucktest','Tank-Validierung'],
    clients:['AeroTech','Qualitätssicherung','Institut für Materialforschung'], dv:1900, payload:0, crew:0,
    kindType:'altitude', alt:80, pay:45000, fp:28, rep:5, requires:[] },
  { kind:'suborb',   tier:1, names:['Suborbitaler Test','Aerodynamik-Kurzflug','Grenzschicht-Messung'],
    clients:['AeroTech','Institut für Materialforschung'], dv:2200, payload:0, crew:0,
    kindType:'altitude', alt:95, pay:58000, fp:34, rep:6, requires:[] },
  { kind:'sat',      tier:2, names:['Wetterbeobachtung','GPS-Konstellation','Kommunikationsrelais','Erdbeobachtung','Radio-Amateur-Satellit'],
    clients:['Meteo Global','NavSys','TeleSats AG','EarthWatch','AMSAT'], dv:3400, payload:0.8, crew:0, kindType:'orbit', alt:150, pay:105000, fp:45, rep:6, requires:['antenna','power'] },
  { kind:'crewtrip', tier:2, names:['Astronauten-Transport','Kurzzeit-Orbit','Crew-Rotation'],
    clients:['Raumfahrtbehörde','Orbital Dynamics'], dv:3600, payload:0, crew:1, kindType:'orbit', alt:160, pay:165000, fp:70, rep:11, requires:['capsule','heat','chute','rcs'] },
  { kind:'tour',     tier:3, names:['Touristenflug','VIP-Orbit','Hochzeitsflug im All'],
    clients:['AstraTours','Starlight Travel'], dv:3600, payload:0, crew:2, kindType:'orbit', alt:170, pay:230000, fp:55, rep:8, requires:['capsule','heat','chute','rcs'] },
  { kind:'rescue',   tier:3, names:['Rettungsmission','Bergung von Trümmern','Nothilfe im Orbit'],
    clients:['Versicherung StarAssure','Suchkommando'], dv:3900, payload:1, crew:2, kindType:'dock', alt:200, pay:340000, fp:150, rep:16, requires:['dock','arm','capsule'] },
  { kind:'resupply', tier:3, names:['Versorgungsflug','Treibstofflieferung','Stationslogistik'],
    clients:['Internationale Raumstation','Orbital Logistics'], dv:4000, payload:4.5, crew:0, kindType:'dock', alt:200, pay:390000, fp:170, rep:16, requires:['dock','power'] },
  { kind:'military', tier:4, names:['Geheimauftrag: Aufklärung','Militärischer Beobachtungssatellit','Klassifizierter Start'],
    clients:['VS-9 Kommando'], dv:3700, payload:1.2, crew:0, kindType:'orbit', alt:250, pay:480000, fp:90, rep:14, requires:['antenna','power','capsule'] },
  { kind:'deep',     tier:4, names:['Asteroiden-Sonde','Jupiter-Vorbeiflug','Sonnenobservatorium'],
    clients:['Deep Space Institute'], dv:6800, payload:1.5, crew:0, kindType:'moon', alt:100, pay:620000, fp:330, rep:20, requires:['deepAntenna','power'] }
];

let __genContractId = 0;

function makeGeneratedContract(t, rep) {
  const name = t.names[Math.floor(Math.random() * t.names.length)];
  const client = t.clients[Math.floor(Math.random() * t.clients.length)];
  const scale = 1 + Math.min(0.6, rep / 160);
  const alt = t.kindType === 'altitude' ? Math.round(t.alt * (0.85 + Math.random() * 0.3)) : t.alt;
  const pay = Math.round(t.pay * scale * (0.9 + Math.random() * 0.2) / 1000) * 1000;
  return {
    id: 'g_' + t.kind + '_' + Date.now().toString(36) + '_' + (++__genContractId),
    tier: t.tier,
    title: name + (t.kindType === 'orbit' ? ' (LEO)' : ' (' + alt + ' km)'),
    client, generated: true,
    dv: Math.round(t.dv * (0.95 + Math.random() * 0.15)),
    payload: t.payload, crew: t.crew,
    kind: t.kindType, targetAlt: alt,
    days: 25 + Math.floor(Math.random() * 30),
    pay, fp: Math.round(t.fp * (0.9 + Math.random() * 0.2)), rep: t.rep,
    requires: t.requires.slice(),
    bonus: Math.random() < 0.5
      ? { type: 'cheap', value: Math.round(pay * 0.7 / 1000) * 1000, label: 'Startkosten unter ' + Math.round(pay * 0.7 / 1000) * 1000 + ' $' }
      : { type: 'recoverAll', label: 'Alle Stufen bergen' },
    desc: 'Wiederholbarer Auftrag von ' + client + '.'
  };
}

function generateContracts(game) {
  const out = [];
  const rep = game.rep || 0;
  const maxTier = Math.min(5, Math.max(0, Math.floor(rep / 22) + 1));
  const pool = CONTRACT_TEMPLATES.filter(t => t.tier <= maxTier);
  if (!pool.length) return out;

  /* Immer mindestens ein Auftrag, der ohne Nutzlast und Spezialteile fliegbar ist.
     So kann das Brett nie unspielbar werden (Softlock-Schutz). */
  const easy = pool.filter(t => t.payload === 0 && (t.requires || []).length === 0);
  if (easy.length) {
    out.push(makeGeneratedContract(easy[Math.floor(Math.random() * easy.length)], rep));
    if (easy.length > 1 && Math.random() < 0.55) {
      out.push(makeGeneratedContract(easy[Math.floor(Math.random() * easy.length)], rep));
    }
  }
  const extra = Math.random() < 0.5 ? 1 : 2;
  for (let i = 0; i < extra; i++) {
    out.push(makeGeneratedContract(pool[Math.floor(Math.random() * pool.length)], rep));
  }
  return out;
}

/* -------------------------------------------------------------------------
   WETTER
   ------------------------------------------------------------------------- */
const WEATHERS = [
  { id:'clear', name:'Klar',     icon:'☀️', risk:0.00, desc:'Ideale Bedingungen. Kein Risiko.' },
  { id:'wind',  name:'Starker Wind', icon:'💨', risk:0.12, desc:'Leichte Kursabweichung, +12 % Defektrate.' },
  { id:'storm', name:'Gewitter', icon:'⛈️', risk:0.32, desc:'Blitze und Scherwinde. +32 % Defektrate.' }
];

function rollWeather(forecast) {
  const r = Math.random();
  let w;
  if (r < 0.6) w = WEATHERS[0];
  else if (r < 0.88) w = WEATHERS[1];
  else w = WEATHERS[2];
  if (forecast && w.id === 'storm' && Math.random() < 0.5) w = WEATHERS[1];
  return w;
}

/* -------------------------------------------------------------------------
   ZUFALLSEREIGNISSE
   ------------------------------------------------------------------------- */
const EVENTS = [
  { id:'bad_part', title:'Qualitätsmangel bei einem Bauteil', icon:'⚠️',
    text:'Die Endkontrolle meldet Haarrisse in einer Charge der Treibstoffventile.',
    options:[
      { id:'repair', label:'Verschieben & reparieren', desc:'+1 Tag Bauzeit, dauerhaft +2 % Zuverlässigkeit für diesen Flug.' },
      { id:'risky',  label:'Risiko eingehen', desc:'Keine Verzögerung, aber -8 % Zuverlässigkeit beim nächsten Start.' }
    ] },
  { id:'weather', title:'Wetterumschwung am Starttag', icon:'🌩️',
    text:'Ein Gewitter zieht über das Startgelände. Die Startleitung ist nervös.',
    options:[
      { id:'delay',  label:'Start verschieben (+1 Tag)', desc:'Sicherer Start bei klarem Wetter.' },
      { id:'gamble', label:'Trotzdem starten', desc:'+25 % Defektrate in dieser Mission.' }
    ] },
  { id:'grant', title:'Regierungsförderung', icon:'💰',
    text:'Dein Programm erhält eine unerwartete Forschungsförderung.',
    options:[ { id:'accept', label:'Förderung annehmen', desc:'+35.000 $ und +10 FP.' } ] },
  { id:'cut', title:'Budgetkürzung', icon:'📉',
    text:'Der Haushaltsausschuss kürzt dein Budget für dieses Quartal.',
    options:[
      { id:'accept', label:'Hinnehmen', desc:'-20.000 $.' },
      { id:'lobby',  label:'Lobbyarbeit (-15 FP)', desc:'Kürzung abwenden, kostet 15 Forschungspunkte.' }
    ] },
  { id:'strike', title:'Streik in der Zulieferfabrik', icon:'🛠️',
    text:'Die Triebwerkszulieferer streiken. Teile werden knapp.',
    options:[
      { id:'wait', label:'Abwarten', desc:'+2 Tage Bauzeit.' },
      { id:'pay',  label:'Prämie zahlen (-12.000 $)', desc:'Produktion läuft weiter.' }
    ] },
  { id:'solarstorm', title:'Sonnensturm', icon:'☢️',
    text:'Ein starker Sonnensturm stört Kommunikation und Elektronik.',
    options:[
      { id:'shield', label:'Abschirmung nachrüsten (-10.000 $)', desc:'Kein Risiko.' },
      { id:'ignore', label:'Ignorieren', desc:'+18 % Defektrate bei Satellitenmissionen.' }
    ] },
  { id:'rival', title:'Konkurrenz-Agentur', icon:'🏁',
    text:'Eine rivalisierende Agentur hat Interesse an einem deiner offenen Aufträge.',
    options:[ { id:'accept', label:'Zur Kenntnis nehmen', desc:'Ein zufälliger offener Auftrag verschwindet.' } ] }
];

/* -------------------------------------------------------------------------
   MEILENSTEINE
   ------------------------------------------------------------------------- */
const MILESTONES = [
  { id:'first_launch', name:'Erster Start',        desc:'Eine Rakete von der Rampe lassen.', check:g=>g.stats.launches>=1 },
  { id:'first_success', name:'Erster Erfolg',      desc:'Eine Mission erfolgreich abschließen.', check:g=>g.stats.successes>=1 },
  { id:'karman', name:'Weltraum erreicht',         desc:'Die Kármán-Linie (100 km) überqueren.', check:g=>g.stats.maxAlt>=100 },
  { id:'orbit', name:'Orbit-Pionier',              desc:'Einen Satelliten in den Orbit bringen.', check:g=>g.stats.orbits>=1 },
  { id:'moon', name:'Mondfahrer',                   desc:'Eine Mondmission abschließen.', check:g=>g.stats.moons>=1 },
  { id:'shuttle', name:'Shuttle-Kapitän',          desc:'Einen Orbiter landen und in den Hangar bringen.', check:g=>g.stats.shuttleLandings>=1 },
  { id:'fleet', name:'Flottenchef',                 desc:'3 Orbiter gleichzeitig im Hangar.', check:g=>g.fleet.length>=3 },
  { id:'mars', name:'Mars-Pionier',                 desc:'Eine Marsmission abschließen.', check:g=>g.stats.mars>=1 },
  { id:'rich', name:'Weltraum-Magnat',              desc:'1.000.000 $ Kapital besitzen.', check:g=>g.money>=1000000 },
  { id:'stars', name:'Legende',                     desc:'Ruf von 90 Sternen erreichen.', check:g=>g.rep>=90 }
];

/* -------------------------------------------------------------------------
   FLUG-/MISSIONS-TEXTE
   ------------------------------------------------------------------------- */
const MISSION_PHASES = {
  orbit:   { name:'Orbit-Einschuss',   label:'Circularisierung & Nutzlastfreigabe' },
  geo:     { name:'GEO-Transfer',      label:'Geostationärer Transferorbit + Apogäumsburn' },
  moon:    { name:'Mond-Transfer',     label:'Trans-Lunar-Injection & Vorbeiflug' },
  moonLand:{ name:'Mondlandung',       label:'Mondorbit, Abstieg, Aufstieg, Rückkehr' },
  mars:    { name:'Mars-Transfer',     label:'Interplanetarer Transfer & Landung' },
  dock:    { name:'Docking-Manöver',   label:'Annäherung und Andocken an die Station' },
  glide:   { name:'Gleitflug',         label:'Wiedereintritt und Landeanflug' },
  recover: { name:'Bergungsflug',      label:'Suborbitaler Flug mit Nutzlastbergung' },
  altitude:{ name:'Höhenflug',         label:'Aufstieg zum Zielapex' }
};

const SAVE_KEY = 'orbitManager.save.v1';
const BLUEPRINT_KEY = 'orbitManager.blueprints.v1';
