// Gale Ledger — the named content of the storm archipelago.
// Every count the HUD advertises is backed by a real table or generator here:
// 24 airfields, 12 sorties, 36 contracts, 6 storm fronts, 18 refits, 20 feats.

export const AIRFIELDS = [
  { code: 'BRK', name: 'Breakwater Cay',    x: -2600, y: -1800, kind: 'harbour',  lights: 42 },
  { code: 'SLP', name: 'Saltpan Reach',     x: -1500, y: -2400, kind: 'saltflat', lights: 18 },
  { code: 'MRO', name: 'Morro Lantern',     x:  -600, y: -2000, kind: 'lighthouse', lights: 26 },
  { code: 'TID', name: 'Tideledger Port',   x:   500, y: -2300, kind: 'harbour',  lights: 64 },
  { code: 'VES', name: 'Vesper Shoals',     x:  1600, y: -1900, kind: 'shoal',    lights: 22 },
  { code: 'ORC', name: 'Orchid Atoll',      x:  2600, y: -2400, kind: 'atoll',    lights: 30 },
  { code: 'GLW', name: 'Gullwing Steps',    x: -2800, y:  -700, kind: 'cliff',    lights: 20 },
  { code: 'KET', name: 'Kettle Bay',        x: -1700, y:  -900, kind: 'harbour',  lights: 48 },
  { code: 'ANH', name: 'Anchorhold',        x:  -700, y:  -600, kind: 'town',     lights: 72 },
  { code: 'PRM', name: 'Prism Reef',        x:   400, y:  -900, kind: 'reef',     lights: 16 },
  { code: 'SBL', name: 'Sable Inlet',       x:  1500, y:  -700, kind: 'inlet',    lights: 34 },
  { code: 'HRN', name: 'Heron Flats',       x:  2700, y:  -900, kind: 'flat',     lights: 24 },
  { code: 'CPB', name: 'Copperbell Town',   x: -2500, y:   500, kind: 'town',     lights: 80 },
  { code: 'WDL', name: 'Widow Lantern',     x: -1400, y:   300, kind: 'lighthouse', lights: 14 },
  { code: 'GDE', name: 'Gale Depot Nine',   x:  -400, y:   600, kind: 'depot',    lights: 56 },
  { code: 'MRD', name: 'Meridian Spit',     x:   600, y:   400, kind: 'spit',     lights: 28 },
  { code: 'TMB', name: 'Tambourine Cay',    x:  1700, y:   600, kind: 'atoll',    lights: 36 },
  { code: 'NTH', name: 'Ninth Bell',        x:  2800, y:   400, kind: 'tower',    lights: 40 },
  { code: 'ASH', name: 'Ashfall Strand',    x: -2700, y:  1700, kind: 'strand',   lights: 26 },
  { code: 'PEL', name: 'Pelican Ledger',    x: -1600, y:  1900, kind: 'harbour',  lights: 52 },
  { code: 'QRT', name: 'Quartz Hollow',     x:  -500, y:  1700, kind: 'hollow',   lights: 32 },
  { code: 'SLV', name: 'Silver Squall',     x:   500, y:  2000, kind: 'town',     lights: 68 },
  { code: 'UMB', name: 'Umbral Dock',       x:  1600, y:  1800, kind: 'dock',     lights: 44 },
  { code: 'FNL', name: 'Final Lantern',     x:  2700, y:  2000, kind: 'lighthouse', lights: 58 },
];

export const airfieldByCode = (code) => AIRFIELDS.find((a) => a.code === code);

