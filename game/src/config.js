// Every number the fight runs on: the arena, the fighters, the moves and the clock.
// One place to tune, so a balance pass never has to hunt through the combat code.
export const STEP = 1 / 60;
export const VIEW = { width: 1280, height: 720 };
export const ARENA = { floorY: 600, left: 90, right: 1190 };
export const ROUND = { time: 60, winsToTake: 2, introSeconds: 1.1, endSeconds: 2.2 };
export const HEALTH = 100;
export const METER_MAX = 100;
export const SPECIAL_COST = 50;
export const GRAVITY = 2600;
export const WALK_SPEED = 300;
export const JUMP_SPEED = 980;
export const FIGHTER = { width: 74, height: 168, push: 46 };

// A move is: how long it lasts, when it can hit, how far it reaches, what it does.
export const MOVES = {
  jab: { name: 'jab', startup: 4, active: 3, recovery: 9, reach: 92, height: 30, damage: 6, chip: 1, push: 130, hitstop: 4, meter: 8 },
  kick: { name: 'kick', startup: 9, active: 4, recovery: 16, reach: 128, height: 44, damage: 11, chip: 2, push: 260, hitstop: 6, meter: 12 },
  airJab: { name: 'airJab', startup: 3, active: 6, recovery: 8, reach: 88, height: 40, damage: 7, chip: 1, push: 150, hitstop: 4, meter: 8 },
  special: { name: 'special', startup: 12, active: 2, recovery: 22, reach: 0, height: 0, damage: 9, chip: 2, push: 200, hitstop: 5, meter: 0 },
};
export const PROJECTILE = { speed: 560, width: 54, height: 34, life: 1.6 };
export const BLOCKSTUN = 9;
export const HITSTUN_JAB = 13;
export const HITSTUN_KICK = 19;
export const HITSTUN_SPECIAL = 15;
export const WALK_BACK_SPEED = 210;

// The two fighters: same skeleton, different reach, speed, colour and voice.
export const FIGHTERS = {
  ember: {
    id: 'ember', name: 'EMBER', title: 'the Flame Brawler',
    color: '#ff5a2a', dark: '#a32e12', light: '#ffb347', skin: '#f2c184',
    hair: '#ff7a1a', accent: '#ffd23f',
    walkSpeed: 320, jabReach: 96, kickReach: 132, jumpSpeed: 1000,
    specialName: 'Fireball', specialColor: '#ff7a1a',
  },
  tide: {
    id: 'tide', name: 'TIDE', title: 'the Wave Guardian',
    color: '#19b8c9', dark: '#0d6e7a', light: '#7fe7f2', skin: '#e8c39a',
    hair: '#0e7d8c', accent: '#b8f3ff',
    walkSpeed: 290, jabReach: 104, kickReach: 146, jumpSpeed: 940,
    specialName: 'Wave Surge', specialColor: '#37c8e8',
  },
};
export const STAGE = { name: 'Sunset Rooftop Dojo', skyTop: '#2b1a4e', skyMid: '#b3405e', skyLow: '#ff9a4d' };
