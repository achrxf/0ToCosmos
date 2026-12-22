// Every stamp in the explorer's passport. Kept apart from the page so any part of the site can award one.
export const TOTALS = { math: 7, motion: 7, gravity: 6, light: 7, quantum: 6, space: 7, holes: 7, galaxies: 7, theories: 8 };
export const COLS = { learn: '#93f1f7', fly: '#ffb0cf', lab: '#b9c8ff', sky: '#f3ea7a', play: '#9ae187' };
export const GROUPS = { learn: 'Learning', fly: 'Places visited', lab: 'Gravity lab', sky: 'Night sky', play: 'Curiosity' };
const ch = (k, n) => [`ch-${k}`, 'learn', n, `Finish every lesson in ${n}`, `${k}.html`];
const go = (k, n, how) => [`visit-${k}`, 'fly', n, how || `Fly to ${n}`, `sky.html?fly=${k}`];
// id, group, name, how to earn it, where
export const STAMPS = [
  ['first', 'learn', 'First step', 'Pass your first quick check', 'math.html'],
  ch('math', 'Numbers'), ch('motion', 'Motion'), ch('gravity', 'Gravity'), ch('light', 'Light & Time'), ch('quantum', 'Quantum'),
  ch('space', 'Space'), ch('holes', 'Black holes'), ch('galaxies', 'Galaxies'), ch('theories', 'Big theories'),
  ['quiz-7', 'learn', 'Sharp mind', 'Score 7 or more in the quiz', 'quiz.html'],
  ['quiz-10', 'learn', 'Perfect ten', 'Score 10 out of 10 in the quiz', 'quiz.html'],
  go('moon', 'the Moon'), go('mars', 'Mars'), go('jupiter', 'Jupiter'), go('saturn', 'Saturn'), go('neptune', 'Neptune'), go('pluto', 'Pluto'),
  ['moons', 'fly', 'Galileo’s four', 'Visit Io, Europa, Ganymede and Callisto', 'sky.html?fly=io'],
  ['rings', 'fly', 'Ring runner', 'Fly through Saturn’s rings', 'sky.html?fly=saturn'],
  go('voyager', 'Voyager 1', 'Catch up with Voyager 1'),
  ['light', 'fly', 'Rule breaker', 'Fly faster than light (nothing real can)', 'sky.html?fly=free'],
  go('alpha', 'Alpha Centauri', 'Reach the nearest star system'),
  ['belt', 'fly', 'Belt breaker', 'Visit Alnitak, Alnilam and Mintaka', 'sky.html?fly=alnitak'],
  go('orion', 'the Orion Nebula', 'Fly into the Orion Nebula'),
  go('sgra', 'Sagittarius A*', 'Meet the black hole at the centre of our galaxy'),
  ['outside', 'fly', 'Outside looking in', 'See the whole Milky Way from outside', 'sky.html?fly=outside'],
  go('andromeda', 'Andromeda', 'Reach another galaxy'),
  ['home', 'fly', 'Homecoming', 'Return to Earth from beyond the Milky Way', 'sky.html?fly=earth'],
  ['lab-orbit', 'lab', 'Orbit maker', 'Launch a planet that survives 3 full orbits', 'lab.html'],
  ['lab-moon', 'lab', 'Moon maker', 'Put a moon in orbit around a giant planet', 'lab.html'],
  ['lab-binary', 'lab', 'Star dance', 'Make two stars orbit each other', 'lab.html'],
  ['lab-eject', 'lab', 'Slingshot', 'Throw something out of the system for good', 'lab.html'],
  ['lab-hole', 'lab', 'Feeding time', 'Let a black hole swallow a star', 'lab.html'],
  ['belt-tour', 'sky', 'Orion’s Belt', 'Take the Orion’s Belt tour', 'sky.html?tour=belt'],
  ['moon-look', 'sky', 'Moon watcher', 'Find tonight’s Moon', 'sky.html?tour=moon'],
  ['tonight', 'sky', 'Tonight’s plan', 'Check what is up tonight', 'tonight.html'],
  ['scale-small', 'play', 'Rock bottom', 'Zoom in to the smallest length that means anything', 'scale.html'],
  ['scale-big', 'play', 'The whole thing', 'Zoom out to the observable universe', 'scale.html'],
  ['story-1', 'play', 'Good listener', 'Read a story', 'stories.html'],
  ['story-all', 'play', 'Storyteller', 'Read all 24 stories', 'stories.html'],
];
