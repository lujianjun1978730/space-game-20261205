// The world: one star system, a ship with drift physics, seven planets on slow
// orbits, a station to dock and refuel at, and the survey mission. No DOM here:
// the same module runs in the browser and in a headless soak test.
//
// Events are a bitmask from step(): a scan finishing, a docking, a hull hit, the
// ship lost, or the mission complete.
import { CENTER, FIELD, FUEL, HULL, PLANETS, SCAN, SHIP, STAR, STATION } from './config.js';

export const EVENT_SURVEY = 1;
export const EVENT_DOCK = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_COMPLETE = 16;

const TAU = Math.PI * 2;

function formatClock(seconds) {
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `T+${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function createWorld(rng) {
  // The system is fixed by the seed: starfield, nebulae, each planet's orbit
  // angle, drift and survey value, and the station's starting angle.
  const stars = [];
  for (let i = 0; i < 220; i += 1) {
    stars.push({
      x: rng.range(0, FIELD.width),
      y: rng.range(0, FIELD.height),
      r: rng.range(0.5, 1.8),
      phase: rng.range(0, TAU),
      speed: rng.range(0.4, 1.6),
    });
  }
  const nebulae = [
    { x: rng.range(80, 400), y: rng.range(60, 300), r: rng.range(180, 260), color: 'rgba(90, 60, 160, 0.10)' },
    { x: rng.range(880, 1200), y: rng.range(420, 660), r: rng.range(180, 260), color: 'rgba(30, 110, 130, 0.10)' },
    { x: rng.range(800, 1150), y: rng.range(60, 260), r: rng.range(150, 220), color: 'rgba(170, 90, 40, 0.08)' },
  ];
  const planets = PLANETS.map((def) => ({
    ...def,
    angle: rng.range(0, TAU),
    speed: rng.range(0.014, 0.03) * (rng.next() < 0.5 ? 1 : -1),
    x: 0,
    y: 0,
    value: rng.int(def.dataMin, def.dataMax),
    surveyed: false,
  }));
  const stationAngle = rng.range(0, TAU);
  const state = {
    stars,
    nebulae,
    planets,
    station: { angle: stationAngle, speed: 0.02, x: 0, y: 0 },
    ship: { x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: FUEL.max, hull: HULL.max },
    time: 0,
    data: 0,
    credits: 0,
    surveyed: 0,
    score: 0,
    log: [],
    scan: null,
    docked: false,
    dockCooldown: 0,
    invulnerable: 0,
    navTarget: null,
    thrusting: false,
    braking: false,
    nearStar: false,
  };

  function placeBodies() {
    for (const planet of state.planets) {
      planet.x = CENTER.x + Math.cos(planet.angle) * planet.orbit;
      planet.y = CENTER.y + Math.sin(planet.angle) * planet.orbit;
    }
    state.station.x = CENTER.x + Math.cos(state.station.angle) * STATION.orbit;
    state.station.y = CENTER.y + Math.sin(state.station.angle) * STATION.orbit;
  }

  function log(message) {
    state.log.push(`${formatClock(state.time)} — ${message}`);
    if (state.log.length > 40) state.log.shift();
  }

  function reset() {
    state.time = 0;
    state.data = 0;
    state.credits = 0;
    state.surveyed = 0;
    state.score = 0;
    state.log = [];
    state.scan = null;
    state.docked = false;
    state.dockCooldown = 0;
    state.invulnerable = 0;
    state.navTarget = null;
    state.thrusting = false;
    state.braking = false;
    state.nearStar = false;
    for (const planet of state.planets) planet.surveyed = false;
    placeBodies();
    state.ship.x = state.station.x;
    state.ship.y = state.station.y - 30;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.angle = -Math.PI / 2;
    state.ship.fuel = FUEL.max;
    state.ship.hull = HULL.max;
    log(`Launched from ${STATION.name}. Survey ${state.planets.length} worlds, then come home.`);
  }

  function nearestUnsurveyed() {
    let best = null;
    let bestDist = Infinity;
    for (const planet of state.planets) {
      if (planet.surveyed) continue;
      const dx = planet.x - state.ship.x;
      const dy = planet.y - state.ship.y;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        best = planet;
      }
    }
    return best;
  }

  /**
   * One fixed step. `input` is { thrust, steer (-1, 0, 1), brake, scan } and
   * `flying` says whether the step counts as play (false on the title screen,
   * where the planets still drift but nothing else runs).
   */
  function step(dt, input, flying) {
    let events = 0;
    for (const planet of state.planets) planet.angle += planet.speed * dt;
    state.station.angle += state.station.speed * dt;
    placeBodies();
    if (!flying) return events;
    state.time += dt;
    const ship = state.ship;
    if (state.invulnerable > 0) state.invulnerable -= dt;
    if (state.dockCooldown > 0) state.dockCooldown -= dt;

    // Docking: slow and close to the station, the ship holds station and refuels.
    const sdx = state.station.x - ship.x;
    const sdy = state.station.y - ship.y;
    const stationDist = Math.hypot(sdx, sdy);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (!state.docked && !state.scan && state.dockCooldown <= 0 && stationDist < STATION.dockRange && speed < STATION.dockSpeed) {
      state.docked = true;
      events |= EVENT_DOCK;
      log(`Docked at ${STATION.name}. Refuelling.`);
      if (state.surveyed === state.planets.length) {
        state.score = state.data + state.credits + Math.round(ship.fuel) * 2 + Math.max(0, 600 - Math.floor(state.time));
        return events | EVENT_COMPLETE;
      }
    }
    if (state.docked) {
      if (input.thrust) {
        state.docked = false;
        state.dockCooldown = 2;
        log(`Undocked from ${STATION.name}.`);
      } else {
        ship.x = state.station.x;
        ship.y = state.station.y - 30;
        ship.vx = 0;
        ship.vy = 0;
        ship.fuel = Math.min(FUEL.max, ship.fuel + FUEL.refuelRate * dt);
        return events;
      }
    }

    // Steering and thrust: the ship drifts; thrust is the only way to change course.
    ship.angle += input.steer * SHIP.turn * dt;
    state.thrusting = false;
    state.braking = false;
    if (input.thrust && ship.fuel > 0) {
      ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
      ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
      ship.fuel = Math.max(0, ship.fuel - FUEL.thrustDrain * dt);
      state.thrusting = true;
    }
    if (input.brake && ship.fuel > 0) {
      const damp = Math.exp(-SHIP.brake * dt);
      ship.vx *= damp;
      ship.vy *= damp;
      ship.fuel = Math.max(0, ship.fuel - FUEL.brakeDrain * dt);
      state.braking = true;
    }
    const drag = Math.exp(-0.12 * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const sp = Math.hypot(ship.vx, ship.vy);
    if (sp > SHIP.maxSpeed) {
      ship.vx = (ship.vx / sp) * SHIP.maxSpeed;
      ship.vy = (ship.vy / sp) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // The map is the whole field: the ship bounces softly off its edge.
    if (ship.x < 12) { ship.x = 12; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > FIELD.width - 12) { ship.x = FIELD.width - 12; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < 12) { ship.y = 12; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > FIELD.height - 12) { ship.y = FIELD.height - 12; ship.vy = -Math.abs(ship.vy) * 0.5; }

    // The star burns: too close, the hull takes damage every second.
    const starDist = Math.hypot(ship.x - CENTER.x, ship.y - CENTER.y);
    state.nearStar = starDist < STAR.radius + 46;
    if (starDist < STAR.radius + 24) {
      ship.hull -= HULL.starDrain * dt;
      if (ship.hull <= 0) {
        ship.hull = 0;
        return events | EVENT_OVER;
      }
    }

    // Planets are solid: a bump pushes the ship off and costs hull, once a second.
    for (const planet of state.planets) {
      const dx = ship.x - planet.x;
      const dy = ship.y - planet.y;
      const d = Math.hypot(dx, dy);
      const min = planet.radius + SHIP.radius;
      if (d < min && d > 0.01) {
        const nx = dx / d;
        const ny = dy / d;
        ship.x = planet.x + nx * min;
        ship.y = planet.y + ny * min;
        const along = ship.vx * nx + ship.vy * ny;
        if (along < 0) {
          ship.vx -= 1.6 * along * nx;
          ship.vy -= 1.6 * along * ny;
        }
        if (state.invulnerable <= 0) {
          ship.hull = Math.max(0, ship.hull - HULL.planetHit);
          state.invulnerable = HULL.invulnerable;
          events |= EVENT_HIT;
          log(`Hull scrape on ${planet.name}. Hull ${Math.round(ship.hull)}.`);
          if (ship.hull <= 0) return events | EVENT_OVER;
        }
      }
    }

    // Scanning: hold E inside range of an unsurveyed world; the scan answers
    // after a short hold, banks its data and credits, and logs the discovery.
    if (state.scan) {
      const planet = state.scan.planet;
      const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
      if (!input.scan || d > SCAN.range || planet.surveyed) {
        state.scan = null;
      } else {
        state.scan.progress += dt / SCAN.time;
        if (state.scan.progress >= 1) {
          planet.surveyed = true;
          state.surveyed += 1;
          state.data += planet.value;
          const earned = Math.floor(planet.value / 2);
          state.credits += earned;
          log(`Surveyed ${planet.name}: ${planet.terrain}, +${planet.value} data, +${earned} credits.`);
          state.scan = null;
          events |= EVENT_SURVEY;
        }
      }
    } else if (input.scan && ship.fuel >= FUEL.scanCost) {
      for (const planet of state.planets) {
        if (planet.surveyed) continue;
        const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
        if (d <= SCAN.range) {
          ship.fuel -= FUEL.scanCost;
          state.scan = { planet, progress: 0 };
          break;
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, step, nearestUnsurveyed, log };
}
