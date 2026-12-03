// The lazy susan. Flick it or press Spin; the dish under the chopsticks wins.
// The winner is drawn at random first, then the tray is eased round to land on it.
import { plate } from './art.js';
import { randomInt } from './logic.js';
import { esc, buzz } from './ui.js';

const EASE = 3.4;
const mod = (a, n) => ((a % n) + n) % n;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createTable(root, { onTick, onSpin, onLand, onOpen }) {
  root.innerHTML = `
    <div class="table">
      <div class="tray">
        <svg class="veins" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M6 38C22 34 24 50 41 47S58 24 74 29S90 22 96 30"/>
          <path d="M18 82C30 66 45 78 55 66S78 62 94 66"/>
          <path d="M41 47C44 60 34 66 36 79S30 92 33 97M74 29C70 18 76 12 72 4"/>
        </svg>
        <div class="plates"></div>
      </div>
      <div class="chopsticks" aria-hidden="true"><i></i><i></i></div>
      <button type="button" class="hub"><span>Spin</span></button>
    </div>`;
  const table = root.querySelector('.table');
  const tray = root.querySelector('.tray');
  const holder = root.querySelector('.plates');
  const pointer = root.querySelector('.chopsticks');
  const hub = root.querySelector('.hub');

  let spots = [];
  let angle = 0;
  let frame = 0;
  let spinning = false; // stays true until the winner has been announced
  let announce = 0;
  let under = -1;
  let drag = null;

  const step = () => 360 / Math.max(1, spots.length);
  const indexAt = (a) => mod(Math.round(-a / step()), spots.length);

  function paint() {
    tray.style.transform = `rotate(${angle}deg)`;
    tray.style.setProperty('--spin', `${angle}deg`);
    if (!spots.length) return;
    const index = indexAt(angle);
    if (index !== under) {
      under = index;
      holder.querySelectorAll('.plate').forEach((p, i) => p.classList.toggle('under', i === index));
      if (spinning || drag) {
        pointer.classList.remove('tick');
        void pointer.offsetWidth; // restart the little nudge
        pointer.classList.add('tick');
        buzz(4);
      }
      onTick(spots[index], spinning);
    }
  }

  function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(announce);
    spinning = false;
    table.classList.remove('spinning', 'won');
  }

  function deal(next) {
    stop();
    spots = next;
    under = -1;
    angle = 0;
    holder.innerHTML = spots.map((spot, i) => `
      <button type="button" class="plate" data-i="${i}" style="--a:${i * (360 / spots.length)}deg;--d:${i * 28}ms"
        aria-label="${esc(spot.n)}">${plate(spot)}</button>`).join('');
    table.classList.toggle('empty', !spots.length);
    hub.disabled = !spots.length;
    paint();
  }

  function animate(to, duration, done) {
    const from = angle;
    const started = performance.now();
    const run = (now) => {
      const p = Math.min(1, (now - started) / duration);
      angle = from + (to - from) * (1 - (1 - p) ** EASE);
      paint();
      if (p < 1) frame = requestAnimationFrame(run);
      else done?.();
    };
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(run);
  }

  // velocity is in degrees per second; its sign is the direction of the flick.
  function spin(velocity = 1100 + randomInt(500), avoid = null) {
    if (spinning || !spots.length) return;
    let winner = randomInt(spots.length);
    if (spots.length > 1) while (spots[winner].id === avoid) winner = randomInt(spots.length);
    const direction = Math.sign(velocity) || 1;
    const speed = Math.min(2000, Math.max(500, Math.abs(velocity)));
    const target = -winner * step();
    const turns = still() ? 0 : Math.round(2 + speed / 600);
    const travel = mod((target - angle) * direction, 360) + turns * 360;
    const duration = still() ? 250 : Math.min(4600, Math.max(2400, (EASE * travel * 1000) / speed));

    spinning = true;
    table.classList.remove('won');
    table.classList.add('spinning');
    onSpin();
    animate(angle + travel * direction, duration, () => {
      table.classList.remove('spinning');
      table.classList.add('won');
      under = -1;
      paint();
      buzz([30, 60, 30]);
      announce = setTimeout(() => {
        spinning = false;
        onLand(spots[winner]);
      }, still() ? 0 : 550);
    });
  }

  // ---- flicking
  const pointerAngle = (e) => {
    const box = table.getBoundingClientRect();
    return (Math.atan2(e.clientY - box.top - box.height / 2, e.clientX - box.left - box.width / 2) * 180) / Math.PI;
  };

  table.addEventListener('pointerdown', (e) => {
    if (spinning || !spots.length || e.target.closest('.hub') || e.button > 0) return;
    cancelAnimationFrame(frame);
    table.classList.remove('won');
    drag = {
      last: pointerAngle(e), x: e.clientX, y: e.clientY, moved: false,
      plate: e.target.closest('.plate'), samples: [[e.timeStamp, angle]],
    };
  });
  table.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    if (!drag.moved) table.setPointerCapture(e.pointerId);
    drag.moved = true;
    const now = pointerAngle(e);
    angle += mod(now - drag.last + 180, 360) - 180;
    drag.last = now;
    drag.samples.push([e.timeStamp, angle]);
    while (drag.samples.length > 2 && e.timeStamp - drag.samples[0][0] > 100) drag.samples.shift();
    paint();
  });
  const release = (e) => {
    if (!drag) return;
    const { moved, samples, plate } = drag;
    drag = null;
    if (!moved) {
      if (plate && e.type === 'pointerup') onOpen(spots[+plate.dataset.i]);
      return;
    }
    const [t0, a0] = samples[0];
    const velocity = ((angle - a0) / Math.max(16, e.timeStamp - t0)) * 1000;
    if (Math.abs(velocity) > 220 && e.type === 'pointerup') spin(velocity);
    else animate(Math.round(angle / step()) * step(), 350);
  };
  table.addEventListener('pointerup', release);
  table.addEventListener('pointercancel', release);
  // Keyboard activation of a plate arrives as a click with no pointer.
  holder.addEventListener('click', (e) => {
    const plate = e.target.closest('.plate');
    if (plate && e.detail === 0) onOpen(spots[+plate.dataset.i]);
  });
  hub.addEventListener('click', () => spin());

  return {
    deal,
    spin,
    stop,
    get spinning() { return spinning; },
    get spots() { return spots; },
  };
}
