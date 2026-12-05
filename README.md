# Vaibhav Katkar, portfolio

A prerendered React site with one live figure in it: Prahari, an original machine that lands on a mountain deck, then stays with the reader. He watches the pointer, sprays the portrait in About out of his palm, turns his right hand into a tool that builds one machine for each group of skills, and opens the deck to make the five projects. Each project has its own case study at `/work/...`.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev        # http://localhost:5230
npm run build      # type check, bundle, then render every route to HTML in dist/
npm run preview    # serve dist/ at http://localhost:4330
npm test           # end-to-end checks on dist/ (needs Google Chrome). Add -- --links to call external links
npm run test:motion  # the landing frame by frame: hover, feet, jerks, and whether his face follows the pointer
```

`dist/` is plain static files for any static host, at the root of a domain. `404.html` is picked up by Netlify, Vercel, Cloudflare Pages and GitHub Pages.

Once you know the address, change `og:image` in `index.html` to a full URL (`https://your-domain/media/share.jpg`). Link previews need that.

## Change the content

Facts live in `src/content/`. Section headings and a few captions are in `src/sections/`.

| File | What it holds |
|---|---|
| `profile.ts` | Name, intro, About text, contact links, resume |
| `skills.ts` | Technology groups, and which work used them |
| `projects.ts` | The five projects: names, status, links, diagrams, screenshots, plus earlier work |
| `cases.ts` | Case-study text: overview, my part, features with their state, what was hard, what is next |
| `work.ts` | Company work, contributions and internship dates |
| `approach.ts` | How I work, with evidence from repositories |
| `earth.json` | The real shot plan and narration levels of one AI Shorts Studio film |

To update the resume, replace `public/Vaibhav-Katkar-Resume.pdf`.

## The 3D scene

The deck is a ray-traced picture. The canvas over it draws only him, through the same lens, so there is one camera for the whole site. Dark shades behind text lie between the picture and the canvas and never cover him.

| Where | What |
|---|---|
| `src/stage/motion.ts` | The landing as poses on curves, the springs under everything, and the named poses a section can ask for. Start here to change an action |
| `src/stage/walk.ts` | His walk, planned footprint by footprint, shown at any moment, forwards or backwards |
| `src/stage/scan.ts` | The particle portrait: out of the palm, into the photo, then into the letters of the About text |
| `src/stage/stage.ts` | Loading, the frame, and `direct()`, which ties the walk, hand, particles and words to the scroll position |
| `src/stage/forge.ts` | What every built object shares: parts, how they come together, the laser, and the bench that shows one at a time |
| `src/stage/mechanisms.ts` | The six skill machines, in the order of `skills.ts`. A part with `tech: 2` lights up for the second row of the list |
| `src/stage/projects.ts` | The five project objects and the platform in the deck, in the order of `projects.ts` |
| `src/stage/guardian.ts` | The rig. Feet and planted hands are solved to real contact points |
| `src/stage/material.ts`, `effects.ts` | Paint, metal and shadow. Jets and dust |
| `src/stage/view.ts` | The camera and how the picture is cropped. The same numbers are in `art/deck.py` |
| `src/lib/sound.ts` | Plays the sounds. Off until asked for |

Selected work has two forms. With WebGL 2 and motion allowed, `index.html` sets the class `chamber` and the projects are made on the deck. Otherwise the same markup is a plain page of pictures. If you change the number of skill groups or projects, change the matching list in `mechanisms.ts` or `projects.ts` too.

In About, the numbers in `direct()` are screens scrolled since the section reached the top. `WORDS` in `src/sections/About.tsx` must match the last one.

Open `http://localhost:5230/art/lab.html` while developing. In the console, `stage.still(4.7)` freezes the landing, `stage.still(-1, 'ai')` shows a pose and `stage.land()` plays it.

He is modelled in code with Blender's Python module. The deck uses three free materials from Poly Haven (CC0): table_mountain_2_puresky, hangar_concrete_floor and concrete_floor_worn_001. Each script in `art/` states its arguments in its first lines:

- `export_guardian.py`, then `pack.py`: the machine and its textures
- `deck.py`, `grade.py`, then `pack.py`: the deck pictures and the reflections
- `hologram.py`: the portrait data, from `art/originals/portrait.webp`. To use another photo, cut it out of its background first
- `sound.py`: every sound, synthesised
- `posters.mjs`: stills for browsers without 3D, and the link preview. `covers.mjs`: the project covers

## Behaviour worth knowing

- The landing plays once, on a first visit at the top of the home page. Skip it with the button, Escape or by scrolling. “Replay the landing” is in the hero.
- The canvas draws only while a section that uses it is on screen. It gives up at most a quarter of its resolution per side when frames run long.
- Upright screens, landscape phones and wide screens have their own layouts. Upright, the portrait forms in front of him, where the words will be. On small screens the About rows come one at a time.
- Reduced motion: no opening, no pinned scenes, still frames. No WebGL: stills. No JavaScript: all the text is still in the HTML.
