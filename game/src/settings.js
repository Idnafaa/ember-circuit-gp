// Ember Circuit GP — tuning, colours and the circuit shape.
// The playfield is a fixed 1280x720 logical stage; the painter scales it to fit
// whatever window the game opens in.

export const WORLD = { w: 1280, h: 720 };
export const STEP_SEC = 1 / 60;

export const RACE_RULES = {
  totalLaps: 3,
  rivalCount: 5,
  startDelay: 3.2,
};

// Car handling, in logical pixels and seconds.
export const CAR_TUNE = {
  bodyLength: 30,
  bodyWidth: 15,
  throttle: 265,
  braking: 420,
  backing: 90,
  airDrag: 0.55,
  rollingDrag: 1.4,
  topSpeed: 305,
  topReverse: 70,
  turnRate: 2.65, // radians per second at full lock, scaled by speed
  grip: 9.5, // how quickly velocity swings round to follow the nose
  slideGrip: 4.2, // grip while the handbrake is held
  grassDrag: 3.4,
  grassTop: 95,
};

// Control points of the Ember Circuit: a lumpy loop you can recognise at a
// glance, with a tight hairpin on the far side.
export const CIRCUIT_POINTS = [
  [215, 545], [215, 380], [250, 235], [385, 150], [560, 128],
  [700, 175], [760, 265], [880, 250], [1010, 165], [1085, 235],
  [1065, 375], [930, 420], [905, 520], [985, 590], [880, 640],
  [640, 620], [470, 648], [330, 625],
];

export const ROAD = {
  halfWidth: 46,
  sampleCount: 720,
  kerbWidth: 7,
};

export const RIVAL_NAMES = ['Vex', 'Moss', 'Pico', 'Sable', 'Junip'];
export const RIVAL_PAINT = ['#39c2d7', '#9ccc3c', '#b388ff', '#ffb74d', '#f06292'];
export const PLAYER_PAINT = '#ffcf3f';

export const COLOURS = {
  grass: '#2e5d33',
  grassShade: '#274f2c',
  tarmac: '#3c4048',
  tarmacEdge: '#565b66',
  kerbRed: '#d84a3a',
  kerbWhite: '#f2ede2',
  chalk: '#f5f2e8',
  sand: '#c9a86a',
  ink: '#f4f1e6',
  dim: '#b9bfae',
  panel: 'rgba(12,16,10,0.72)',
  highlight: '#ffcf3f',
};

export const TYPEFACE = 'system-ui, -apple-system, "Segoe UI", sans-serif';
