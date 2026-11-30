// Boot and the one loop: input is read every frame, the match advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, fight, paused and match over.
//
// ?seed=N fixes the random pattern. ?shot=title|fight|special|ko (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, PHASE_FIGHT, PHASE_MATCH_END, resetMatch, stepWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let prevPhase = state.phase;
  let prevHealth = [state.fighters[0].health, state.fighters[1].health];

  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    resetMatch(state);
    prevPhase = state.phase;
    prevHealth = [100, 100];
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.stopMusic();
    announce(`Round 1. ${state.fighters[0].def.name} versus ${state.fighters[1].def.name}.`);
  }

  function soundForHits() {
    for (let i = 0; i < 2; i += 1) {
      const f = state.fighters[i];
      if (f.health < prevHealth[i]) {
        const damage = prevHealth[i] - f.health;
        const blocked = f.blocking && f.state === 'blockstun';
        if (blocked) audio.block();
        else audio.hit(damage >= 11);
      }
      prevHealth[i] = f.health;
    }
  }

  function step() {
    const pads = input.readPads();
    stepWorld(state, pads, {
      onJump: () => audio.jump(),
      onSpecial: () => audio.special(),
      onKo: () => audio.ko(),
      onTimeUp: () => audio.round(),
    });
    if (prevPhase !== PHASE_FIGHT && state.phase === PHASE_FIGHT) audio.round();
    prevPhase = state.phase;
    soundForHits();
    if (state.phase === PHASE_MATCH_END && screen === SCREEN_PLAY) {
      screen = SCREEN_OVER;
      announce(`${state.winner.def.name} wins the match. Press Enter or click for a rematch.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const { actions } = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startMatch();
      else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    } else if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      // The title and match-over screens idle; a paused fight stays frozen.
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) state.time += STEP;
    }
    input.endFrame();
    renderer.draw(state, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  audio.startMusic();
  announce('Ember versus Tide. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
