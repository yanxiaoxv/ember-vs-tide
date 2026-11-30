// A simple fighting-game brain for screenshot scenes (and the title screen's attract
// mode): walk into range, throw a jab or a kick, block sometimes, jump now and then.
// It reads the same pad shape the keyboard does, so the game cannot tell it apart.
export function autopilotPad(me, foe, random, aggression) {
  const pad = {
    left: false, right: false, jump: false, block: false,
    jab: false, kick: false, special: false,
    jumpPressed: false, jabPressed: false, kickPressed: false, specialPressed: false,
  };
  const distance = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = foe.x > me.x ? 'left' : 'right';
  const foeAttacking = foe.state === 'attack';

  if (foeAttacking && random.next() < 0.3) {
    pad.block = true;
    return pad;
  }
  if (distance > 150) {
    pad[toward] = true;
    if (random.next() < 0.02) pad.jump = true, pad.jumpPressed = true;
  } else if (distance > 110) {
    pad[toward] = true;
    if (random.next() < aggression * 0.12) pad.kickPressed = true, pad.kick = true;
  } else {
    const roll = random.next();
    if (roll < aggression * 0.16) { pad.jabPressed = true; pad.jab = true; }
    else if (roll < aggression * 0.24) { pad.kickPressed = true; pad.kick = true; }
    else if (roll < aggression * 0.28 && me.meter >= 50) { pad.specialPressed = true; pad.special = true; }
    else if (roll < 0.34) { pad[away] = true; }
    else if (roll < 0.38) { pad.jumpPressed = true; pad.jump = true; }
  }
  return pad;
}

/** A pad that stands still and never attacks: the perfect dummy for a K.O. scene. */
export function idlePad() {
  return {
    left: false, right: false, jump: false, block: false,
    jab: false, kick: false, special: false,
    jumpPressed: false, jabPressed: false, kickPressed: false, specialPressed: false,
  };
}
