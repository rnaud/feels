# feels

Thirty-seven quiet, first-person Three.js scenes rendered as living color paintings: a rainy afternoon at home, a café terrace in Paris, a slow train, a cabin in the snow, a seaside balcony, a bookshop reading corner, a rainy greenhouse, a jazz bar, an evening rooftop, a ferry crossing, a midnight kitchen, a late-night laundromat, an empty cinema, a Sunday picnic, a pottery studio, a porch after the rain, a rainy Kyoto tea room, a Marrakech courtyard, an Oaxaca lunch table, a Hanoi balcony, a Kenyan tea veranda, a geothermal pool in Iceland, a Mumbai chai stall, a Buenos Aires milonga, a Lisbon stationer’s shop, a Havana domino patio, a Berlin club at two in the morning (which also has a neon painting palette), a parked car in a storm, a fire lookout tower, an aquarium gallery, a photo darkroom, an observatory dome, a pre-dawn bakery, an Istanbul hammam, an early airport gate, an empty museum gallery, and a moored boat among lakeside reeds.

## Run

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. `npm run build` creates the production site in `dist`; `npm run preview` serves that build.

Each scene places you at a fixed, seated eye height inside the world. **Still / Movement** is available in both the collection and immersive view. Still is the default: scene time pauses and the paint finishes settling. Movement resumes from the same moment, with brush placement held steady after the initial painting passes to reduce shimmer. The choice carries across scenes and is included in shared links (`motion=still` or `motion=moving`). In Still, drag or use the keyboard to look around; hover does not move the camera. In Movement, hovering also gently turns your head. Left and right arrow keys switch to the previous or next feel, wrapping around the collection. These shortcuts pause inside dialogs and form controls. Focus the illustration and use up/down to tilt your gaze. The reset button or Home key restores the view. Choose a scene in the scrollable collection; each title carries a small drawn mark. Each world is built on its first visit, and only the selected scene animates. Each scene keeps its own animation time; returning to it or coming back from a background tab does not jump the motion forward. Ambient audio is optional and synthesized in the browser; use the sound switch and volume slider. Reduced-motion preferences start the scene in Still even for a Movement link; you can explicitly enable Movement with the toggle. Rendering/audio pause in background tabs.

All thirty-seven scenes in the main edition are modeled 3D worlds rendered as paintings. Each place has a nine-color palette, opaque pigment surfaces, warm highlights, cool shadows, and contour-following brush marks. The original six still offer **Original study** to view their early generated composition references. Those images are not used as textures or backgrounds. Audio is synthesized locally. Fonts load from Google Fonts, with local serif/sans-serif fallbacks.

## Painting renderer

