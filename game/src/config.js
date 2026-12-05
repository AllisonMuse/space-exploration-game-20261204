// VOIDBOUND v2 — tuning constants, palette, sector data and contracts.
// One job: every number the rest of the game reads lives here.

export const VIEW_W = 1280;
export const VIEW_H = 480;
export const WORLD_W = 2600;
export const WORLD_H = 1500;

export const PALETTE = {
  space0: '#04060f',
  space1: '#0a1226',
  nebulaA: 'rgba(88, 60, 160, 0.20)',
  nebulaB: 'rgba(20, 120, 140, 0.16)',
  nebulaC: 'rgba(180, 80, 60, 0.10)',
  nebulaD: 'rgba(140, 40, 120, 0.14)',
  hud: '#ffb454',
  hudDim: '#8a6a3a',
  cyan: '#7fe3ff',
  green: '#8dff9e',
  red: '#ff6b5e',
  white: '#e8f0ff',
  panel: 'rgba(6, 14, 28, 0.82)',
  panelEdge: '#2a4a66',
};

export const SHIP = {
  thrust: 260, // px/s^2 of acceleration while burning
  maxSpeed: 340,
  drag: 0.35, // per-second velocity damping (drift, not a full stop)
  turnRate: 4.6,
  burnFuel: 5.5, // fuel per second of thrust
  fuelMax: 100,
  tankBonus: 40, // per tank upgrade level
  hullMax: 100,
};

export const SCAN = {
  baseRange: 320,
  rangeBonus: 170, // per scanner upgrade level
  pulseSpeed: 420,
  pulseMax: 560,
  cooldown: 1.2,
};

export const SURVEY = {
  baseRate: 0.34, // progress per second held near a planet
  arrayBonus: 0.22, // per survey-array level
  holdRadius: 110, // must stay inside this of the planet centre
  maxSpeed: 70, // must be slower than this to survey
  timeCost: 0.25, // sols added by completing a survey
};

export const TIME = {
  solSeconds: 45, // real seconds of flight per sol
  beaconDiesSol: 9, // distress beacon goes dark after this sol
  cometFromSol: 4,
  cometToSol: 6,
  rescueCost: 25, // credits a rescue costs
  rescueTime: 1, // sols a rescue costs
  startFuel: 100,
  startCredits: 40,
};

export const ECONOMY = {
  fuelPrice: 2, // credits per unit of fuel at a station
  refuelChunk: 25,
};

// Wandering signals and solar flares: random events that keep the map alive.
export const EVENTS = {
  signalEvery: 34, // seconds between wandering-signal spawns
  signalTtl: 26, // seconds a signal stays answerable
  signalValue: 45,
  flareEvery: 68, // seconds between solar flares
  flareWarn: 6, // seconds of warning before the flare hits
  flareActive: 4, // seconds the flare ring burns
  flareRadius: 300, // hull damage if the ship is inside this of the star
  flareDamage: 12,
};