// 12 sorties — the campaign spine. Chapter select opens every one of them;
// starting late inks every earlier route into the ledger chart.
export const SORTIES = [
  { n: 1,  title: 'First Ink',            from: 'BRK', to: 'KET', sky: 'dawn',  storm: 0.15, rings: 3, reward: 120, brief: 'A calm shakedown over Breakwater Cay.' },
  { n: 2,  title: 'Saltpan Post',         from: 'KET', to: 'SLP', sky: 'day',   storm: 0.20, rings: 3, reward: 150, brief: 'Mail sacks over the white salt pans.' },
  { n: 3,  title: 'Lantern Chain',        from: 'SLP', to: 'MRO', sky: 'day',   storm: 0.28, rings: 4, reward: 190, brief: 'Thread the lighthouse chain before fog.' },
  { n: 4,  title: 'Tideledger Run',       from: 'MRO', to: 'TID', sky: 'dusk',  storm: 0.35, rings: 4, reward: 240, brief: 'Harbour dues, paid in storm glass.' },
  { n: 5,  title: 'Vesper Crossing',      from: 'TID', to: 'VES', sky: 'dusk',  storm: 0.42, rings: 4, reward: 300, brief: 'Evening shoals and a rising crosswind.' },
  { n: 6,  title: 'Orchid Drop',          from: 'VES', to: 'ORC', sky: 'day',   storm: 0.45, rings: 5, reward: 360, brief: 'Serum for the atoll clinic, dropped low.' },
  { n: 7,  title: 'Sable Weather',        from: 'ORC', to: 'SBL', sky: 'storm', storm: 0.55, rings: 5, reward: 440, brief: 'The inlet is black with rain by noon.' },
  { n: 8,  title: 'Copperbell Bells',     from: 'SBL', to: 'CPB', sky: 'dusk',  storm: 0.60, rings: 5, reward: 520, brief: 'Ring the town bells with a low pass.' },
  { n: 9,  title: 'The Widow Gap',        from: 'CPB', to: 'GDE', sky: 'storm', storm: 0.72, rings: 5, reward: 650, brief: 'A named front guards the depot gap.' },
  { n: 10, title: 'Meridian Squall',      from: 'GDE', to: 'MRD', sky: 'storm', storm: 0.78, rings: 6, reward: 760, brief: 'Cross the squall line at the spit.' },
  { n: 11, title: 'Silver Squall Post',   from: 'MRD', to: 'SLV', sky: 'dusk',  storm: 0.85, rings: 6, reward: 900, brief: 'The whole ledger rides in the hold.' },
  { n: 12, title: 'Final Lantern',        from: 'SLV', to: 'FNL', sky: 'storm', storm: 0.95, rings: 6, reward: 1200, brief: 'Light the last lantern before landfall.' },
];

export const STORM_FRONTS = [
  { name: 'Widowmaker Cell',   home: 'WDL', radius: 900,  drift: 14, spin: 1 },
  { name: 'Sable Anvil',       home: 'SBL', radius: 1050, drift: 11, spin: -1 },
  { name: 'The Accountant',    home: 'GDE', radius: 800,  drift: 17, spin: 1 },
  { name: 'Orchid Maelstrom',  home: 'ORC', radius: 950,  drift: 9,  spin: -1 },
  { name: 'Ninth Bell Front',  home: 'NTH', radius: 1100, drift: 13, spin: 1 },
  { name: 'Umbral Ledger',     home: 'UMB', radius: 1000, drift: 12, spin: -1 },
];

export const CARGO_KINDS = [
  'storm-glass barometers', 'clinic serum crates', 'lighthouse oil drums',
  'ledger ink barrels', 'harbour mail sacks', 'copper bell castings',
  'salt-pan survey charts', 'orchid vaccine pods', 'radio valve cases',
  'tide-table folios', 'flying-boat spark plugs', 'lantern mantles',
];