The renderer ports the painting passes and **Oil painting** preset from [Maxime Heckel’s painting9 demo](https://r3f.maximeheckel.com/painting9) to WebGL2. It accumulates paint from paper over 48 frames, with RGB structure-tensor orientation, depth/detail-adaptive brush sizes, color-specific brush recipes, curved procedural bristles, Mixbox pigment mixing, motion-driven selective repainting, and lighting from the resulting paint-height field.

- `src/painting-shaders.js` contains the GLSL translations of the reference algorithms; `src/painting-pipeline.js` runs the eight render passes and manages ping-pong history. The reference's five-vector stroke records live in a float texture instead of a WebGPU storage buffer.
- `src/art-direction.js` authors a distinct palette, seated camera, focal point, and light direction for each of the 37 places. `src/painting-compositions.js` adds filled landscapes, painted ceramics, textiles, tiles, flowers, and complete architecture where the drawing relied on empty paper or thin lines.
- `src/painting-style.js` assigns material roles, colored light, and cast shadows. `src/paint-material.js` provides matte scene surfaces and textile/tile patterns before the painting passes.

Painting updates run at up to 30 Hz with DPR 1 and a 1,400-pixel maximum buffer dimension. Production brush placement stabilizes after 48 passes; changing the view starts a fresh coverage sequence without clearing the paint. Motion refreshes affected regions while preserving paint underneath; changing scenes or resizing starts a new canvas. Paper and pigment lookup textures are bundled locally in `public/painting/`. Scene clocks, optional audio, keyboard navigation, reduced motion, and immersive mode are retained.

For a controlled comparison, run Vite and open `/test/painting-reference.html`. This uses the reference's exact lemon model, camera, lights, background, paper, pigment lookup, frame, regional brushes, and oil preset at full desktop resolution. It is a development fixture and is not a production entry point. See [the pass mapping and attribution](docs/painting-reference.md) for implementation differences and asset sources.

## Publish

Live site: https://rnaud.github.io/feels/

Pushes to `main` automatically run `npm test`, build `dist` for `/feels/`, and publish it to the `gh-pages` branch via `.github/workflows/deploy.yml`. GitHub Pages serves that branch. You can also deploy manually with:

```sh
npm run deploy
```

Local development remains at `/`.

The painted edition keeps the collection’s seated compositions and gentle object motion: lifting pages, swaying leaves, passing trees, flickering fire, rocking boats, moving musicians, and drifting steam. These animate real geometry and transforms. Each place has its own synthesized ambience.

## Illustrated experiment

The separate **[illustrated edition](https://rnaud.github.io/feels/illustrated/)** is available locally at `/illustrated/`. It starts with the same rainy room and Paris café. It uses the generated artwork on a continuous Three.js relief surface, with manually assigned foreground/background depth, a small mouse/drag/keyboard parallax range, moving rain, steam, and foliage. It is a 2.5D interpretation with limited viewpoint movement; it does not reconstruct hidden surfaces or provide full 3D look-around. Both editions link to each other and preserve the selected scene through `?scene=home` or `?scene=paris`.

The illustrated edition converts the drawing to two inks with antialiased edges, without adding grain. Sound is optional, motion can be paused, and reduced-motion preferences are honored. Image loading has a retry message; switching scenes during loading retains the latest selection. Both editions are emitted by the production build and deployed together.

The six current references were generated in Midjourney V7, selected from the user’s six hearted images (verified October 28, 2026), and are saved in `public/references/midjourney/` with exact prompts, job IDs, and selected indices in `prompts.json`. These are generated Sempé-inspired studies, not original artwork by Sempé. Home and Paris also use the selected drawings in the illustrated experiment, with depth and motion adjusted to their compositions. The original built-in image-generation studies remain archived in `public/references/`.

## Checks

`npm test` checks palette coverage, painted materials, double-sided cloth, renderer state restoration, bounded render targets, finite and repeatable animation in all thirty-seven scenes, landscape motion and seamless train loops, the outside bookshop tree, the stationary book block, and fixed laundry pegs. `npm run build` validates both published editions. Browser review covers composition, rendering, sound controls, and keyboard navigation.

## Stay here

**Stay here** fills the browser with the selected world. Its controls fade after 3.5 seconds of inactivity; pointer movement, a tap, or keyboard input brings them back. Controls stay visible while focused. Left/right still change places; the on-screen arrows also work on touchscreens. Escape or **Back to places** restores the collection and keyboard focus. This works without browser fullscreen permissions, including on phones.

All thirty-seven places now have occasional events with quiet intervals: a waking cat, a passing cyclist, an oncoming train, rising embers, a sail catching wind, a hopping bookshop bird, drips from a hanging planter, a pianist glancing aside, a rooftop bird hopping, a passing fishing boat, a kitchen tap drip, a bamboo clack and a falling maple leaf, a pigeon at the fountain, a hummingbird among the bougainvillea, a flower seller crossing below, a picker walking the tea rows, a warm spring bubbling, a local train passing, a couple practicing a tango, the shop bell ringing for a passer-by, a domino laid on the table, a smoke machine breathing fog, passing headlights and windshield wipers, a gliding hawk, a manta ray, a darkroom drip and emerging print, a meteor across the dome slit, a stray cat peering beneath a bakery shutter, a high dome droplet, a departing plane, a passing museum guard, and a skimming kingfisher. Events use the same per-scene clock as the ordinary motion, so leaving a scene pauses them. Reduced motion freezes both. Sound cues follow that clock and never replay missed events after unmuting.

Audio still starts off on every visit. Optional sound now separates nearby details from environmental layers with stereo placement, responds to head turns, and adds a short soft reflection in indoor scenes. Levels pass through a compressor. Scene changes crossfade and release old audio nodes. Automated audio checks use silent node doubles, never hardware playback.

Seated eyes are lower and nearer the tables. The phone lens has a bounded vertical field of view, so objects retain their scale; look around to see the edges of the room. Portrait cabin and ferry views aim slightly toward nearby furniture. The immersive interface has touch-sized controls and safe-area spacing.


## The next five places

The midnight wash, Before the film, Under a Sunday tree, The first bowl, and After the rain brought the collection to sixteen. All five are modeled in 3D, available through the scene list, direct `?scene=laundromat|cinema|picnic|pottery|porch` links, and left/right navigation in either view. Their distinct synthesized sound layers remain off until explicitly enabled.

The middle washer eases to a stop, rests, and starts again without a rotation jump. A cinema visitor crosses between the seats and curtain. An apple rolls a little on the picnic blanket. A studio breeze moves the open window pane, while the bowl turns with its wheel. A bird lands on the porch fence; the swing hangs from fixed suspension points. Their motion and events share the same paused-per-scene clock and reduced-motion behavior as the rest of the collection.

## Five places farther afield

The garden room, The cool courtyard, The long lunch, Above the old quarter, and The first picking bring the collection to twenty-one. They are set in Kyoto, Marrakech, Oaxaca, Hanoi, and the Kenyan tea highlands, and are available through the scene list, direct `?scene=kyoto|marrakech|oaxaca|hanoi|kenya` links, and left/right navigation in either view.

All five are modeled in the same seated visual vocabulary. Kyoto opens a low tatami room onto a rain-wet garden; Marrakech shades a zellige courtyard and its fountain; Oaxaca sets a long lunch beneath papel picado; Hanoi looks down from a balcony rail over scooters and a flower seller; and the Kenyan veranda faces mist, tea rows, and a picker crossing below. Each has its own synthesized ambience—water, bamboo, cicadas, street traffic, highland birds—and quiet recurring events on the shared scene clock. The new scene code lives in `src/world-scenes.js`.


## Five more places

The warm water, The corner stall, The empty floor, The paper shop, and The evening game bring the collection to twenty-six. They are set in Reykjavík, Mumbai, Buenos Aires, Lisbon, and Havana, and are available through the scene list, direct `?scene=reykjavik|mumbai|buenosaires|lisbon|havana` links, and left/right navigation in either view.

Reykjavík contrasts black water, white steam and a low aurora; Mumbai shelters a steel kettle and a row of chai glasses under a wet awning; Buenos Aires keeps an empty milonga floor, its mirrors, bandoneon and record player; Lisbon fills a stationer’s counter with pigeonholes, stamps, a brass scale and a rainy window; and Havana sets dominoes, a rocking chair, a standing fan and a radio on a tiled patio. Each has its own synthesized ambience — steam and wind, monsoon rain and street traffic, a distant bandoneon, paper and rain, a radio and the evening outside — and one recurring event on the shared scene clock.

## Two in the morning, and a second style

Two in the morning is the twenty-seventh place: the edge of a concrete dance floor in Berlin, at `?scene=berlin`. A cable-drum table with two bottles, a cloakroom tag and earplugs sits within reach; beyond it are a few dancers, a DJ booth with turning decks, speaker stacks whose cones move with the kick, a lighting truss, lasers, low fog and a slow mirror ball. Every so often the smoke machine beside the booth breathes out. The optional sound is a muffled 128 bpm pulse heard from the side of the room.

This place can be drawn two ways, chosen with the **Paint / Neon** switch at the top left of the view (or `?scene=berlin&style=neon`):

- **Paint** uses the collection’s colored pigment surfaces and layered brushwork.
- **Neon** paints the same model on black, with magenta and cyan light, colored surfaces, and the shared brush pass. Brightness breathes with the beat. Beams, laser haze, and mirror-ball spots remain visible; there is no hard strobe.

The model lives in `src/berlin-scene.js` and is built once per style from the same seed; `src/night-style.js` recolors a world made with the shared geometry kit, so another place can offer the style by adding a `styles` entry in `src/reference-scenes.js`. Each style keeps its own animation list on the shared per-scene clock, and the choice is remembered per place while the page is open.

## Ten more quiet places

Waiting out the storm, The fire lookout, The deep glass, Waiting for the print, Between the stars, Four in the morning, The stone dome, First departure, The empty gallery, and Among the reeds bring the collection to thirty-seven. They live in `src/more-scenes.js` and are available via the place list, arrow navigation, or `?scene=car|lookout|aquarium|darkroom|observatory|bakery|hammam|airport|gallery|lake`.

Each uses the same seated first-person ink kit, bespoke Web Audio ambience (muffled roof rain, high-altitude wind, deep tank resonance, darkroom timer and washer, observatory clockwork, cooling bread crusts, domed stone reverb, pre-dawn concourse hum, museum room tone, and reeds by calm water), and one quiet recurring event on the shared scene clock.
