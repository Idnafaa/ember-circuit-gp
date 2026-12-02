// Ember Circuit GP — numbers, colours and the shape of the loop.
// The stage is a fixed 1280x720 logical area; the painter stretches it to
// fill whatever window the game opens in.

export const ARENA = { w: 1280, h: 720 };
export const WORLD = ARENA; // the painter's name for the same stage
export const TICK = 1 / 60;

export const RACE = {
  laps: 3,
  rivals: 5,
  lights: 3.2,
};

// How a car handles, in logical pixels and seconds.
export const HANDLING = {
  len: 30,
  wid: 15,
  power: 265,
  brakes: 420,
  reversePower: 90,
  wind: 0.55,
  rolling: 1.4,
  vMax: 305,
  vBack: 70,
  turn: 2.65, // radians per second at full lock, scaled by speed
  hold: 9.5, // how fast velocity swings round to follow the nose
  slideHold: 4.2, // hold while the handbrake is held
  grassPull: 3.4,
  grassMax: 95,
};

// Waypoints of the Ember Circuit: a lumpy loop you can recognise at a
// glance, with a tight hairpin on the far side.
export const WAYPOINTS = [
  [215, 545], [215, 380], [250, 235], [385, 150], [560, 128],
  [700, 175], [760, 265], [880, 250], [1010, 165], [1085, 235],
  [1065, 375], [930, 420], [905, 520], [985, 590], [880, 640],
  [640, 620], [470, 648], [330, 625],
];

export const ASPHALT = {
  half: 46,
  count: 720,
  kerb: 7,
};

export const RIVAL_TAGS = ['Vex', 'Moss', 'Pico', 'Sable', 'Junip'];
export const RIVAL_PAINT = ['#39c2d7', '#9ccc3c', '#b388ff', '#ffb74d', '#f06292'];
export const MY_PAINT = '#ffcf3f';

export const INK = {
  grass: '#2e5d33',
  grassShade: '#274f2c',
  road: '#3c4048',
  roadEdge: '#565b66',
  kerbRed: '#d84a3a',
  kerbWhite: '#f2ede2',
  chalk: '#f5f2e8',
  sand: '#c9a86a',
  paper: '#f4f1e6',
  soft: '#b9bfae',
  card: 'rgba(12,16,10,0.72)',
  gold: '#ffcf3f',
};

export const FACE = 'system-ui, -apple-system, "Segoe UI", sans-serif';
