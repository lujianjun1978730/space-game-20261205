// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh world, steered by a simple autopilot (turn toward the nearest
// unsurveyed world, thrust when lined up, brake when close, hold E to scan, then
// fly home to the station), so the frame is what a real game looks like and the
// same seed always gives the same frame.
import { CENTER, STEP } from './config.js';
import { EVENT_COMPLETE, EVENT_OVER } from './world.js';
import { SCREEN_COMPLETE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_LIMIT_SECONDS = 180;
const END_LIMIT_SECONDS = 900;

/**
 * The autopilot is deliberately simple: turn toward the target, thrust while
 * lined up and under the speed limit, brake when too fast or too close. A
 * velocity-matching controller was tried first and fell into a thrust-brake
 * limit cycle — the ship spun and barely moved. This one just flies.
 */
/** Distance from a point to a line segment, for star-avoidance. */
function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

/** If the direct leg crosses the star's burn zone, a waypoint on the arc
 * halfway around the star at radius 200, so the ship goes around, not through. */
function detourWaypoint(state, tx, ty) {
  const ship = state.ship;
  if (distToSegment(CENTER.x, CENTER.y, ship.x, ship.y, tx, ty) >= 110) return null;
  const shipAngle = Math.atan2(ship.y - CENTER.y, ship.x - CENTER.x);
  const targetAngle = Math.atan2(ty - CENTER.y, tx - CENTER.x);
  let diff = targetAngle - shipAngle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const wpAngle = shipAngle + diff / 2;
  return { x: CENTER.x + Math.cos(wpAngle) * 200, y: CENTER.y + Math.sin(wpAngle) * 200 };
}

function flyTo(state, tx, ty, topSpeed, stopDist) {
  const ship = state.ship;
  // Go around the star rather than through it.
  const wp = detourWaypoint(state, tx, ty);
  if (wp) {
    tx = wp.x;
    ty = wp.y;
    stopDist = 20;
  }
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy) || 0.001;
  const speed = Math.hypot(ship.vx, ship.vy);
  const wantAngle = Math.atan2(dy, dx);
  let diff = wantAngle - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = diff > 0.08 ? 1 : diff < -0.08 ? -1 : 0;
  // Brake when the ship is too fast, too close, or moving away from the
  // target — the brake is what keeps the approach from overshooting.
  const away = (ship.vx * dx + ship.vy * dy) / (speed * dist || 1) < -0.3;
  const brake = speed > topSpeed || dist < stopDist || (away && speed > 25);
  const thrust = !brake && Math.abs(diff) < 0.5 && speed < topSpeed && dist > stopDist && ship.fuel > 6;
  return { thrust, steer, brake, dist, speed };
}

/** The autopilot's steering for one step: the nearest unsurveyed world, then home. */
function autopilot(state) {
  const ship = state.ship;
  // Docked at the station: stay and refuel until there is enough fuel to
  // fly on, otherwise the ship undocks, cannot thrust, and re-docks forever.
  if (state.docked) {
    const leave = state.ship.fuel >= 80 || state.surveyed === state.planets.length;
    return { thrust: leave, steer: 0, brake: false, scan: false };
  }
  // Low on fuel with worlds left: head home to refuel first.
  if (ship.fuel < 60 && state.surveyed < state.planets.length) return flyHome(state);
  let target = null;
  let bestDist = Infinity;
  for (const planet of state.planets) {
    if (planet.surveyed) continue;
    const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    if (d < bestDist) {
      bestDist = d;
      target = planet;
    }
  }
  if (!target) return flyHome(state);
  // Stop short of the world (70 px) instead of flying into it, and hold E
  // once inside scan range and slow enough to hold the scan.
  const leg = flyTo(state, target.x, target.y, 90, 70);
  const pv = { x: -Math.sin(target.angle) * target.speed * target.orbit, y: Math.cos(target.angle) * target.speed * target.orbit };
  const trackErr = Math.hypot(pv.x - ship.vx, pv.y - ship.vy);
  if (leg.dist <= 110 && leg.speed < 45 && trackErr < 45) {
    return { thrust: false, steer: 0, brake: leg.speed > 20, scan: true };
  }
  return { thrust: leg.thrust, steer: leg.steer, brake: leg.brake, scan: false };
}

/**
 * Fly home: first to a waypoint on the station's radial line, 200 px out, so
 * the approach never crosses the star, then straight in to dock.
 */
function flyHome(state) {
  const ship = state.ship;
  const station = state.station;
  const starDist = Math.hypot(ship.x - CENTER.x, ship.y - CENTER.y);
  if (starDist > 210) {
    const angle = Math.atan2(station.y - CENTER.y, station.x - CENTER.x);
    const waypoint = { x: CENTER.x + Math.cos(angle) * 200, y: CENTER.y + Math.sin(angle) * 200 };
    const leg = flyTo(state, waypoint.x, waypoint.y, 70, 20);
    return { thrust: leg.thrust, steer: leg.steer, brake: leg.brake, scan: false };
  }
  const leg = flyTo(state, station.x, station.y, 60, 0);
  return { thrust: leg.thrust, steer: leg.steer, brake: leg.brake, scan: false };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const idle = { thrust: false, steer: 0, brake: false, scan: false };
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, idle, false);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Mid-game: two worlds surveyed, the third being scanned right now, the
    // ship near it with the scan beam out and the log already written.
    for (let i = 0; i < PLAY_LIMIT_SECONDS / STEP; i += 1) {
      const events = world.step(STEP, autopilot(world.state), true);
      if (events & EVENT_OVER) break;
      const scan = world.state.scan;
      if (world.state.surveyed >= 2 && scan && scan.progress > 0.2 && scan.progress < 0.8) {
        return { screen: SCREEN_PLAY, best: 0 };
      }
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // End: a full successful run, flown home and docked, mission complete.
  for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state), true);
    if (events & EVENT_COMPLETE) return { screen: SCREEN_COMPLETE, best: world.state.score };
    if (events & EVENT_OVER) break;
  }
  return { screen: SCREEN_OVER, best: 0 };
}