// One system per entry: position, star colour, planets. Planet kinds drive
// the discovery the survey yields: cache, ruin, derelict, life, storm, data,
// artifact, salvage, blackhole, signal.
export const SYSTEMS = [
  {
    id: 1, name: 'Relay Kestrel', x: 300, y: 750, star: '#ffd9a0', starR: 26,
    station: { name: 'Kestrel Relay', x: 300, y: 660 },
    blurb: 'Home. Relay Kestrel keeps the lights on.',
    planets: [
      { id: 'k1', name: 'Tarn', x: 190, y: 640, r: 22, kind: 'rocky', color: '#b08968', survey: 3, value: 30, discovery: 'cache', note: 'Fuel cache in the basalt flats.' },
      { id: 'k2', name: 'Ivo', x: 420, y: 860, r: 16, kind: 'ice', color: '#a8d8e8', survey: 3, value: 25, discovery: 'data', note: 'Old survey beacons, still pinging.' },
    ],
  },
  {
    id: 2, name: 'Voss Drift', x: 760, y: 350, star: '#ffb08a', starR: 22,
    blurb: 'A red dwarf and a lot of empty dark.',
    planets: [
      { id: 'v1', name: 'Voss II', x: 660, y: 260, r: 20, kind: 'desert', color: '#d8a05e', survey: 3, value: 35, discovery: 'data', note: 'Dune seas, nothing moving.' },
      { id: 'v2', name: 'Voss III', x: 880, y: 430, r: 14, kind: 'rocky', color: '#9a8a7a', survey: 3, value: 40, discovery: 'life', note: 'Lichen mats — the first living thing out here.' },
    ],
  },
  {
    id: 3, name: 'Tannhauser Deep', x: 820, y: 1150, star: '#c9b8ff', starR: 24,
    blurb: 'Something old sleeps under the dust here.',
    planets: [
      { id: 't1', name: 'Aldous', x: 700, y: 1060, r: 24, kind: 'ruin', color: '#8a7a9e', survey: 4, value: 60, discovery: 'ruin', note: 'Ancient ruin: a scanner array.' },
      { id: 't2', name: 'Pell', x: 950, y: 1240, r: 15, kind: 'ice', color: '#b8d8e8', survey: 3, value: 30, discovery: 'storm', note: 'Radiation storm — hull took a beating.' },
    ],
  },
  {
    id: 4, name: 'Halcyon Reach', x: 1280, y: 760, star: '#ffe9b0', starR: 30,
    station: { name: 'Halcyon Dock', x: 1280, y: 660 },
    blurb: 'The gas giant Halcyon and its moons.',
    planets: [
      {
        id: 'h1', name: 'Halcyon', x: 1280, y: 820, r: 44, kind: 'gas', color: '#e8b878', ring: true, survey: 5, value: 50, discovery: 'data', note: 'Band storms the size of continents.',
        moons: [
          { id: 'h1a', name: 'Halcyon A', orbit: 78, angle: 0.6, r: 9, kind: 'rocky', color: '#c8b098', survey: 2, value: 30, discovery: 'data', note: 'Moon A: cratered, quiet.' },
          { id: 'h1b', name: 'Halcyon B', orbit: 96, angle: 3.4, r: 8, kind: 'ice', color: '#a8d0e8', survey: 2, value: 30, discovery: 'cache', note: 'Moon B: a fuel cache in the ice.' },
        ],
      },
      { id: 'h2', name: 'Sable', x: 1420, y: 640, r: 15, kind: 'rocky', color: '#7a6a5a', survey: 3, value: 30, discovery: 'data', note: 'Basalt plains under a thin sky.' },
    ],
  },
  {
    id: 5, name: 'Cinder Gate', x: 1300, y: 250, star: '#ff9a7a', starR: 22,
    blurb: 'A scorched inner system, rich in metals.',
    planets: [
      { id: 'c1', name: 'Ember', x: 1180, y: 180, r: 18, kind: 'lava', color: '#c85a3a', survey: 3, value: 45, discovery: 'data', note: 'Lava flows, mapped at last.' },
      { id: 'c2', name: 'Ash', x: 1440, y: 320, r: 13, kind: 'desert', color: '#a88868', survey: 3, value: 35, discovery: 'life', note: 'Spore clouds riding the wind.' },
    ],
  },
  {
    id: 6, name: 'Wreck Light', x: 1720, y: 1120, star: '#9ab8ff', starR: 22,
    blurb: 'A freighter is dying here. Its beacon is fading.',
    planets: [
      { id: 'w1', name: 'Meridian', x: 1600, y: 1020, r: 0, kind: 'derelict', color: '#c8b898', survey: 4, value: 90, discovery: 'derelict', note: 'The lost colony ship, found at last.' },
      { id: 'w2', name: 'Gallow', x: 1860, y: 1220, r: 17, kind: 'rocky', color: '#8a7a6a', survey: 3, value: 35, discovery: 'data', note: 'Iron hills, no water, no life.' },
    ],
  },
  {
    id: 7, name: 'Sable March', x: 1780, y: 420, star: '#ffd0a0', starR: 22,
    blurb: 'Dust lanes and a freighter in trouble.',
    planets: [
      { id: 's1', name: 'Freighter Kestrel-9', x: 1700, y: 330, r: 0, kind: 'rescue', color: '#ffd27a', survey: 4, value: 120, discovery: 'rescue', note: 'Freighter Kestrel-9 rescued, crew safe.' },
      { id: 's2', name: 'Dross', x: 1900, y: 520, r: 16, kind: 'desert', color: '#b89878', survey: 3, value: 35, discovery: 'storm', note: 'Dust storm — hull scorched.' },
    ],
  },
  {
    id: 8, name: 'The Veil', x: 2160, y: 760, star: '#b8a0ff', starR: 26,
    station: { name: 'Rim Outpost', x: 2160, y: 660 },
    blurb: 'Nebula country. The anomaly is somewhere in the glow.',
    planets: [
      { id: 'n1', name: 'Veil Anomaly', x: 2160, y: 880, r: 0, kind: 'anomaly', color: '#c9a0ff', survey: 5, value: 150, discovery: 'anomaly', note: 'The nebula anomaly mapped. It hums.' },
      { id: 'n2', name: 'Murk', x: 2300, y: 660, r: 18, kind: 'gas', color: '#7a6a9a', survey: 4, value: 45, discovery: 'data', note: 'A small gas world, violet bands.' },
    ],
  },
  {
    id: 9, name: 'Far Rim', x: 2380, y: 1300, star: '#8affd8', starR: 20,
    blurb: 'The edge of the Reach. Nobody charts this far.',
    planets: [
      { id: 'f1', name: 'Lastlight', x: 2300, y: 1220, r: 20, kind: 'ocean', color: '#4a90c8', survey: 4, value: 80, discovery: 'life', note: 'A blue world at the edge — plankton seas.' },
      { id: 'f2', name: 'Terminus', x: 2470, y: 1400, r: 14, kind: 'rocky', color: '#a89a88', survey: 3, value: 60, discovery: 'cache', note: 'Fuel cache at the end of everything.' },
    ],
  },
  {
    id: 10, name: 'Ember Choir', x: 2050, y: 260, star: '#ffd27a', starR: 24,
    twin: { x: 2118, y: 306, r: 14, color: '#ff9a5a' },
    station: { name: 'Choir Station', x: 2050, y: 170 },
    blurb: 'Two suns singing to each other. Something answers.',
    planets: [
      { id: 'e1', name: 'Choir', x: 1930, y: 200, r: 19, kind: 'rocky', color: '#b8a868', survey: 4, value: 130, discovery: 'artifact', note: 'An alien artifact — older than the Relay itself.' },
      { id: 'e2', name: 'Husk', x: 2180, y: 340, r: 0, kind: 'salvage', color: '#d8c8a8', survey: 4, value: 70, discovery: 'salvage', note: 'A dead hauler, picked clean for parts.' },
    ],
  },
  {
    id: 11, name: 'The Maw', x: 480, y: 1330, star: '#ff5a3a', starR: 18,
    blurb: 'A black hole eats the light here. The ring is worth the risk.',
    planets: [
      { id: 'm1', name: 'Eventide', x: 560, y: 1400, r: 0, kind: 'blackhole', color: '#ff8a5a', survey: 5, value: 200, discovery: 'blackhole', note: 'The accretion ring mapped. It bends the light itself.' },
      { id: 'm2', name: 'Cinder', x: 380, y: 1240, r: 15, kind: 'lava', color: '#a84a2a', survey: 3, value: 40, discovery: 'data', note: 'A scorched rock at the edge of the dark.' },
    ],
  },
  {
    id: 12, name: 'Glass Sea', x: 2520, y: 480, star: '#cfe8ff', starR: 20,
    blurb: 'The far edge of the map. The sea is made of glass.',
    planets: [
      { id: 'g1', name: 'Glassmere', x: 2440, y: 400, r: 20, kind: 'ocean', color: '#3a78b8', survey: 4, value: 90, discovery: 'life', note: 'Glass seas, and something moving under them.' },
      { id: 'g2', name: 'Shiver', x: 2520, y: 580, r: 13, kind: 'ice', color: '#c8e8f8', survey: 3, value: 50, discovery: 'data', note: 'A frozen world, quiet as a held breath.' },
    ],
  },
];