// 36 named contracts, generated deterministically from the airfield table so
// every name, route and payout shown anywhere is the same every run.
export function buildContracts() {
  const contracts = [];
  for (let i = 0; i < 36; i++) {
    const from = AIRFIELDS[(i * 5 + 2) % AIRFIELDS.length];
    let to = AIRFIELDS[(i * 7 + 9) % AIRFIELDS.length];
    if (to.code === from.code) to = AIRFIELDS[(i * 7 + 10) % AIRFIELDS.length];
    const cargo = CARGO_KINDS[i % CARGO_KINDS.length];
    const dist = Math.round(Math.hypot(to.x - from.x, to.y - from.y));
    contracts.push({
      id: 'C-' + String(i + 1).padStart(2, '0'),
      name: `${cargo.split(' ')[0][0].toUpperCase()}${cargo.slice(1)} — ${from.name} to ${to.name}`,
      from: from.code, to: to.code, cargo,
      pay: 60 + Math.round(dist / 18) + (i % 5) * 15,
      weightKg: 40 + ((i * 37) % 160),
      fragile: i % 4 === 0,
    });
  }
  return contracts;
}

export const REFITS = [
  { name: 'Reinforced Pontons',   cost: 180, note: 'Hard water landings forgive more.' },
  { name: 'Storm-Glass Array',    cost: 220, note: 'Storm ETA readouts sharpen.' },
  { name: 'Long-Range Tanks',     cost: 260, note: '+30% fuel for the outer cays.' },
  { name: 'Copper Propeller',     cost: 300, note: 'Climb rate up, stall speed down.' },
  { name: 'Ledger Autopilot Trim',cost: 240, note: 'Gentler roll return to level.' },
  { name: 'Rain-Shedding Canopy', cost: 150, note: 'Clearer view inside cells.' },
  { name: 'Harbour Radio Set',    cost: 170, note: 'Earlier counter-route calls.' },
  { name: 'Cargo Sling Mk II',    cost: 200, note: 'Wider drop zone, softer pods.' },
  { name: 'Winglet Kit',          cost: 280, note: 'Less drag in a banked turn.' },
  { name: 'Bilge Pump Duo',       cost: 140, note: 'Hull slowly recovers at low altitude.' },
  { name: 'Lantern Landing Lights', cost: 160, note: 'Water strip visible through rain.' },
  { name: 'Gust Damper Rig',      cost: 320, note: 'Crosswind gusts bite half as hard.' },
  { name: 'Feathering Prop Hub',  cost: 290, note: 'Idle descent without overspeed.' },
  { name: 'Chart Table Lamp',     cost: 90,  note: 'The inked chart glows at dusk.' },
  { name: 'Spare Flare Rack',     cost: 110, note: 'Two extra signal flares.' },
  { name: 'Ice-Proof Pitot',      cost: 190, note: 'True airspeed in freezing rain.' },
  { name: 'Hull Patch Kit',       cost: 130, note: 'One free repair per sortie.' },
  { name: 'Final Lantern Paint',  cost: 400, note: 'Gold cheatline. Pure ledger pride.' },
];

export const FEATS = [
  'First Ink — finish Sortie 1', 'Ring Runner — 3 rings in one combo',
  'Storm Reader — heed 5 COUNTER calls', 'Soft Hands — land under 90 kt',
  'Ledger Keeper — ink 6 routes', 'Full Chart — ink all 12 routes',
  'Pod Sniper — drop inside the inner ring', 'Fuel Miser — land with 40% left',
  'Widow Gap Survivor', 'Anvil Dancer — skim a storm core',
  'Lantern Chain — clear Sortie 3 untouched', 'Bell Ringer — low pass at Copperbell',
  'Night Post — deliver after dusk', 'Squall Crosser — Sortie 10 clear',
  'No Scratch — a sortie at 100% hull', 'Combo Ledger — x5 ring combo',
  'Headwind Accountant — beat the fuel read', 'Flare Artist — 10 signal flares',
  'Final Lantern Lit', 'Gale Ledger Complete — every contract stamped',
];

export const CONTENT_SCALE = {
  sorties: SORTIES.length,
  contracts: 36,
  airfields: AIRFIELDS.length,
  storms: STORM_FRONTS.length,
  refits: REFITS.length,
  feats: FEATS.length,
};
