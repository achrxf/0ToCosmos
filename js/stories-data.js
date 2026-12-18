// Twenty-four true stories from the history of physics, maths and astronomy.
// Each has a 30-second version (to retell) and a longer version.
const C = { math: '#f3ea7a', motion: '#fbb65c', gravity: '#b9c8ff', light: '#93f1f7', quantum: '#9ae187', space: '#ffb0cf', holes: '#ff8a6b', galaxies: '#d4f07a', theories: '#e9d5b5' };

export const STORIES = [
  {
    id: 'eratosthenes', ch: 'math', year: 'c. 240 BC', place: 'Alexandria, Egypt', field: 'Geometry',
    title: 'The man who measured the Earth with a stick',
    tell: 'Over 2,200 years ago, a librarian named Eratosthenes measured the size of the whole Earth using a stick, a shadow and a camel route.',
    body: [
      'Eratosthenes ran the great Library of Alexandria. He heard that in the town of Syene, far to the south, at noon on midsummer’s day the Sun shone straight down a deep well: no shadows at all.',
      'On the same day in Alexandria, a vertical stick still cast a short shadow. The angle of that shadow was about 7.2 degrees, which is one-fiftieth of a full circle. If the Sun’s rays arrive parallel, the only way to explain the difference is that the ground itself is curved.',
      'So the distance between the two towns, about 5,000 stadia as measured by travellers, must be one-fiftieth of the way around the Earth. Fifty times 5,000 gives 250,000 stadia. Depending on which length of “stadion” he used, his answer was within a few per cent, or at worst about fifteen per cent, of the real 40,075 km.',
    ],
    twist: 'He never left Egypt. Geometry did the travelling.',
    art: (c) => `<rect width="400" height="500" fill="#111"/><g stroke="${c}" stroke-width="6">${[0,1,2,3,4,5].map(i=>`<line x1="${40+i*64}" y1="20" x2="${40+i*64}" y2="210"/>`).join('')}</g><circle cx="200" cy="760" r="520" fill="${c}"/><rect x="118" y="200" width="10" height="70" fill="#000" transform="rotate(-9 123 270)"/><rect x="268" y="202" width="10" height="70" fill="#000"/><path d="M123 268 L80 262 L82 276 Z" fill="#000"/>`
  },
  {
    id: 'archimedes', ch: 'math', year: 'c. 250 BC', place: 'Syracuse, Sicily', field: 'Pi',
    title: 'Squeezing pi between two shapes',
    tell: 'Archimedes trapped pi between a 96-sided shape inside a circle and another outside it, and proved it lies between 3.1408 and 3.1429.',
    body: [
      'Nobody can measure a curved line perfectly with a straight ruler. Archimedes found a way around that: draw a polygon inside the circle and another outside it. The circle’s edge must be longer than the inside one and shorter than the outside one.',
      'He started with hexagons and kept doubling the sides: 12, 24, 48, 96. With 96-sided shapes and only hand calculation, he proved that pi is bigger than 3 and 10/71 and smaller than 3 and 1/7.',
      'That upper bound, 22/7, is still the fraction many people use for pi today.',
    ],
    twist: 'He did it with no algebra, no decimals and no zero.',
    art: (c) => `<rect width="400" height="500" fill="#111"/><circle cx="200" cy="250" r="150" fill="${c}"/><polygon points="${Array.from({length:12},(_,i)=>{const a=i/12*Math.PI*2;return (200+150*Math.cos(a)).toFixed(1)+','+(250+150*Math.sin(a)).toFixed(1)}).join(' ')}" fill="#000"/><circle cx="200" cy="250" r="12" fill="${c}"/>`
  },
  {
    id: 'galileo', ch: 'space', year: '1610', place: 'Padua, Italy', field: 'Telescope',
    title: 'Four tiny stars that moved',
    tell: 'Galileo pointed a home-made telescope at Jupiter and saw four little “stars” that moved around it: proof that not everything circles the Earth.',
    body: [
      'In January 1610 Galileo Galilei turned a telescope he had ground himself towards Jupiter. Next to it sat three, then four faint points of light in a straight line. Night after night they shifted position, disappearing behind the planet and reappearing.',
      'He realised they were moons orbiting Jupiter. That was a problem for the old belief that everything in the heavens revolves around the Earth: here was a little system with its own centre.',
      'He rushed out a short book, The Starry Messenger, that March. Those four moons, Io, Europa, Ganymede and Callisto, are still called the Galilean moons.',
    ],
    twist: 'He tried to name them after his patrons, the Medici family. The name did not stick.',
    art: (c) => `<rect width="400" height="500" fill="#111"/><circle cx="200" cy="250" r="60" fill="${c}"/>${[[-150,6],[-95,5],[110,7],[160,4]].map(([x,r])=>`<circle cx="${200+x}" cy="250" r="${r+3}" fill="#fff"/>`).join('')}<rect x="150" y="220" width="100" height="10" fill="#000"/><rect x="150" y="262" width="100" height="10" fill="#000"/>`
  },
  {
    id: 'newton', ch: 'gravity', year: '1665–66', place: 'Woolsthorpe, England', field: 'Gravity',
    title: 'A plague, a farm and an apple',
    tell: 'When plague closed Cambridge, a 23-year-old Isaac Newton went home to the farm and, in about 18 months, began calculus, split white light into colours and started on gravity.',
    body: [
      'In 1665 plague shut Cambridge University. Newton went back to his mother’s farmhouse at Woolsthorpe. There, mostly alone, he worked on the maths of change (what became calculus), passed sunlight through prisms to show white light is a mix of colours, and began thinking about why the Moon goes round the Earth.',
      'The apple? Newton himself told the story, as an old man in 1726, to his friend William Stukeley: seeing an apple fall made him wonder whether the same pull reaches all the way up to the Moon. There is no record of it hitting his head; that part was added later.',
      'His big idea was that the force pulling the apple down and the force holding the Moon in orbit are the same force, getting weaker with distance.',
    ],
    twist: 'The tree is still alive at Woolsthorpe Manor, over 350 years later.',
    art: (c) => `<rect width="400" height="500" fill="#111"/><circle cx="300" cy="120" r="46" fill="#fff"/><path d="M60 470 Q 140 120 300 120" stroke="${c}" stroke-width="6" fill="none" stroke-dasharray="14 12"/><circle cx="120" cy="330" r="42" fill="${c}"/><rect x="116" y="270" width="8" height="26" fill="${c}"/><rect y="440" width="400" height="60" fill="${c}"/>`
  },
  {
    id: 'romer', ch: 'light', year: '1676', place: 'Paris, France', field: 'Light',
    title: 'Timing a moon to clock the speed of light',
    tell: 'A Danish astronomer noticed that Jupiter’s moon Io was “late” whenever Earth was far from Jupiter, and realised light takes time to travel.',
    body: [
      'Io goes behind Jupiter every 42.5 hours, regular as a clock, and sailors hoped to use it to tell time at sea. But Ole Rømer, working at the Paris Observatory, found the eclipses ran up to about 22 minutes behind schedule when Earth was on the far side of its orbit from Jupiter, and early when it was near.',
      'His explanation: the light carrying the news of each eclipse needs extra time to cross the extra distance. Light is fast, but not infinitely fast.',
      'Using his numbers, Christiaan Huygens worked out a speed of roughly 220,000 km per second. The true value is about 300,000 km/s, but the first measurement of light’s speed was within a third of the answer.',
    ],
    twist: 'Most scientists then believed light arrives instantly. A moon proved them wrong.',
    art: (c) => `<rect width="400" height="500" fill="#111"/><circle cx="200" cy="250" r="160" fill="none" stroke="#333" stroke-width="6"/><circle cx="200" cy="250" r="30" fill="#fff"/><circle cx="200" cy="90" r="18" fill="${c}"/><circle cx="200" cy="410" r="18" fill="${c}"/><circle cx="330" cy="440" r="40" fill="#fbb65c"/><circle cx="292" cy="455" r="7" fill="#fff"/>`
  },
  {
    id: 'halley', ch: 'gravity', year: '1758', place: 'Dresden, Germany', field: 'Orbits',
    title: 'A comet that came back on time',
    tell: 'Edmond Halley used Newton’s gravity to predict a comet would return in 1758. He died before it arrived, but it came back, right on schedule.',
    body: [
      'Halley noticed that bright comets seen in 1531, 1607 and 1682 followed almost the same path across the sky, about 76 years apart. Using Newton’s new laws of gravity, he argued they were one comet on a long, stretched orbit around the Sun, and he predicted its return around 1758.',
      'Halley died in 1742. On Christmas night 1758, a farmer and amateur astronomer in Germany, Johann Palitzsch, spotted the comet coming back.',
      'It was the first time anyone had predicted the return of a comet, and a stunning proof that Newton’s gravity worked beyond the planets.',
    ],
    twist: 'Its last visit was 1986. It returns in 2061.',
    art: (c) => `<rect width="400" height="500" fill="#111"/><path d="M300 140 L40 420 L70 430 Z" fill="${c}"/><path d="M300 140 L80 460 L100 462 Z" fill="#fff" opacity="0.9"/><circle cx="300" cy="140" r="22" fill="#fff"/>`
  },
  {
    id: 'neptune', ch: 'gravity', year: '1846', place: 'Paris and Berlin', field: 'Prediction',
    title: 'A planet found with a pencil',
    tell: 'Uranus was wobbling off course, so a French mathematician calculated where an unseen planet must be. Astronomers looked there and found Neptune on the first night.',
    body: [
      'After Uranus was discovered in 1781, astronomers noticed it never quite followed the path gravity predicted. Something unseen seemed to be tugging on it.',
      'Urbain Le Verrier worked backwards: if there is a hidden planet, where must it be to cause exactly this wobble? He sent his answer to Johann Galle at the Berlin Observatory. On 23 September 1846, the night the letter arrived, Galle and his student Heinrich d’Arrest found a new planet within about a degree of the predicted spot.',
      'In England, John Couch Adams had made a similar calculation, and the two countries argued over the credit for years.',
    ],
    twist: 'It was discovered at a desk before anyone saw it in a telescope.',
    art: (c) => `<rect width="400" height="500" fill="#111"/><circle cx="250" cy="200" r="90" fill="#93f1f7"/><rect x="40" y="380" width="300" height="34" fill="${c}" transform="rotate(-20 190 397)"/><polygon points="40,430 60,400 72,428" fill="#fff" transform="rotate(-20 190 397)"/>`
  },
  {
    id: 'helium', ch: 'quantum', year: '1868', place: 'India and England', field: 'Spectra',
    title: 'The element found in the Sun first',
    tell: 'During an eclipse in 1868, astronomers saw a yellow line in sunlight that matched no known element. They named it after the Sun: helium. It was found on Earth 27 years later.',
    body: [
      'Every element glows with its own set of colours, a kind of barcode. Split its light with a prism and you see the bars.',
      'During a total solar eclipse on 18 August 1868, Pierre Janssen, watching from India, studied the glowing gas around the Sun and saw a bright yellow line that matched no element on Earth. Norman Lockyer in England saw it too and argued it belonged to a new element. He named it helium, from Helios, the Greek word for the Sun.',
      'Many chemists doubted it. Then in 1895 William Ramsay found helium in a uranium mineral on Earth.',
    ],
    twist: 'Helium is the second most common element in the universe, yet it was discovered 150 million km away.',
    art: (c) => `<rect width="400" height="500" fill="#111"/>${['#ff3b3b','#ff8a1f','#ffe14a','#7be36b','#3bb3ff','#5b5bff','#a64bff'].map((col,i)=>`<rect x="${30+i*49}" y="120" width="49" height="260" fill="${col}" opacity="0.35"/>`).join('')}<rect x="160" y="100" width="14" height="300" fill="#ffe14a"/><circle cx="200" cy="440" r="26" fill="${c}"/>`
  },
  {
    id: 'einstein1905', ch: 'light', year: '1905', place: 'Bern, Switzerland', field: 'Relativity',
    title: 'The patent clerk’s miracle year',
    tell: 'In one year, a 26-year-old patent office clerk who could not get a university job published four papers that changed physics, including E = mc².',
    body: [
      'Albert Einstein spent his days checking patent applications for inventions in Bern. In his spare time he thought about physics.',
      'In 1905 he published four papers. One said light comes in packets (later called photons), which won him the Nobel Prize. One explained the jiggling of pollen grains in water, finally convincing doubters that atoms are real. One introduced special relativity: the speed of light is the same for everyone, so time and space must stretch. And a short follow-up showed that mass and energy are the same thing: E = mc².',
      'Physicists call it his “annus mirabilis”, the miracle year.',
    ],
    twist: 'His Nobel Prize was not for relativity, but for light coming in packets.',
    art: (c) => `<rect width="400" height="500" fill="#111"/>${[0,1,2,3].map(i=>`<rect x="${60+i*40}" y="${90+i*40}" width="200" height="260" fill="${i===3?c:'#2a2a2a'}"/>`).join('')}<text x="${200}" y="${330}" font-family="Red Hat Display, Arial Black, sans-serif" font-weight="900" font-size="54" text-anchor="middle" fill="#000">E=mc²</text>`
  },
  {
    id: 'eclipse1919', ch: 'gravity', year: '1919', place: 'Príncipe and Sobral', field: 'Curved space',
    title: 'The eclipse that made Einstein famous',
    tell: 'Einstein said the Sun’s gravity bends starlight. In 1919 two expeditions photographed stars during an eclipse and found them shifted, just as he predicted.',
    body: [
      'General relativity, finished in 1915, said that mass bends space, so starlight passing close to the Sun should curve slightly, making the star appear a little out of place. Normally the Sun’s glare hides those stars. During a total eclipse it does not.',
      'On 29 May 1919, Arthur Eddington’s team on the island of Príncipe, off West Africa, and a second team in Sobral, Brazil, photographed the stars around the darkened Sun. Compared with photos of the same stars at night, they had moved by close to the amount Einstein predicted: twice what Newton’s physics would give.',
      'When the result was announced in London that November, newspapers around the world ran it on the front page. Einstein became the most famous scientist alive.',
    ],
    twist: 'Clouds nearly ruined it: Eddington got only a few usable plates.',
    art: (c) => `<rect width="400" height="500" fill="#111"/><circle cx="200" cy="240" r="120" fill="${c}"/><circle cx="200" cy="240" r="96" fill="#000"/><circle cx="352" cy="110" r="8" fill="#fff"/><circle cx="366" cy="96" r="8" fill="none" stroke="#fff" stroke-width="3"/>`
  },
  {
    id: 'leavitt', ch: 'space', year: '1912 / 1929', place: 'Harvard and California', field: 'Distances',
    title: 'A ruler for the universe',
    tell: 'Henrietta Leavitt found blinking stars whose rhythm reveals their true brightness. Edwin Hubble used them to prove galaxies exist beyond ours, and that the universe is expanding.',
    body: [
      'Henrietta Swan Leavitt worked at Harvard Observatory as one of the “computers”, women hired to study photographic plates. She found that certain pulsing stars, called Cepheids, follow a rule: the slower they blink, the brighter they truly are. Compare that true brightness with how bright one looks and you know how far away it is.',
      'In 1923, Edwin Hubble found a Cepheid in the Andromeda “nebula”. It was so faint that Andromeda had to be far outside our Milky Way: a whole other galaxy. On the photographic plate he crossed out “N” (for nova) and wrote “VAR!”.',
      'By 1929 Hubble showed that galaxies are moving away from us, the farther the faster. Georges Lemaître, a Belgian priest and physicist, had already worked this out from Einstein’s equations in 1927. The universe is expanding.',
    ],
    twist: 'In 1900, many astronomers thought the Milky Way was the entire universe.',
    art: (c) => `<rect width="400" height="500" fill="#111"/>${[[200,250,0],[110,150,1],[300,140,1],[90,370,1],[320,360,1],[200,80,1],[200,430,1]].map(([x,y,a])=>`<circle cx="${x}" cy="${y}" r="${a?16:26}" fill="${a?'#fff':c}"/>`).join('')}${[[110,150],[300,140],[90,370],[320,360],[200,80],[200,430]].map(([x,y])=>{const dx=(x-200)*0.25,dy=(y-250)*0.25;return `<line x1="${x}" y1="${y}" x2="${x+dx}" y2="${y+dy}" stroke="${c}" stroke-width="5"/>`}).join('')}`
  },
  {
    id: 'payne', ch: 'quantum', year: '1925', place: 'Harvard, USA', field: 'Stars',
    title: 'What the stars are really made of',
    tell: 'Cecilia Payne showed that stars are made mostly of hydrogen and helium. A senior astronomer told her to call it “almost certainly not real”. She was right.',
    body: [
      'In the 1920s most astronomers assumed the Sun was made of roughly the same mix of elements as the Earth: lots of iron, silicon and oxygen.',
      'Cecilia Payne, a young British student at Harvard, used new quantum physics to read the barcodes of starlight properly, taking temperature into account. Her result for her doctoral thesis in 1925: stars are overwhelmingly hydrogen and helium.',
      'The leading astronomer Henry Norris Russell persuaded her to write that the result was “almost certainly not real”. A few years later he reached the same conclusion himself. Her thesis is now often called one of the most important ever written in astronomy.',
    ],
    twist: 'She later became the first woman to head a department at Harvard.',
    art: (c) => `<rect width="400" height="500" fill="#111"/><circle cx="200" cy="250" r="150" fill="${c}"/><text x="200" y="290" font-family="Red Hat Display, Arial Black, sans-serif" font-weight="900" font-size="120" text-anchor="middle" fill="#000">H He</text>`
  },
  {
    id: 'chandra', ch: 'space', year: '1930', place: 'At sea, Arabian Sea', field: 'Dead stars',
    title: 'A 19-year-old on a ship finds a limit for stars',
    tell: 'On the boat from India to England, 19-year-old Subrahmanyan Chandrasekhar calculated that a dead star heavier than about 1.4 Suns must collapse. Experts laughed. He won the Nobel Prize 53 years later.',
    body: [
      'When a star like the Sun dies, it leaves a white dwarf: a hot core about the size of Earth, held up by electrons that refuse to be squeezed any further.',
      'Sailing to study at Cambridge in 1930, Chandrasekhar combined relativity with quantum physics and found that this support has a limit. Above roughly 1.4 times the Sun’s mass, nothing can stop the core from collapsing further.',
      'In 1935 Arthur Eddington, the most famous astronomer in Britain, mocked the idea in public. But Chandrasekhar was right: the collapse makes neutron stars and black holes. He shared the Nobel Prize in 1983.',
    ],
    twist: 'NASA named its great X-ray telescope after him: Chandra.',
    art: (c) => `<rect width="400" height="500" fill="#111"/><circle cx="270" cy="150" r="46" fill="#fff"/><path d="M40 360 L360 360 L320 410 L80 410 Z" fill="${c}"/><rect x="180" y="270" width="10" height="90" fill="${c}"/><path d="M190 280 L270 340 L190 340 Z" fill="#fff"/><rect y="430" width="400" height="70" fill="#1d2b4a"/>`
  },
  {
    id: 'penzias', ch: 'space', year: '1964', place: 'New Jersey, USA', field: 'Big Bang',
    title: 'The pigeons and the Big Bang',
    tell: 'Two radio engineers could not get rid of a faint hiss in their antenna. They even cleaned out pigeon droppings. The hiss was the afterglow of the Big Bang.',
    body: [
      'Arno Penzias and Robert Wilson were using a giant horn-shaped radio antenna at Bell Labs. Wherever they pointed it, day or night, there was a faint, steady noise.',
      'They checked everything. A pair of pigeons were nesting in the horn, so they removed the birds and cleaned out what they politely called a “white dielectric material”. The hiss stayed.',
      'Nearby at Princeton, a team led by Robert Dicke was building an instrument to search for the leftover heat of the Big Bang. When they heard about the hiss, they knew instantly what it was, and Dicke reportedly told his colleagues they had been scooped. Penzias and Wilson won the Nobel Prize in 1978.',
    ],
    twist: 'A small part of the static on an old untuned television was this same afterglow.',
    art: (c) => `<rect width="400" height="500" fill="#111"/><path d="M60 380 L300 220 L340 300 L100 420 Z" fill="${c}"/><rect x="80" y="400" width="40" height="70" fill="${c}"/><ellipse cx="300" cy="185" rx="28" ry="18" fill="#fff"/><circle cx="322" cy="170" r="11" fill="#fff"/><polygon points="332,168 346,172 332,176" fill="#fbb65c"/>`
  },
  {
    id: 'bell', ch: 'space', year: '1967', place: 'Cambridge, England', field: 'Pulsars',
    title: 'Little green men',
    tell: 'A student checking miles of chart paper spotted a pulse every 1.33 seconds. For a while it was nicknamed “LGM-1”: Little Green Men. It was a spinning dead star.',
    body: [
      'Jocelyn Bell, a graduate student, helped build a radio telescope from posts and wire, then checked its output by hand: around 30 metres of paper chart every day.',
      'In 1967 she noticed a bit of “scruff” that came back. Zooming in, it was a pulse repeating every 1.33 seconds, more regular than almost anything natural anyone knew. Half-jokingly, the team labelled it LGM-1, for Little Green Men.',
      'Then she found a second one elsewhere in the sky; aliens were unlikely to signal from two places at once. They were pulsars: neutron stars, spinning and sweeping a beam across Earth like a lighthouse.',
    ],
    twist: 'The 1974 Nobel Prize went to her supervisor. In 2018 she won a $3 million prize and gave it all to help under-represented students study physics.',
    art: (c) => `<rect width="400" height="500" fill="#111"/><path d="M20 300 ${Array.from({length:9},(_,i)=>`L${40+i*42} 300 L${48+i*42} 170 L${56+i*42} 300`).join(' ')} L380 300" stroke="${c}" stroke-width="6" fill="none"/><circle cx="200" cy="410" r="22" fill="#fff"/><path d="M200 410 L60 360 L60 380 Z M200 410 L340 460 L340 440 Z" fill="${c}"/>`
  },
  {
    id: 'hammer', ch: 'motion', year: '1971', place: 'The Moon', field: 'Falling',
    title: 'A hammer and a feather on the Moon',
    tell: 'On the Moon, astronaut David Scott dropped a hammer and a falcon feather at the same time. With no air to slow the feather, they hit the dust together.',
    body: [
      'Galileo argued that, without air, heavy and light objects fall at exactly the same rate. On Earth it is hard to show, because air holds a feather back.',
      'In 1971, standing on the Moon during the Apollo 15 mission, commander David Scott held up a geology hammer and a falcon feather in front of the TV camera and let go. They fell side by side and landed at the same moment.',
      'He told the watching world that Galileo had been right. Why a falcon feather? Their lunar module was named Falcon.',
    ],
    twist: 'Nobody ever found the feather again. It is presumably still up there.',
    art: (c) => `<rect width="400" height="500" fill="#111"/><rect y="400" width="400" height="100" fill="#666"/><rect x="110" y="200" width="16" height="110" fill="${c}"/><rect x="82" y="190" width="72" height="30" fill="${c}"/><path d="M280 190 Q 320 250 290 320 Q 262 250 280 190 Z" fill="#fff"/><line x1="285" y1="200" x2="292" y2="330" stroke="#111" stroke-width="3"/>`
  },
  {
    id: 'paledot', ch: 'space', year: '1990', place: '6 billion km away', field: 'Perspective',
    title: 'The pale blue dot',
    tell: 'As Voyager 1 left the solar system, Carl Sagan persuaded NASA to turn its camera round. Earth showed up as a speck smaller than one pixel, caught in a sunbeam.',
    body: [
      'Voyager 1 was launched in 1977 and flew past Jupiter and Saturn. By 1990 it was about 6 billion kilometres from home, heading out of the solar system.',
      'The astronomer Carl Sagan argued for one last picture: turn around and photograph the planets. Some worried that pointing the camera near the Sun might damage it. On 14 February 1990 it took the shots anyway.',
      'In one frame, Earth is a tiny bluish dot, less than a single pixel, sitting in a streak of scattered sunlight. Sagan wrote that every person you have ever heard of lived out their life on that mote of dust.',
    ],
    twist: 'Voyager 1 is still sending signals home, now more than 20 billion km away.',
    art: (c) => `<rect width="400" height="500" fill="#111"/><path d="M0 0 L400 0 L400 60 L0 260 Z" fill="${c}" opacity="0.28"/><path d="M0 120 L400 0 L400 30 L0 200 Z" fill="${c}" opacity="0.35"/><circle cx="250" cy="96" r="5" fill="#93f1f7"/>`
  },
  {
    id: 'ligo', ch: 'gravity', year: '2015', place: 'Louisiana and Washington', field: 'Spacetime',
    title: 'Hearing two black holes collide',
    tell: 'In 2015, two giant detectors felt space itself stretch and squeeze by a few thousandths of the width of a proton. The cause: two black holes that merged 1.3 billion years ago.',
    body: [
      'Einstein predicted in 1916 that violent events would send ripples through spacetime: gravitational waves. He doubted anyone could ever detect them; the effect is unimaginably small.',
      'LIGO uses lasers bouncing along two 4-kilometre tubes at right angles. When a wave passes, one tube gets a tiny bit longer and the other shorter. On 14 September 2015, both LIGO sites, 3,000 km apart, recorded the same chirp, milliseconds apart.',
      'It came from two black holes, about 36 and 29 times the Sun’s mass, spiralling together. In a fraction of a second they turned about three Suns’ worth of mass into pure gravitational-wave energy. Three of the project’s founders won the Nobel Prize in 2017.',
    ],
    twist: 'Turned into sound, the signal is a short rising “whoop”.',
    art: (c) => `<rect width="400" height="500" fill="#111"/>${[180,140,100,60].map((r,i)=>`<circle cx="200" cy="250" r="${r}" fill="none" stroke="${c}" stroke-width="6" opacity="${0.3+i*0.2}"/>`).join('')}<circle cx="178" cy="250" r="22" fill="#000" stroke="#fff" stroke-width="4"/><circle cx="226" cy="250" r="18" fill="#000" stroke="#fff" stroke-width="4"/>`
  },
  {
    id: 'hawking', ch: 'holes', year: '1974', place: 'Cambridge, England', field: 'Black holes',
    title: 'Black holes are not so black',
    tell: 'Stephen Hawking set out to prove a colleague wrong and found, to his own surprise, that black holes must glow faintly and, very slowly, evaporate.',
    body: [
      'A young physicist, Jacob Bekenstein, had argued that black holes have a temperature. Hawking thought this was nonsense: anything with a temperature glows, and nothing escapes a black hole.',
      'To prove it, he combined quantum physics with general relativity near a horizon. His maths kept insisting the opposite: the horizon should give off a faint glow, now called Hawking radiation, and the hole should slowly lose mass.',
      'He announced it in 1974 in a paper titled “Black hole explosions?”. For a black hole the mass of the Sun, the glow is far colder than space itself, so it has never been measured. But it became the first real clue to how quantum physics and gravity fit together.',
    ],
    twist: 'Hawking asked for the entropy formula, which shows black holes have a temperature, to be carved on his memorial stone. It is.',
    art: (c) => `<rect width="400" height="500" fill="#111"/>${Array.from({length:28},(_,i)=>{const a=i/28*6.283;return `<circle cx="${200+Math.cos(a)*(120+(i%3)*22)}" cy="${250+Math.sin(a)*(120+(i%3)*22)}" r="${3+(i%2)*2}" fill="${c}"/>`}).join('')}<circle cx="200" cy="250" r="100" fill="#000" stroke="${c}" stroke-width="5"/>`
  },
  {
    id: 'cygnus', ch: 'holes', year: '1974', place: 'Caltech, California', field: 'Black holes',
    title: 'The bet Hawking hoped to lose',
    tell: 'Stephen Hawking bet his friend Kip Thorne that the X-ray source Cygnus X-1 was not a black hole. He wanted to lose: it would prove his life’s work was about something real.',
    body: [
      'Cygnus X-1 is a blue giant star in orbit around something invisible, about 7,000 light-years away. Gas pulled off the star heats up and shines in X-rays as it falls in.',
      'In 1974 Hawking called it an “insurance policy”: if black holes turned out not to exist, at least he would win the bet. The stake was a magazine subscription.',
      'As measurements piled up, the invisible companion proved far too heavy to be anything but a black hole: now known to be about 21 times the Sun’s mass. In 1990 Hawking broke into Thorne’s office and signed the bet over, conceding.',
    ],
    twist: 'It was one of the first objects to be widely accepted as a black hole.',
    art: (c) => `<rect width="400" height="500" fill="#111"/><circle cx="130" cy="250" r="78" fill="#bcd3ff"/><path d="M190 240 C 240 230 260 250 285 250" stroke="#bcd3ff" stroke-width="10" fill="none"/><ellipse cx="290" cy="250" rx="70" ry="16" fill="${c}"/><circle cx="290" cy="250" r="14" fill="#000"/>`
  },
  {
    id: 'rubin', ch: 'galaxies', year: '1970s', place: 'Washington, D.C.', field: 'Dark matter',
    title: 'Vera Rubin and the missing mass',
    tell: 'Vera Rubin measured how fast stars orbit at the edges of galaxies. They were far too fast. Either gravity was wrong, or galaxies are wrapped in matter nobody can see.',
    body: [
      'In 1933, Fritz Zwicky noticed galaxies in the Coma cluster moving so fast the cluster should fly apart. He proposed invisible “dark matter”, and was largely ignored.',
      'In the 1970s, Vera Rubin and Kent Ford measured the speed of stars and gas across spiral galaxies like Andromeda. Outer stars should move slower, as Neptune moves slower than Earth. Instead, the speeds stayed flat right out to the edge.',
      'Galaxy after galaxy showed the same thing. The best explanation is a vast halo of unseen matter, about five times more than the ordinary kind. What it is made of is still unknown.',
    ],
    twist: 'In 2025 the Vera C. Rubin Observatory in Chile released its first images, named in her honour.',
    art: (c) => `<rect width="400" height="500" fill="#111"/><circle cx="200" cy="230" r="170" fill="${c}" opacity="0.14"/>${[40,80,120,160].map((r,i)=>`<ellipse cx="200" cy="230" rx="${r}" ry="${r*0.42}" fill="none" stroke="#fff" stroke-width="3" opacity="${1-i*0.15}"/>`).join('')}<circle cx="200" cy="230" r="16" fill="#ffe8b8"/><path d="M40 460 Q 90 380 140 400 L 360 400" stroke="${c}" stroke-width="8" fill="none"/>`
  },
  {
    id: 'acceleration', ch: 'galaxies', year: '1998', place: 'Two rival teams', field: 'Dark energy',
    title: 'The universe is speeding up',
    tell: 'Two rival teams set out to measure how fast the universe’s expansion was slowing down. Both found it was speeding up.',
    body: [
      'Gravity pulls everything together, so astronomers expected the expansion of the universe to be slowing. The question was by how much: enough to stop it one day, or not?',
      'To find out, two teams used exploding white dwarf stars, type Ia supernovae, which all shine with nearly the same true brightness. How faint one looks tells you its distance. Comparing distance with redshift tells you how the expansion changed over time.',
      'The distant supernovae were about a quarter fainter than expected. Something was pushing the universe apart faster and faster. It was named dark energy; it makes up about 68% of everything, and nobody knows what it is. The leaders won the Nobel Prize in 2011.',
    ],
    twist: 'Each team half expected the other to find the error. Neither did.',
    art: (c) => `<rect width="400" height="500" fill="#111"/>${Array.from({length:40},(_,i)=>{const a=i*2.4,r=12+i*4.5;return `<circle cx="${200+Math.cos(a)*r}" cy="${250+Math.sin(a)*r}" r="${2+i*0.12}" fill="#fff"/>`}).join('')}<circle cx="320" cy="120" r="16" fill="${c}"/><circle cx="320" cy="120" r="34" fill="none" stroke="${c}" stroke-width="4"/>`
  },
  {
    id: 'higgs', ch: 'theories', year: '2012', place: 'CERN, Geneva', field: 'Particles',
    title: 'The 48-year wait for the Higgs',
    tell: 'In 1964 Peter Higgs predicted a new particle. On 4 July 2012, after nearly half a century and the largest machine ever built, CERN announced they had found it.',
    body: [
      'In 1964, several physicists including Peter Higgs, François Englert and Robert Brout showed how particles could get mass from a field filling all of space. Higgs pointed out that the field should come with a particle of its own.',
      'Finding it meant smashing protons together at enormous energies and searching billions of collisions for a rare signal. CERN built the Large Hadron Collider, a 27-kilometre ring of magnets cooled colder than outer space, which started running in 2008.',
      'On 4 July 2012 the two big experiments, ATLAS and CMS, both announced a new particle at about 125 GeV. Higgs, then 83, was in the audience and wiped away tears. He and Englert won the Nobel Prize in 2013.',
    ],
    twist: 'Higgs disliked the nickname “the God particle”, invented for a book title.',
    art: (c) => `<rect width="400" height="500" fill="#111"/><circle cx="200" cy="250" r="160" fill="none" stroke="${c}" stroke-width="10"/>${Array.from({length:14},(_,i)=>{const a=i/14*6.283;return `<line x1="200" y1="250" x2="${200+Math.cos(a)*(60+(i%4)*30)}" y2="${250+Math.sin(a)*(60+(i%4)*30)}" stroke="#fff" stroke-width="3"/>`}).join('')}<circle cx="200" cy="250" r="12" fill="#f3ea7a"/>`
  },
  {
    id: 'superstrings', ch: 'theories', year: '1984', place: 'Aspen, Colorado', field: 'String theory',
    title: 'The calculation that started a revolution',
    tell: 'For years almost nobody worked on string theory. Then in 1984, two physicists showed its maths fitted together perfectly, and hundreds of physicists changed fields.',
    body: [
      'String theory began in the late 1960s as an attempt to explain the strong force. It failed at that, but it kept producing a strange particle with exactly the properties of a graviton.',
      'Michael Green and John Schwarz thought it might be a theory of everything. But many versions contained “anomalies”, contradictions that would make the theory nonsense.',
      'Working one summer in Aspen in 1984, they found that in ten dimensions, with one particular symmetry, every anomaly cancelled exactly. The “first superstring revolution” followed. A second came in 1995, when Edward Witten showed the five versions were parts of one larger theory, M-theory.',
    ],
    twist: 'Forty years later, string theory has still not made a prediction anyone has tested.',
    art: (c) => `<rect width="400" height="500" fill="#111"/><path d="${Array.from({length:121},(_,i)=>{const t=i/120*6.283,r=120+28*Math.sin(5*t);return `${i?'L':'M'}${200+Math.cos(t)*r} ${250+Math.sin(t)*r}`}).join(' ')}Z" fill="none" stroke="${c}" stroke-width="9"/>`
  },
];

export function storyArt(s) { return `<svg viewBox="0 0 400 500" role="img" aria-label="${s.title}" preserveAspectRatio="xMidYMid slice">${s.art(C[s.ch])}</svg>`; }
export const STORY_COL = C;