// The comet only exists inside its window; it is a timed rich survey.
export const COMET = {
  systemId: 4, x: 1420, y: 900, r: 10, kind: 'comet', color: '#cfe8ff',
  survey: 3, value: 110, discovery: 'data', note: 'Comet perihelion — a rich haul, caught in time.',
};

// Campaign contracts, in order. Each has a check the world runs.
export const CONTRACTS = [
  { id: 1, title: 'Chart 3 systems', hint: 'Fly into 3 star systems. Your wake marks them charted.' },
  { id: 2, title: "Survey Halcyon's moons", hint: 'Survey both moons of the gas giant Halcyon (system 4).' },
  { id: 3, title: 'Find the lost colony ship Meridian', hint: 'Survey the derelict in system 6, Wreck Light.' },
  { id: 4, title: 'Map the nebula anomaly', hint: 'Survey the Veil Anomaly. Needs a scanner upgrade.' },
  { id: 5, title: 'Rescue the stranded freighter', hint: 'Rescue Freighter Kestrel-9 in system 7 before Sol 9.' },
  { id: 6, title: 'Salvage 2 derelicts', hint: 'Salvage the Meridian and the Husk in Ember Choir (system 10).' },
  { id: 7, title: "Chart the black hole's ring", hint: 'Survey the accretion ring of Eventide in The Maw (system 11).' },
  { id: 8, title: 'Reach the Glass Sea', hint: 'Chart system 12, the far edge of the map. A long burn.' },
];

// Station shop. Costs are in data-credits.
export const UPGRADES = [
  { id: 'tank', name: 'Fuel Tank +40', desc: 'Bigger tank, longer legs.', cost: 60, max: 2 },
  { id: 'scanner', name: 'Scanner +range', desc: 'See further with every pulse.', cost: 70, max: 2 },
  { id: 'engine', name: 'Engine tuning', desc: 'Stronger thrust, faster burns.', cost: 80, max: 2 },
  { id: 'hull', name: 'Hull plating', desc: '+30 max hull, repairs 20 now.', cost: 50, max: 2 },
  { id: 'survey', name: 'Survey Array', desc: 'Surveys finish faster.', cost: 70, max: 2 },
  { id: 'shield', name: 'Radiation Shielding', desc: 'Storms and flares hurt much less.', cost: 60, max: 2 },
];
