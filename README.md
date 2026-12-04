# Vaibhav Katkar, portfolio

A prerendered React site with one WebGL scene behind it: Prahari, an original machine that lands, stands guard, steps, opens the gate on his back and salutes, in a concrete gatehouse. Each project has its own case study at `/work/...`.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev        # http://localhost:5230
npm run build      # type check, bundle, then render every route to HTML in dist/
npm run preview    # serve dist/ at http://localhost:4330
npm test           # end-to-end checks on dist/ (needs Google Chrome). Add -- --links to call external links
npm run test:motion  # every move, every frame: walls, feet, camera, state machine, frame rate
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

| Where | What |
|---|---|
| `src/stage/moves.ts` | His repertoire as timed keys: landing, awakening, step, guard, arm, gate, core, offer, salute. Start here to change an action |
| `src/stage/performer.ts` | The state machine. One move at a time, safe interruption, queued requests, crossfades |
| `src/stage/guardian.ts` | The rig: hips and spine, legs and fists solved to real contact points, springs for everything that lags |
| `src/stage/effects.ts` | Dust, spray, the ring in the water, cracks, chips, lamp flicker, camera knock |
| `src/stage/shots.ts` | Page cameras and which action each skills group asks for |
| `src/stage/shaders.ts`, `post.ts` | Painted metal, baked concrete, wet floor with live shadow, sky and haze, then the lens |
| `src/stage/stage.ts` | Loading, scroll to camera, choreography, the quality ladder |
| `src/lib/sound.ts` | All sound, synthesised. Off until asked for |
| `art/clearance.js` | The building's solid parts, used to prove he never passes through them |

Open `http://localhost:5230/art/lab.html` while developing and call `stage.debug(SHOTS.hero)` to inspect a framing, or `stage.rehearse('landing', 5.1)` to freeze any move at any moment.

The models are made in code with Blender's Python module. Nothing was bought or downloaded. To rebuild them:

```bash
pip install bpy==5.2.5 pillow numpy                       # Python 3.13
python art/export_guardian.py out && python art/hall.py out   # model, unwrap, bake light (about 15 minutes on an RTX 3050)
python art/pack.py out public/models                       # web textures. Copy the two printed ranges into LIGHT_RANGE in stage.ts
npx @gltf-transform/cli optimize out/guardian_raw.glb public/models/guardian.glb --compress meshopt --simplify false --flatten false --join false --palette false --instance false
npx @gltf-transform/cli optimize out/hall_raw.glb public/models/hall.glb --compress meshopt --simplify false --flatten false --join false --palette false --instance false
node art/posters.mjs                                       # stills for devices without 3D, and the link preview
node art/covers.mjs                                        # the five project covers, from real captures
```

## Behaviour worth knowing

- The landing plays once, on a first visit at the top of the home page. Skip it with the button, Escape or by scrolling. Later visits get the shorter awakening, with the page already readable. “Replay the landing” is in the hero.
- The canvas draws only while a section that uses it is on screen. It lowers resolution by itself when frames run long.
- Reduced motion: no opening, no pinned scenes, still frames. No WebGL: stills. No JavaScript: all the text is still in the HTML.
