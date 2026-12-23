# Zero to Cosmos

A free learning site for physics, maths and space that starts from zero: no maths needed beyond middle school.

* **9 chapters, 62 lessons:** Numbers, Motion, Gravity, Light & Time, Quantum, Space, Black holes, Galaxies & the dark universe, and Big theories (the Standard Model, the Higgs, string theory, extra dimensions, loop quantum gravity and the theory of everything). Every lesson has a big idea, a "guess first" prediction, a live simulation, the maths explained gently, a true story to retell, and a quick check that ticks the lesson off.
* **3D scenes drawn live:** a 60,000-star galaxy, planets, a solar system running on real orbit times, electron orbitals, curved spacetime, a black hole ray-traced in real time, galaxies colliding, the cosmic web and a Calabi–Yau shape from string theory.
* **A 3D night sky:** all 5,044 stars you can see with your own eyes, with names, constellation lines and the Milky Way. You can view the sky from 24 cities at any hour, follow 7 guided tours, tap any star for a fact card, and leave Earth to fly between the stars at their real distances.
* **Fly free:** an open-world spaceship at true scale, with moons, Pluto, Voyager 1, two nebulae, the Milky Way's black hole, the galaxy from outside and Andromeda, and 13 missions. W A S D to move, the mouse to look (no button held), Shift for speed, Space and C for up and down, the wheel for a quick hop, Esc to free the mouse.
* **Gravity lab:** a 3D sandbox where you throw planets, stars and black holes onto a bending sheet of space, with 9 starting set-ups and 5 challenges.
* **The scale of everything:** one zoom through 37 objects, from the Planck length to the observable universe.
* **Tonight's sky:** the Moon, the planets and the best time to look for your city, 30 nights ahead, and a countdown to the solar eclipse of 2 August 2027.
* **Explorer's passport:** 41 stamps to collect, a certificate to download, and a file to move your progress to another device.
* **Search** (press `/`), **read-aloud** lessons and stories, and **offline use** once pages have been opened.
* **24 true stories,** a **54-question quiz** and a **glossary** of every word. You can tap any underlined word on the site to see what it means.
* Progress is saved in your own browser. The site has no server, no tracking and no sign-up.

## Put it online with GitHub Pages (free)

1. Create a new repository on GitHub, for example `0ToCosmos`.
2. Upload everything in this folder, including the hidden `.nojekyll` file.
   * Easiest way: on the repository page, click **Add file → Upload files** and drag the files in.
   * Or from a terminal: `git init && git add . && git commit -m "Zero to Cosmos" && git branch -M main && git remote add origin https://github.com/YOUR-NAME/zero-to-cosmos.git && git push -u origin main`
3. In the repository, go to **Settings → Pages**, set **Source** to *Deploy from a branch*, choose `main` and `/ (root)`, then click **Save**.
4. After a minute or two, your site will be live at `https://achrxf.github.io/0ToCosmos/`.

## Run it on your computer

Browsers block some features on pages opened straight from a file, so start a tiny local server in this folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Edit or add content

The pages are built from `src/` by a small script that adds the shared navigation and footer:

```
python3 build.py
```

* Lesson text is in `src/*.html`. Each chapter's simulations are in `js/<chapter>.js`.
* The stories are in `js/stories-data.js`, the glossary is in `js/glossary.js`, and the quiz questions are in `js/quiz.js`.
* Styles are in `css/`. The cinematic effects (letter-by-letter headlines, page wipes, magnetic buttons, scroll depth) are in `js/fx.js`.
* The night sky's data is in `js/sky-data.js`, made by `tools/make_sky_data.py` from the d3-celestial catalogue. The star fact cards are in `js/sky-stars.js`.
* Three.js (r170), Lenis (smooth scrolling) and the Inter typeface are included in `lib/` and `fonts/`, so the site has no outside dependencies.

## How the new parts work

* **Fly free** (`js/fly.js`, `js/fly-deep.js`): the planets and Pluto are where they are today, and stars are at their measured distances. Jupiter's four big moons are in their real positions; Titan and Triton are at the right distance but placed by hand. The asteroid positions are random, Voyager 1 is drawn 100 times too big, and the surfaces of the small moons and Pluto, the nebulae and the galaxies are artistic. Speed scales with the distance to the nearest object, so a planet takes seconds and the next star about a minute.
* **The view from a city** (`js/land.js`): the hills, the skyline and the water are made up and drawn per pixel, so they stay sharp when you zoom. The sky above them is the real one.
* **Gravity lab** (`js/lab.js`): real Newtonian gravity between every pair of bodies, in made-up units. The sheet is a picture of the pull, not a real shape.
* **Tonight's sky** (`js/tonight.js`): worked out in the browser. The eclipse times per city were computed beforehand with [astronomy-engine](https://github.com/cosinekitty/astronomy) (MIT licence).
* **Offline and updates:** `build.py` writes `sw.js` from `tools/sw-template.js`. It asks for the newest pages first and falls back to the saved copy, so visitors do not get stuck on an old version. Run `python3 build.py` after every change.

## Design

True black, one typeface (the system font on Apple devices, [Inter](https://rsms.me/inter/) elsewhere, SIL OFL), one colour per chapter used only where it means something. The styles live in `css/site.css`; the motion (weighted scrolling, entrances, the chapter bar, the rails, the growing pictures) in `js/fx.js`. All motion is switched off for people who ask their device for less of it.

The chapter pictures in `img/art/` were modelled and rendered in Blender Cycles for this site, except the black hole and the galaxy, which are stills of the live scenes.

## Credits

* Planet, Moon and Sun surface maps, Saturn's rings and the starry backdrop: [Solar System Scope](https://www.solarsystemscope.com/textures/), CC BY 4.0 (licence in `tools/solarsystemscope-LICENSE.txt`).
* The galaxy and black hole disc images were rendered in Blender 5.3 from node setups in `tools/blender/`.
* Sun, Moon and planet positions use the Astronomical Almanac's low-precision formulas and JPL's approximate planetary elements (`js/ephem.js`).

* Star positions, brightness and colours come from the Hipparcos catalogue. The constellation figures follow the IAU, and the Milky Way outline comes from the same source. All of this arrives through [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn (BSD 3-clause licence).
* [Three.js](https://threejs.org) and [Lenis](https://lenis.darkroom.engineering) are both under the MIT licence. Inter is under the SIL Open Font License.

Everything respects the operating system's "reduce motion" setting.
