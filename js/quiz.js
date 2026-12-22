import { award } from './passport.js';
import { bindSeg } from './site.js';

// [chapter, question, [options], index of the right one, why]
const Q = [
  ['math', 'What is 10⁴?', ['40', '1,000', '10,000', '400'], 2, 'A 1 with four zeros: ten thousand.'],
  ['math', 'Pi is the distance around a circle divided by…', ['its radius', 'its diameter', 'its area', 'four'], 1, 'Circumference ÷ diameter = 3.14159… for every circle.'],
  ['math', 'The height of a point on a turning wheel, drawn over time, makes…', ['a straight line', 'a sine wave', 'a spiral', 'a square'], 1, 'That rising and falling height is the sine wave, the shape of every wave in physics.'],
  ['math', 'On a distance–time graph, a steeper line means…', ['moving faster', 'moving slower', 'standing still', 'going backwards in time'], 0, 'The slope is the speed: more distance per second.'],
  ['math', 'A pond weed doubles every day and covers the pond on day 20. On which day was it a quarter covered?', ['Day 5', 'Day 10', 'Day 18', 'Day 19'], 2, 'Half on day 19, a quarter on day 18. Doubling hides until the very end.'],
  ['math', 'Two arrows of 6 and 8 at right angles add up to an arrow of length…', ['14', '10', '2', '48'], 1, 'Pythagoras: 36 + 64 = 100, and √100 = 10.'],
  ['motion', 'Newton’s first law says a moving object with no force on it will…', ['slow down', 'keep moving in a straight line at the same speed', 'stop immediately', 'move in a circle'], 1, 'Inertia: nothing needs to keep it going, only something to stop it.'],
  ['motion', 'A 4 kg box is pushed with 20 N (no friction). Its acceleration is…', ['80 m/s²', '5 m/s²', '24 m/s²', '0.2 m/s²'], 1, 'a = F ÷ m = 20 ÷ 4 = 5 m/s².'],
  ['motion', 'How does a rocket push itself forward in empty space?', ['It pushes on the air', 'It throws gas backwards, which pushes it forwards', 'Magnets', 'It cannot'], 1, 'Newton’s third law: equal and opposite forces between rocket and exhaust.'],
  ['motion', 'Without air, a hammer and a feather dropped together…', ['the hammer lands first', 'the feather lands first', 'land together', 'float'], 2, 'Shown for real on the Moon by Apollo 15 in 1971.'],
  ['motion', 'With no air, the launch angle that throws furthest is…', ['30°', '45°', '60°', '90°'], 1, '45° balances height and distance. 30° and 60° tie.'],
  ['motion', 'Double a car’s speed and its motion energy becomes…', ['twice as big', 'four times as big', 'half', 'the same'], 1, 'Motion energy is ½mv²: speed is squared.'],
  ['gravity', 'Astronauts on the space station float because…', ['there is no gravity in space', 'they are falling around the Earth together with the station', 'the station has magnets', 'they are too far away'], 1, 'Gravity there is still about 90% as strong. They are in free fall.'],
  ['gravity', 'Move three times further from a planet and its pull becomes…', ['one third', 'one sixth', 'one ninth', 'three times stronger'], 2, 'Inverse square: 1 ÷ 3² = 1/9.'],
  ['gravity', 'Planets orbit the Sun in…', ['perfect circles', 'ellipses', 'squares', 'straight lines'], 1, 'Kepler’s first law, 1609.'],
  ['gravity', 'Where is a planet on a stretched orbit moving fastest?', ['Furthest from the Sun', 'Closest to the Sun', 'It never changes', 'Halfway'], 1, 'Equal areas in equal times: fastest near the Sun.'],
  ['gravity', 'Most coasts get how many high tides a day?', ['One', 'Two', 'Three', 'None'], 1, 'One for each of the two ocean bulges.'],
  ['gravity', 'In Einstein’s picture, gravity is…', ['a magnetic force', 'the bending of spacetime by mass', 'a kind of light', 'air pressure'], 1, 'Mass curves spacetime; objects follow the curves.'],
  ['light', 'Radio waves and X-rays travel through space at…', ['very different speeds', 'the same speed', 'speeds that depend on colour', 'no speed'], 1, 'All light moves at the speed of light. Only the wavelength differs.'],
  ['light', 'Sunlight takes about how long to reach Earth?', ['8 seconds', '8 minutes', '8 hours', 'Instantly'], 1, 'About 8 minutes and 20 seconds.'],
  ['light', 'A light-year measures…', ['time', 'distance', 'brightness', 'speed'], 1, 'The distance light travels in a year: about 9.46 trillion km.'],
  ['light', 'When a wave crest meets a trough, they…', ['add up', 'cancel out', 'bounce', 'change colour'], 1, 'Destructive interference: up plus down equals flat.'],
  ['light', 'A clock moving at 60% of light speed ticks at what rate compared with yours?', ['60%', '80%', '100%', '40%'], 1, '√(1 − 0.6²) = √0.64 = 0.8.'],
  ['light', 'Looking at the Andromeda galaxy, you see light that left it about…', ['8 minutes ago', '4 years ago', '2.5 million years ago', '13.8 billion years ago'], 2, 'It is 2.5 million light-years away.'],
  ['quantum', 'Almost all of an atom’s mass is in…', ['its electrons', 'its nucleus', 'the empty space', 'its outer shell'], 1, 'The nucleus is tiny but holds nearly all the mass.'],
  ['quantum', 'Making light brighter means…', ['each photon has more energy', 'more photons arrive each second', 'photons get faster', 'the colour changes'], 1, 'Brightness is the number of photons; colour sets each one’s energy.'],
  ['quantum', 'Einstein’s Nobel Prize was for…', ['relativity', 'E = mc²', 'explaining the photoelectric effect', 'black holes'], 2, 'Light comes in packets (photons).'],
  ['quantum', 'Each element gives out light…', ['of every colour equally', 'only at its own set of exact colours', 'only in red', 'only when frozen'], 1, 'Its spectral barcode, which is how we know what stars are made of.'],
  ['quantum', 'In the double-slit experiment, watching which slit each electron uses makes…', ['the stripes sharper', 'the stripes disappear', 'electrons stop arriving', 'nothing change'], 1, 'Measurement destroys the interference pattern.'],
  ['quantum', 'Quantum tunnelling helps explain why…', ['the sky is blue', 'the Sun can shine', 'magnets stick', 'ice floats'], 1, 'Protons tunnel through their repulsion and fuse in the Sun’s core.'],
  ['space', 'How many planets are in our solar system?', ['Seven', 'Eight', 'Nine', 'Twelve'], 1, 'Pluto was reclassified as a dwarf planet in 2006.'],
  ['space', 'If the Sun were a football, Earth would be a peppercorn about…', ['24 cm away', '24 m away', '2.4 km away', '240 km away'], 1, 'About 24 metres. Space is mostly empty.'],
  ['space', 'Our Sun will end its life as…', ['a black hole', 'a neutron star', 'a white dwarf', 'a supernova only'], 2, 'After a red giant phase, in about 5 billion years.'],
  ['space', 'Replace the Sun with a black hole of the same mass. Earth’s orbit…', ['stays the same', 'spirals in', 'flies away', 'reverses'], 0, 'Same mass, same pull at our distance.'],
  ['space', 'Where is the centre of the expansion of the universe?', ['At the Milky Way', 'At the Big Bang’s explosion point', 'There is no centre', 'At the Sun'], 2, 'Space stretches everywhere at once.'],
  ['space', 'On the cosmic calendar (all of time in one year), humans appear…', ['in June', 'in the last minutes of 31 December', 'on 1 January', 'in September'], 1, 'Homo sapiens arrives around 23:48 on 31 December.'],
  ['holes', 'The event horizon of a black hole is…', ['a solid surface', 'the point of no return, where escape would need more than light speed', 'the bright disc of gas', 'the singularity'], 1, 'Nothing is there to touch: it is just the boundary beyond which no path leads out.'],
  ['holes', 'The first image of a black hole, released in 2019, showed the giant at the heart of…', ['our Moon', 'the galaxy M87', 'the Sun', 'Jupiter'], 1, 'The Event Horizon Telescope linked dishes across the Earth; Sagittarius A*, in our own galaxy, followed in 2022.'],
  ['holes', 'Spaghettification happens because…', ['black holes are hot', 'gravity pulls much harder on your feet than your head', 'time stops', 'light bends'], 1, 'The difference in pull across your body, the tidal force, stretches you.'],
  ['holes', 'Near a black hole, a distant friend sees your clock…', ['run fast', 'run slow', 'stop at once', 'run backwards'], 1, 'Strong gravity slows time, as Interstellar showed on Miller’s planet.'],
  ['holes', 'Hawking radiation means black holes…', ['grow forever', 'slowly lose mass and could evaporate', 'are made of light', 'explode at once'], 1, 'A faint quantum glow at the horizon carries energy away, extremely slowly for big holes.'],
  ['holes', 'The first gravitational waves were detected in…', ['1916', '1969', '2015', '2022'], 2, 'LIGO heard two black holes merging on 14 September 2015.'],
  ['galaxies', 'Our Milky Way is…', ['an elliptical galaxy', 'a barred spiral galaxy', 'an irregular galaxy', 'not a galaxy'], 1, 'A bar of stars crosses its centre, with spiral arms beyond.'],
  ['galaxies', 'Stars at the edges of galaxies orbit too fast. The usual explanation is…', ['dark energy', 'a halo of dark matter', 'the Big Bang', 'black holes in every star'], 1, 'Unseen mass in a halo supplies the extra gravity.'],
  ['galaxies', 'Gravitational lensing happens because…', ['galaxies contain mirrors', 'mass curves space, bending light that passes by', 'light slows down in space', 'telescopes are imperfect'], 1, 'Einstein predicted it; we use it to weigh dark matter.'],
  ['galaxies', 'When two galaxies collide, their stars…', ['crash into each other constantly', 'almost never hit each other', 'all explode', 'stop moving'], 1, 'Stars are so far apart that they pass by; gravity reshapes the galaxies instead.'],
  ['galaxies', 'Dark energy is…', ['a kind of black hole', 'whatever is making the expansion of the universe speed up', 'the energy in dark matter', 'light we cannot see'], 1, 'Discovered in 1998; about 68% of everything; still unexplained.'],
  ['galaxies', 'The hot and cold spots in the cosmic microwave background differ by about…', ['half', '1 part in 100', '1 part in 100,000', 'nothing at all'], 2, 'Tiny ripples, the seeds of every galaxy.'],
  ['theories', 'The weakest of the four forces is…', ['the strong force', 'electromagnetism', 'the weak force', 'gravity'], 3, 'Far weaker than the rest; it only wins because it always adds up.'],
  ['theories', 'Protons are made of…', ['electrons', 'three quarks', 'photons', 'strings, proven by experiment'], 1, 'Two up quarks and one down quark, held by gluons.'],
  ['theories', 'The Higgs boson was discovered in…', ['1964', '1983', '2012', 'it has not been found'], 2, 'Predicted in 1964, found at CERN in 2012.'],
  ['theories', 'Why do we need a theory of quantum gravity?', ['Relativity has failed every test', 'At the centre of black holes and the Big Bang, both theories are needed at once and they clash', 'To build faster computers', 'Quantum physics does not work for atoms'], 1, 'Each theory works in its own world; the clash is at the tiny-and-heavy extreme.'],
  ['theories', 'String theory has been…', ['proven at CERN', 'confirmed by black hole images', 'not yet tested by any experiment', 'shown to be false'], 2, 'It is mathematically rich but has no experimental evidence yet.'],
  ['theories', 'Which two forces were unified and confirmed in 1983?', ['gravity and strong', 'electromagnetism and weak', 'strong and weak', 'all four'], 1, 'The electroweak force: its W and Z particles were found in 1983.'],
];

