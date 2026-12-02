// Ember Circuit GP — numbers, colours and the shape of the loop.
// The stage is a fixed 1280x720 logical area; the painter stretches it to
// fill whatever window the game opens in.

export const ARENA = { w: 1280, h: 720 };
export const WORLD = ARENA; // the painter's name for the same stage
export const TICK = 1 / 60;

export const RACE = {
  laps: 3, // laps to the chequered flag
  rivals: 5, // AI drivers sharing the grid
  lights: 3.2, // seconds of countdown before GO
};

// How a car handles, in logical pixels and seconds.
export const HANDLING = {
  len: 30, // body length
  wid: 15, // body width
  power: 265, // engine push per second
  brakes: 420, // braking push per second
  reversePower: 90, // backing push per second
  wind: 0.55, // air drag factor
  rolling: 1.4, // rolling drag
  vMax: 305, // top speed on tarmac
  vBack: 70, // top speed in reverse
  turn: 2.65, // radians per second at full lock, scaled by speed
  hold: 9.5, // how fast velocity swings round to follow the nose
  slideHold: 4.2, // hold while the handbrake is held
  grassPull: 3.4, // extra drag on the grass
  grassMax: 95, // top speed on the grass
};

// Waypoints of the Ember Circuit: a lumpy loop you can recognise at a
// glance, with a tight hairpin on the far side.
export const WAYPOINTS = [
  [215, 545], // start straight, heading north
  [215, 380], // left kink
  [250, 235], // climb to the top-left
  [385, 150], // fast sweeper
  [560, 128], // fastest point of the lap
  [700, 175], // dip before the esses
  [760, 265], // esses, first half
  [880, 250], // esses, second half
  [1010, 165], // run down to the hairpin
  [1085, 235], // the hairpin bites here
  [1065, 375], // hairpin exit
  [930, 420], // downhill right
  [905, 520], // tightening right
  [985, 590], // flick left
  [880, 640], // bottom straight
  [640, 620], // long drag
  [470, 648], // final corner entry
  [330, 625], // final corner, back to the line
];

export const ASPHALT = {
  half: 46, // half the road width
  count: 720, // samples around the loop
  kerb: 7, // kerb band width
};

export const RIVAL_TAGS = ['Vex', 'Moss', 'Pico', 'Sable', 'Junip'];
export const RIVAL_PAINT = [
  '#39c2d7', // Vex, teal
  '#9ccc3c', // Moss, green
  '#b388ff', // Pico, violet
  '#ffb74d', // Sable, amber
  '#f06292', // Junip, pink
];
export const MY_PAINT = '#ffcf3f'; // the player's gold car

export const INK = {
  grass: '#2e5d33', // outfield green
  grassShade: '#274f2c', // mown stripe green
  road: '#3c4048', // tarmac grey
  roadEdge: '#565b66', // tarmac edge
  kerbRed: '#d84a3a', // kerb red
  kerbWhite: '#f2ede2', // kerb white
  chalk: '#f5f2e8', // centre-line chalk
  sand: '#c9a86a', // sand trap
  paper: '#f4f1e6', // HUD text
  soft: '#b9bfae', // dim HUD text
  card: 'rgba(12,16,10,0.72)', // HUD panel
  gold: '#ffcf3f', // highlight gold
};

export const FACE = 'system-ui, -apple-system, "Segoe UI", sans-serif';
