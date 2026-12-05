// The painter: one canvas, a fixed 1280x720 logical field scaled to the window.
// Every screen (title, play, paused, over, complete) is drawn from the same world
// state, so a screenshot of any screen is the game itself, not a mock-up.
import { CENTER, FIELD, FONT, MONO, PALETTE, STAR, STATION } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_COMPLETE = 'complete';

const TAU = Math.PI * 2;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || FIELD.width;
    const h = canvas.clientHeight || FIELD.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.stroke();
  }

  function bar(x, y, w, h, fraction, color, label, value) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 3);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(4, w * Math.max(0, Math.min(1, fraction))), h, 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 12px ${MONO}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + h / 2);
    ctx.textAlign = 'right';
    ctx.fillText(value, x + w, y + h / 2);
  }

  function drawStarfield(state, time) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const nebula of state.nebulae) {
      const g = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.r);
      g.addColorStop(0, nebula.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(nebula.x - nebula.r, nebula.y - nebula.r, nebula.r * 2, nebula.r * 2);
    }
    for (const star of state.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * star.speed + star.phase);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = '#dfe8ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Orbit rings: faint guides for where each world travels.
    ctx.strokeStyle = 'rgba(139,147,163,0.16)';
    ctx.lineWidth = 1;
    for (const planet of state.planets) {
      ctx.beginPath();
      ctx.arc(CENTER.x, CENTER.y, planet.orbit, 0, TAU);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(139,147,163,0.22)';
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, STATION.orbit, 0, TAU);
    ctx.stroke();
  }

  function drawStar() {
    const g = ctx.createRadialGradient(CENTER.x, CENTER.y, 0, CENTER.x, CENTER.y, STAR.radius * 2.6);
    g.addColorStop(0, 'rgba(255, 214, 120, 0.55)');
    g.addColorStop(0.4, 'rgba(255, 170, 60, 0.18)');
    g.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, STAR.radius * 2.6, 0, TAU);
    ctx.fill();
    const core = ctx.createRadialGradient(CENTER.x - 10, CENTER.y - 12, 4, CENTER.x, CENTER.y, STAR.radius);
    core.addColorStop(0, '#fff3c4');
    core.addColorStop(0.6, '#ffb347');
    core.addColorStop(1, '#e86a1e');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, STAR.radius, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 11px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(STAR.name, CENTER.x, CENTER.y + STAR.radius + 8);
  }

  function drawPlanet(planet) {
    if (planet.ring) {
      ctx.strokeStyle = 'rgba(154, 110, 232, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(planet.x, planet.y, planet.radius * 1.7, planet.radius * 0.5, -0.4, 0, TAU);
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(
      planet.x - planet.radius * 0.35, planet.y - planet.radius * 0.4, planet.radius * 0.1,
      planet.x, planet.y, planet.radius,
    );
    g.addColorStop(0, planet.color);
    g.addColorStop(0.7, planet.color);
    g.addColorStop(1, planet.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius, 0, TAU);
    ctx.fill();
    // The night side: a dark cap on the side away from the star.
    const angleToStar = Math.atan2(CENTER.y - planet.y, CENTER.x - planet.x);
    ctx.save();
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius, 0, TAU);
    ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(planet.x - Math.cos(angleToStar) * planet.radius * 0.5, planet.y - Math.sin(angleToStar) * planet.radius * 0.5, planet.radius, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = planet.surveyed ? '#58c96b' : PALETTE.text;
    ctx.font = `600 11px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(planet.surveyed ? `${planet.name} ✓` : planet.name, planet.x, planet.y - planet.radius - 6);
  }

  function drawStation(state) {
    const s = state.station;
    ctx.strokeStyle = '#c8d2e0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 16, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s.x, s.y, 7, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s.x - 24, s.y);
    ctx.lineTo(s.x + 24, s.y);
    ctx.moveTo(s.x, s.y - 24);
    ctx.lineTo(s.x, s.y + 24);
    ctx.stroke();
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 3, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 11px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(STATION.name, s.x, s.y + 22);
  }

  function drawShip(state, time) {
    const ship = state.ship;
    // The scan answers: a beam to the world being scanned and a ring closing in.
    if (state.scan) {
      const planet = state.scan.planet;
      ctx.strokeStyle = 'rgba(92, 200, 242, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(ship.x, ship.y);
      ctx.lineTo(planet.x, planet.y);
      ctx.stroke();
      ctx.setLineDash([]);
      const ringR = planet.radius + 26 - state.scan.progress * 20;
      ctx.strokeStyle = `rgba(92, 200, 242, ${0.9 - state.scan.progress * 0.5})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(planet.x, planet.y, ringR, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = PALETTE.scan;
      ctx.font = `600 12px ${MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`SCANNING ${planet.name.toUpperCase()}… ${Math.round(state.scan.progress * 100)}%`, planet.x, planet.y - planet.radius - 22);
    }
    // The navigation marker: a dashed line to the world the player clicked.
    if (state.navTarget) {
      ctx.strokeStyle = 'rgba(242, 201, 76, 0.6)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(ship.x, ship.y);
      ctx.lineTo(state.navTarget.x, state.navTarget.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = PALETTE.nav;
      ctx.font = `600 11px ${MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`NAV → ${state.navTarget.name}`, state.navTarget.x, state.navTarget.y - state.navTarget.radius - 6);
    }
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    if (state.thrusting) {
      const flicker = 14 + Math.sin(time * 40) * 4;
      ctx.fillStyle = 'rgba(242, 140, 46, 0.9)';
      ctx.beginPath();
      ctx.moveTo(-10, 5);
      ctx.lineTo(-10 - flicker, 0);
      ctx.lineTo(-10, -5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#f4f7fb';
    ctx.strokeStyle = '#8b93a3';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, 8);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5cc8f2';
    ctx.beginPath();
    ctx.arc(2, 0, 2.5, 0, TAU);
    ctx.fill();
    ctx.restore();
    // The scan's progress ring rides on the ship while it holds.
    if (state.scan) {
      ctx.strokeStyle = PALETTE.scan;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ship.x, ship.y, 20, -Math.PI / 2, -Math.PI / 2 + TAU * state.scan.progress);
      ctx.stroke();
    }
  }

  function drawHud(state) {
    const ship = state.ship;
    // Top-left: the mission.
    panel(12, 12, 300, 64);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 13px ${MONO}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('MISSION: SURVEY 7 WORLDS', 24, 22);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${MONO}`;
    ctx.fillText(`Surveyed: ${state.surveyed} / ${state.planets.length}  ·  Return to ${STATION.name}`, 24, 44);
    // Top-centre: fuel and hull.
    panel(460, 12, 360, 64);
    bar(476, 24, 328, 14, ship.fuel / 100, PALETTE.fuel, 'FUEL', `${Math.round(ship.fuel)}`);
    bar(476, 48, 328, 14, ship.hull / 100, PALETTE.hull, 'HULL', `${Math.round(ship.hull)} / 100`);
    // Top-right: the resources.
    panel(1012, 12, 256, 64);
    ctx.fillStyle = PALETTE.data;
    ctx.font = `700 15px ${MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText(`DATA ${state.data}`, 1028, 24);
    ctx.fillStyle = PALETTE.credits;
    ctx.fillText(`CREDITS ${state.credits}`, 1028, 48);
    // Right: the ship's log.
    panel(1012, 88, 256, 300);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 12px ${MONO}`;
    ctx.fillText("SHIP'S LOG", 1028, 100);
    ctx.font = `11px ${MONO}`;
    const entries = state.log.slice(-9);
    entries.forEach((entry, i) => {
      ctx.fillStyle = i === entries.length - 1 ? PALETTE.text : PALETTE.muted;
      ctx.fillText(entry.length > 30 ? `${entry.slice(0, 30)}…` : entry, 1028, 126 + i * 28, 228);
    });
    // Bottom-right: the sector chart.
    panel(1012, 556, 256, 152);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 12px ${MONO}`;
    ctx.fillText('CHART', 1028, 568);
    const sx = 1028;
    const sy = 590;
    const sw = 224;
    const sh = 106;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(sx, sy, sw, sh);
    const px = (x) => sx + (x / FIELD.width) * sw;
    const py = (y) => sy + (y / FIELD.height) * sh;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(px(CENTER.x), py(CENTER.y), 3, 0, TAU);
    ctx.fill();
    for (const planet of state.planets) {
      ctx.fillStyle = planet.surveyed ? '#58c96b' : planet.color;
      ctx.beginPath();
      ctx.arc(px(planet.x), py(planet.y), planet.surveyed ? 2.5 : 3.5, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#f2c94c';
    ctx.fillRect(px(state.station.x) - 3, py(state.station.y) - 3, 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.save();
    ctx.translate(px(ship.x), py(ship.y));
    ctx.rotate(ship.angle);
    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.lineTo(-4, 3);
    ctx.lineTo(-4, -3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Bottom-centre: the controls.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('W thrust · A/D steer · S brake · E scan · click a world to mark it · P pause · M mute', FIELD.width / 2, FIELD.height - 10);
    if (state.nearStar) {
      ctx.fillStyle = Math.floor(state.time * 4) % 2 === 0 ? PALETTE.warn : '#ff9a8a';
      ctx.font = `700 13px ${MONO}`;
      ctx.fillText('WARNING: STAR PROXIMITY — HULL TAKING DAMAGE', FIELD.width / 2, 92);
    }
    if (state.docked) {
      ctx.fillStyle = PALETTE.credits;
      ctx.font = `700 13px ${MONO}`;
      ctx.fillText(`DOCKED AT ${STATION.name.toUpperCase()} — REFUELLING · W TO UNDOCK`, FIELD.width / 2, 92);
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 64px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FARLIGHT SURVEY', FIELD.width / 2, 240);
    ctx.fillStyle = PALETTE.data;
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText('Survey seven worlds. Bring the data home.', FIELD.width / 2, 292);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${MONO}`;
    ctx.fillText('Fly the SS Aurora · W thrust · A/D steer · S brake · E scan · dock at Haven Station to refuel', FIELD.width / 2, 340);
    ctx.fillStyle = Math.floor(state.time * 2) % 2 === 0 ? PALETTE.text : PALETTE.muted;
    ctx.font = `700 18px ${MONO}`;
    ctx.fillText('PRESS ENTER TO LAUNCH', FIELD.width / 2, 400);
    if (best > 0) {
      ctx.fillStyle = PALETTE.credits;
      ctx.font = `13px ${MONO}`;
      ctx.fillText(`BEST SCORE ${best}`, FIELD.width / 2, 440);
    }
  }

  function drawEnd(state, best, complete) {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 260, 180, 520, complete ? 300 : 240);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    if (complete) {
      ctx.fillStyle = '#58c96b';
      ctx.font = `800 34px ${FONT}`;
      ctx.fillText('MISSION COMPLETE', FIELD.width / 2, 204);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `15px ${MONO}`;
      const lines = [
        `Worlds surveyed: ${state.surveyed} / ${state.planets.length}`,
        `Data collected: ${state.data}   ·   Credits earned: ${state.credits}`,
        `Mission time: ${Math.floor(state.time / 60)}:${String(Math.floor(state.time % 60)).padStart(2, '0')}   ·   Fuel left: ${Math.round(state.ship.fuel)}`,
        `SCORE ${state.score}   ·   BEST ${Math.max(best, state.score)}`,
      ];
      lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 262 + i * 30));
      ctx.fillStyle = Math.floor(state.time * 2) % 2 === 0 ? PALETTE.text : PALETTE.muted;
      ctx.font = `700 16px ${MONO}`;
      ctx.fillText('PRESS ENTER TO FLY AGAIN', FIELD.width / 2, 420);
    } else {
      ctx.fillStyle = PALETTE.warn;
      ctx.font = `800 34px ${FONT}`;
      ctx.fillText('SHIP LOST', FIELD.width / 2, 204);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `15px ${MONO}`;
      ctx.fillText(`The SS Aurora did not come home. Worlds surveyed: ${state.surveyed} / ${state.planets.length}`, FIELD.width / 2, 262);
      ctx.fillText(`Data collected: ${state.data}   ·   Credits earned: ${state.credits}`, FIELD.width / 2, 292);
      ctx.fillStyle = Math.floor(state.time * 2) % 2 === 0 ? PALETTE.text : PALETTE.muted;
      ctx.font = `700 16px ${MONO}`;
      ctx.fillText('PRESS ENTER TO TRY AGAIN', FIELD.width / 2, 352);
    }
  }

  function draw(state, screen, best, time) {
    fit();
    drawStarfield(state, time);
    drawStar();
    for (const planet of state.planets) drawPlanet(planet);
    drawStation(state);
    drawShip(state, time);
    if (screen === SCREEN_TITLE) {
      drawHud(state);
      drawTitle(state, best);
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(3, 5, 12, 0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `800 40px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 20);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `15px ${MONO}`;
      ctx.fillText('P to resume · M to mute', FIELD.width / 2, FIELD.height / 2 + 20);
    } else if (screen === SCREEN_OVER) {
      drawEnd(state, best, false);
    } else if (screen === SCREEN_COMPLETE) {
      drawEnd(state, best, true);
    }
  }

  return { draw };
}