const card = document.getElementById('qCard'), bestEl = document.getElementById('qBest');
let topic = 'all', set = [], k = 0, score = 0, wrong = [];
const BEST = 'cfz-quiz-best';
const best = () => { try { return JSON.parse(localStorage.getItem(BEST)) || {}; } catch { return {}; } };
const showBest = () => { const b = best()[topic]; bestEl.textContent = b != null ? `${b} / 10` : '–'; };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function start(from) {
  const pool = from || Q.filter(q => topic === 'all' || q[0] === topic);
  set = shuffle(pool).slice(0, 10); k = 0; score = 0; wrong = []; render();
}
function swap(html) {
  const go = () => { card.innerHTML = html; };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return go();
  const out = card.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-16px)' }], { duration: 160, easing: 'ease-in', fill: 'forwards' });
  out.finished.then(() => {
    go(); out.cancel(); card.animate([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.16,1,0.3,1)' });
  });
}
function render() {
  const [ch, q, opts, ok, why] = set[k];
  const order = shuffle(opts.map((o, i) => i));
  swap(`<div class="quiz__bar"><i style="transform:scaleX(${k / set.length})"></i></div>
    <div class="quiz__meta"><span>Question ${k + 1} of ${set.length}</span><span>Score ${score}</span></div>
    <p class="quiz__q">${q}</p>
    <div class="quiz__opts">${order.map(i => `<button data-i="${i}">${opts[i]}</button>`).join('')}</div>
    <p class="quiz__why" id="qWhy"></p>
    <div class="quiz__next"><button class="btn" id="qNext" hidden>${k + 1 < set.length ? 'Next question <span class="arrow" aria-hidden="true">→</span>' : 'See my score <span class="arrow" aria-hidden="true">→</span>'}</button></div>`);
  setTimeout(() => {
    card.querySelectorAll('.quiz__opts button').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.i;
      card.querySelectorAll('.quiz__opts button').forEach(x => { x.disabled = true; if (+x.dataset.i === ok) x.classList.add('right'); });
      if (i === ok) { score++; card.querySelector('#qWhy').innerHTML = `<strong>Right.</strong> ${why}`; }
      else { b.classList.add('wrong'); wrong.push(set[k]); card.querySelector('#qWhy').innerHTML = `<strong>Not quite.</strong> ${why}`; }
      const n = card.querySelector('#qNext'); n.hidden = false; n.focus();
      n.addEventListener('click', () => { k++; k < set.length ? render() : finish(); });
    }));
  }, 200);
}
function finish() {
  const b = best(); if (b[topic] == null || score > b[topic]) { b[topic] = score; try { localStorage.setItem(BEST, JSON.stringify(b)); } catch {} }
  showBest(); if (score >= 7) award('quiz-7'); if (score === 10) award('quiz-10');
  const msg = score === set.length ? 'Perfect. You could teach this.' : score >= 7 ? 'Excellent. A couple to revisit.' : score >= 4 ? 'Good start. The lessons will fill the gaps.' : 'Everyone starts at zero. Try a chapter, then come back.';
  swap(`<div class="quiz__bar"><i style="transform:scaleX(1)"></i></div>
    <p class="quiz__meta"><span>Finished</span></p>
    <p class="quiz__score">${score}/${set.length}</p>
    <p style="font-size:var(--step-lead);font-weight:500">${msg}</p>
    <div class="quiz__next"><button class="btn" id="qAgain">New set of questions</button>${wrong.length ? '<button class="btn btn--ghost" id="qWrong">Retry the ones I missed</button>' : ''}</div>`);
  setTimeout(() => {
    card.querySelector('#qAgain').addEventListener('click', () => start());
    const w = card.querySelector('#qWrong'); if (w) { const ws = wrong.slice(); w.addEventListener('click', () => start(ws)); }
  }, 200);
}
bindSeg('#qTopic', v => { topic = v; showBest(); start(); });
