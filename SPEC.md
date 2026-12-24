# Strike Lab: specification

**Status: Approved by the user, 23 December 2026,** with one change: output is always stereo. Labels: **[U]** = asked for by the user.
Progress: M1 to M6 built. M6, drones, was asked for by the user on 24 December 2026. M2 was built early at the user's request, because drawing is critical to the instrument.
Listening checks 18 (drawn shapes accepted), 25 (scrapes and morphs accepted), 33 and 59 (tilt accepted), the laptop timing check 48, the real touch and trackpad check 24 and opening exported files in an audio editor (32) are still open.
Source: "Strike Lab" design brief, December 2026 ("the brief"). Rules: `CLAUDE.md`.

Labels: **[B]** from the brief. **[P]** proposed here, where the brief is silent or needs a choice.
**[D]** deviates from the brief or from `CLAUDE.md`. "Measured" means tested while drafting, in Node 22 or
Chromium 159 (headless) on a 4-core Xeon cloud machine. Anything else is reasoning or general knowledge.

## 1. Goals and non-goals
Goals [B]
- Invent objects: the drawn shape and the material are the main controls, and the sound follows from them.
- Gesture is the performance: where, how hard and how fast each change the result audibly.
- Production-ready output: record, vary from a seed, export clean WAV.
- Always stereo, with a sense of space even when the room is off [U].
- One HTML file. No build step, server or external samples.

Non-goals
- The brief's stretch ideas: colliding objects, webcam outline, MIDI, water immersion [B].
- Physically exact 3D objects. A drawn outline is a flat, even-thickness sheet; there is no thickness control [P].
- Bit-identical output across different browsers [P].

## 2. Users and jobs [B]
Game and film sound designers, electronic musicians, the curious. Jobs: 12 glass clinks for an inventory UI;
a huge steel hit that morphs into stone; creaking wood scrapes; bowed-metal drones and singing bowls.

## 3. Behaviour

### 3.1 Draw
- The brief uses drag both to sketch and to scrape on one canvas, so the canvas has a **Draw / Play switch** [P].
  Draw has three sub-tools: **Outline** (replaces the shape), **Hole** and **Scale**. Releasing the pointer commits.
  Committing an outline returns to Play; holes and scaling stay in Draw so several edits can follow [P].
- After a cut, the object keeps its original frame, so its size and pitch reference do not shift; dropped pieces stay dropped [P].
- Solved results are remembered, so undo and switching detail or model back are instant. If a solve fails, the previous object returns [P].
- A hole that crosses the edge simply cuts that part away. A hole that would remove the whole shape is refused [P].
- Draw: a freehand closed outline, or a starter (bar, plate, bell section, disc, tube, irregular shard) [B].
  Cut holes and scale the shape [B]. Undo steps back through outline, hole and scale edits [P].
- Releasing the pointer closes the outline with a straight line. Self-crossing outlines are filled as one
  solid area. If the result has separate pieces, the largest is kept and a message says so [P].
- An outline or neck too narrow for the standard grid (below roughly 2 to 4% of the longest side, depending on where it falls) is refused, with a message
  saying what to change. Sharp tips thinner than 2 cells are trimmed for the solver only [P].
- An outline can also be placed corner by corner, by mouse, touch or keyboard; the first corner closes it. Holes too [P, added].
- Scaling changes pitch only: larger is lower, and no new solve is needed. Pitch is proportional to
  1 / size, as if thickness scaled too. Drawn size counts: an outline drawn twice as large on the canvas sounds an
  octave lower. 100% is the default plate's longest side. Range 25% to 400%, which is two octaves each way [P].
- Pointing at a mode bar shows that mode's pattern on the object for as long as you stay on it [P, added].
- On commit, the first 6 mode shapes play briefly as two-colour nodal patterns [B; count P]. With reduced
  motion they appear as still thumbnails [P].
- Sounds already ringing keep their old shape when a new one is committed [P].

### 3.2 Material
- Glass, steel, aluminium, brass, oak, bamboo, ceramic, ice, stone, rubber [B]. "Wood" in M1 means oak [P].
- Each sets pitch scale, damping, how damping grows with frequency, and slight detuning [B]. Detuning is a
  fixed pattern per material, so the same object always sounds the same [P].
- A slider blends two materials. A morph envelope (delay and time) moves from A to B as the sound decays [B].
- With the envelope off, the slider sets a fixed blend. With it on, the slider sets the starting blend and the
  envelope moves from there to B. Its clock starts at the strike, or at release for scrapes, bows and rolls [P].
- Blends interpolate log frequency, log alpha and log beta; detune interpolates linearly [P].
- Blend and morph settings apply to the next gesture; a sound already ringing keeps the morph it started with [P].
- Morphing changes the pitch and the decay of sound still ringing. It cannot restore energy: steel to stone
  shortens the tail from that point on. The delay control exists for this reason [P].

**Starting numbers** [P]. These are estimates chosen for character, not measurements or published values; they have not been
heard. They are to be checked against published loss factors, then tuned by ear against reference recordings [B]
(question 5). Loss is sigma = alpha + beta x f squared, in 1/s with f in Hz; T60 = 6.91 / sigma. The default plate at 100% in steel has its
lowest mode at 220 Hz, and other materials multiply that by the pitch factor.

| Material | Pitch | alpha | beta | Detune, max cents | T60 at 200 Hz / 5 kHz |
|---|---|---|---|---|---|
| Glass | 1.05 | 3.5 | 4.0e-07 | 3 | 2 s / 0.51 s |
| Steel | 1.00 | 0.8 | 3.0e-08 | 2 | 8.6 s / 4.5 s |
| Aluminium | 0.98 | 1.2 | 6.0e-08 | 2 | 5.7 s / 2.6 s |
| Brass | 0.70 | 1 | 1.0e-07 | 4 | 6.9 s / 2 s |
| Oak | 0.75 | 22 | 4.0e-06 | 12 | 0.31 s / 57 ms |
| Bamboo | 0.85 | 16 | 2.5e-06 | 9 | 0.43 s / 88 ms |
| Ceramic | 1.15 | 5 | 5.0e-07 | 4 | 1.4 s / 0.39 s |
| Ice | 0.65 | 10 | 1.5e-06 | 10 | 0.69 s / 0.15 s |
| Stone | 0.80 | 28 | 1.5e-06 | 14 | 0.25 s / 0.11 s |
| Rubber | 0.30 | 45 | 4.0e-05 | 8 | 0.15 s / 7 ms |

### 3.3 Play

| Gesture | Mouse | Touch | Result |
|---|---|---|---|
| Strike [B] | Click | Tap | Sounds on release; hold time sets force |
| Scrape [B] | Drag | One-finger drag | Speed: rate and brightness. Pressure: grit |
| Bow [B] | Shift + drag | Bow tool, then drag | Stick-slip; speed and pressure |
| Damp [B] | Right-click hold | Damp tool, then hold | Mutes modes that are strong at that point |
| Roll / buzz [B] | Quick right-click [P] | Two-finger tap | Repeated light strikes |

- **Strike or drag?** Moving more than 6 px (mouse) or 10 px (touch) before release makes it a drag and cancels
  the strike, however long the hold was [P].
- **Force:** a quick tap is a soft hit. Anything up to 100 ms counts as a plain click; from there to 600 ms force rises by 24 dB, shown by a growing ring. Harder hits
  also shorten the pulse by up to 30%, so they are brighter as well as louder [P].
- **Trackpads:** operating systems normally report a two-finger tap as a right-click, which would collide with
  Damp. A right press under 200 ms is therefore Roll, and a longer one is Damp. Damping ramps in
  after 70 ms, so a tap does not choke ringing sound. A sustained roll by mouse or trackpad uses the Roll tool [P].
- **Two-finger tap on touch:** both fingers down within 80 ms and neither moving more than 10 px [P]. The roll starts
  after 120 ms, or up to 360 ms if a finger is already creeping, so that two slow drags stay two scrapes [P].
- **Damping finger:** mode strength is averaged over the finger's radius; a larger finger damps harder and reaches more modes.
  Several damping fingers add up. Either button may go down first, so a damped object can be struck or scraped.
  Sounds left from a previous object are damped evenly, because the finger has no position on them [P].
- **Scrape speed** is the hand's speed on the canvas, in plate lengths per second; 3 is full speed. Holding still fades
  the scrape out; leaving the object lifts the contact until the drag returns [P].
- **Bow speed** uses the same measure, with 1.5 as full speed, on a curve that lets a slow hand sing. Leaving the object, or
  letting go, lifts the bow in 10 ms so the object rings on; stopping while still pressed chokes it [P].
- A scrape already under way, once released, keeps ringing and starts its morph clock [P].
- **The gesture is fixed at pointer down.** Releasing Shift mid-drag does not turn a bow into a scrape [P].
- **Tool selector:** Auto, Strike, Scrape, Bow, Damp, Roll, Drone. Touch has no Shift or right button. Auto follows
  the table [P].
- **Pressure:** pen pressure when the device reports it. Mice report a constant 0.5, and many touch screens
  report nothing useful, so a slider sets the base pressure and holding **F** ramps it to maximum
  [B: "modifier key"; choice P]. Alt is avoided because operating systems use it with Shift and with dragging.
- **Damp while playing:** browsers send no second `pointerdown` when a second mouse button is pressed (measured
  in Chromium). Button changes must be read from `pointermove`.
- **Roll:** a tap gives a burst of set length and rate (default 0.8 s, 18 per second). Holding two fingers sustains [P].
  Letting go early still plays the whole burst. Pressure sets the force. Each hit varies slightly in place, force and length [P].
- **Bow hold:** a drag stops at the canvas edge, so long drones need constant circling. A "Hold bow" toggle keeps the
  last speed and pressure going until pressed again [P, added feature].
  The slider and F still change its pressure. A new bow replaces it; Escape, stopping a recording, drawing or leaving the window ends it. A damping finger makes any bow give way [P].
- **Drone [U, 24 December 2026]:** the Drone tool places up to 6 feedback points on the object. They all sound at once and stay until stopped, and they hear each other through the object.
  Click to place, drag to move, click a point to remove it; at the cursor, Enter places or removes and Shift + arrows move. Each point shows the pitch it drives and glows with its level. It keeps that pitch until it is moved or the object changes; lines show the interaction [P].
  - *Feedback* sets how hard the points push: louder, rougher and quicker to build. *Interaction* sets how much they affect each other: at 0% they hold steady side by side, higher up they swell, fade and take turns [P].
  - Every other tool plays over a running drone. Escape, stopping a recording and playing a take or variation stop the sound but keep the points; drawing pauses it. A new shape keeps the points that still fit; a new shape or material restarts the sound [P].
  - Recording while a drone runs starts the take with the drone, from its beginning. Presets keep the points and open silent. Variations move each point a little [P].
- **Keyboard:** arrows move a strike cursor, Enter strikes (hold for force), Escape silences everything. The tool selector
  makes Enter scrape, bow, damp or roll at the cursor instead, at a set speed [P].
- Clicks outside the shape or inside a hole make no sound; the pointer shows this [P].

### 3.4 Record, vary, export
- Flow: arm, perform, trim, then Variations or Export [B]. Record (or R) arms; the take begins with the first hit or scrape,
  so there is no dead air at its start. Record again, or R, stops it. A take is at most 60 s of playing plus its tail [P].
- Trim handles move by mouse, touch or arrow keys. Home and End put them back [P].
- A take and any single variation can be played before exporting [P].
- A take is a **timed log of gestures and control changes** plus a snapshot of the object. The audio engine
  stamps the log with exact sample positions. The take is then rendered from the log [P].
- Recording starts clean: sound already ringing when recording starts is not in the take, and the UI says so [P].
- The tail runs by default until 60 dB below peak, at most 30 s. With a trimmed start, the peak is that of what remains. The trim handles override that start and end, with a 5 ms fade [P].
- The object cannot be redrawn while recording; starters, Draw, Undo, model, shape detail and presets are switched off, but size still works. Material, morph and other sound controls are logged. Takes are not kept after a reload; presets are [P].
- Each gesture logs its noise seed and its exact sample position. One shared routine turns gesture points into
  per-mode gains for live playing, export and variations [P].
- A **variation re-performs the whole take** with jittered position, force and detune [B], scaled by an amount control:
  - Strikes and rolls: each hit gets its own position and force. Detune is one global shift per variation, plus a much smaller independent shift per mode.
  - Scrapes and bows: the whole path shifts by one offset and pressure scales once. Timing and hand speed are unchanged; a bow's own small wander is redrawn.
    Scrape noise is redrawn from the seed.
  - A point pushed off the object or into a hole moves to the nearest solid point.
  - Damping and control changes replay unchanged.
  - One Amount slider: 25% gives the defaults below, 100% the maximum, 0 repeats the take exactly, scrape noise included. Force may go past the softest and
    hardest hits you can play by hand, so that soft clicks vary evenly.
  - Default jitter (maximum): position 4% (20%) of the longest side, force 2 dB (9 dB), global detune 15 cents (100), per-mode detune 2 cents (15), each plus or minus.
- Rendering a pack shows progress and can be cancelled. Packs hold 1 to 50 files; a trimmed end applies to every one [P].
- N defaults to 12. The original take exports separately and is not one of the N [P].
- Same take, seed, settings and browser version: identical files. Across browsers, strikes should match closely,
  but bow takes may drift because friction amplifies tiny differences [P].
- WAV: 48 kHz, 24-bit, always stereo [U]. ZIP: uncompressed, `name_01.wav` onward [P].
- Levels are not normalised, so loudness differences between variations survive [P].
- Presets (shape, holes, materials, settings, muted modes) are kept in `localStorage` [B]. Undo after opening one brings back the object, not the settings.
  Replacing a preset asks first, and unreadable stored data is set aside, never overwritten [P]. If it is blocked, the app still
  runs and says presets will not be saved [P].

## 4. Decisions

| # | Decision | Reason | Source |
|---|---|---|---|
| 1 | Free edges in every solved model | The brief's own bar is free, and clamped edges are silent when struck. Measured: average mode gain at the edge vs the centre is about 1.7x for a free disc and 0.3x for a clamped one | P |
| 2 | Discard zero-frequency modes: 1 for membrane, 3 for plate, checked per shape | They are the object drifting or tipping, not sound. Counts measured on square, disc and blob | P |
| 3 | Plate model in M2, on by default; membrane kept as a "Membrane" option | See 5.1 and question 1 | **D** (brief: M5) |
| 4 | True free plate, not frequency proportional to the membrane eigenvalue | That shortcut is exact only for straight-sided, simply supported plates | **D**, clarifies |
| 5 | Load the AudioWorklet from a `data:` URL (needs a change to `CLAUDE.md`, question 6); the Worker stays on a Blob URL | Measured on `file://` in Chromium: Blob worklets fail to load, `data:` ones work, Blob Workers work | **D** (`CLAUDE.md`) |
| 6 | Bank is a rotating-pair resonator, equivalent to the brief's two-pole | Amplitude is kept when pitch moves. Measured on a 1000 to 700 Hz glide: a direct-form two-pole gained 17%; the rotation form keeps it by construction | P |
| 7 | One bank per voice, 8 voices; a gesture is one voice, a roll is one voice | Each strike needs its own morph clock. A roll on 8 voices would cut off its own tail | B, detail P |
| 8 | Voice stealing takes the quietest voice, with a 5 ms fade, never one being scraped, bowed or held | Avoids clicks | P |
| 9 | Damp acts on all voices; the bow feels only its own voice | One finger touches the one object. Bow feedback from other voices would make takes harder to reproduce | P |
| 10 | Bow friction is solved within each sample | See 5.3 | P |
| 11 | Offline events go in at node creation, not by message | Messages race the render. Measured twice: 0 of 20 and 5 of 80 arrived; creation-time data arrived 80 of 80 | P |
| 12 | Own limiter, in a second worklet node after the room, ceiling -1 dBFS | The built-in compressor is not a true limiter and can differ by browser | P |
| 13 | Solver starts from a fixed seed and uses a block method | Symmetric shapes have paired modes that must be found, in the same form, every time | P |
| 14 | Material pitch and damping are tuned for character | Steel, aluminium and glass carry sound at nearly the same speed, and real rubber would fall below hearing | B (section 7), detail P |
| 15 | Mode bars: click mutes, Shift+click solos; M and S do the same from the keyboard; on touch a tap mutes and a long touch solos. A sound left from a previous object keeps the mutes it had. A solo is ignored while its mode is outside the current mode count or size. This state is part of the object and of exports | Brief says "mutes or solos" without saying how | B, detail P |
| 16 | A variation re-performs the whole take | Covers scrapes and bows as well as hits; for clinks, record one hit | P |
| 17 | Material strip in the right column | The brief says both beneath the canvas (section 3) and right column (section 5); this leaves the canvas more height | B, resolves conflict |
| 18 | Poisson's ratio 0.3 for all materials | Free-plate ratios depend on it; one value means material changes never need a new solve | P |
| 19 | 48 kHz, 24-bit stereo WAV, not normalised | Common for game and film work; keeps loudness differences between variations | P; stereo U |
| 20 | Dry stereo comes from the object: two virtual contact mics give each mode its own balance and phase (5.4) | Space without reverb. Avoids delays and per-ear detuning, which colour or beat when summed to mono | U, method P |
| 21 | Size slider moved from M2 to M1 | Glass needs to be small to clink; without size the M1 listening check would be unfair | P |
| 22 | M1 plate is calculated in the page (Rayleigh-Ritz with Legendre polynomials), not a stored table | Accurate for rectangles, any proportions, no table to maintain | P |
| 23 | Escape empties the room as well as the bank | "Silences everything" must include a hall tail | P |
| 24 | Modes are culled 90 dB below their own hit, not at a fixed level | A fixed level ended soft hits about 50 dB below their peak, which is heard once an exported file is turned up | P |
| 25 | Everything played passes through one gesture log format, live or not | The take is then the performance itself: measured identical to the live engine | P |
| 26 | Variations and presets are a second page of the right column; the record lane sits in the bottom strip | Sound controls already fill the column at 1440 x 900 | P |
| 27 | The bow grips modes near one pitch most firmly: the lowest modes at normal speed, sliding up to about mode 15 when fast and light | Equal grip on all modes squeaked (5.3). This is a shaped model, not pure physics; L38 judges it | P |
| 28 | On top of the ringing object the bow adds a tick each time the hair grabs, rosin hiss while it slides, and a slow seeded wander of speed and pressure | The user heard the first version, with Hold bow, as too pure or electronic (24 December 2026): its overtones were 17 dB or more below the note and its level never moved | U, method P |
| 29 | The object is shaded with WebGL 2, on a canvas behind the marks | Real walls, bevels and moving highlights are not possible with 2D drawing. It is built into browsers, so nothing is added. On slow machines it draws fewer pixels while moving | P |
| 30 | All feedback points drive one shared set of modes. Each listens round one mode, the strongest free one where it sits; singing and loud company tire it, so it rests and lets others through. The last one singing never rests | Points hear each other because the object is shared, not by a mixing trick. With plain feedback one mode wins and the drone freezes. A shaped model, not pure physics | U, method P |

## 5. Audio engine

### 5.1 Mode extraction (Worker)
- Grid 48 x 48 standard, 96 x 96 fine [B]. The shape's longest side fills the grid; size is applied afterwards [P].
- Lowest 48 to 96 audible modes [B], by shifted inverse Krylov iteration on a sparse banded factorisation.
- Membrane frequency follows the square root of its eigenvalue. The plate solver's eigenvalue is frequency squared.
- Modes above 45% of the sample rate are skipped, so a small or thin object may have far fewer than 96. A free
  bar at 440 Hz has only 9 bending modes below 20 kHz (calculated).
- Fine mode plays the 48 result first and swaps in the 96 result for new strikes, with a progress shimmer [B].

**Why plate early.** Measured with a prototype free-plate solver:
- The square plate matches published values within 1.5% at 48 x 48, and a thin bar gives the brief's ratios
  (1 : 2.757 : 5.404 : 8.933 on a 5 x 96 strip). A free membrane strip would give 1 : 2 : 3, like a pipe, so the
  brief's bar preset and its membrane model disagree.
- 96 plate modes span about 55 to 70 times the lowest frequency; membrane modes span about 10. Membrane objects
  therefore lack the high partials of metal and glass.
- It costs about the same:

| 99 modes, total time | Membrane | Plate |
|---|---|---|
| 48 x 48: full square / blob | 683 / 377 ms | 695 / 398 ms |
| 96 x 96: full square / blob | 2.6 / 1.2 s | 3.6 / 1.5 s |

### 5.2 Presets
- Bar and tube use free-bar formulas; disc uses the exact Bessel solution of a free circular plate, calculated in the page; bell uses a table of bell
  partials with authored strike-position gains. These skip the solver [B].
- A free rectangular plate has no exact formula. It is calculated in the page for
  uncut rectangles (decision 22); the M2 solver handles everything else [P].
- Tube differs from bar: hollow, so 1.6 times higher for its length, with a quieter, faster-decaying strike and added air-column resonance [P].
- Bell nodal pictures are rings and radial lines drawn from the table, not solved [P].
- Choosing Membrane on an analytic preset switches it to the solver [P].
- Scaling keeps a preset analytic. Cutting a hole or editing the outline switches it to the solver, matched so
  that the uncut outline's lowest mode keeps its pitch [P].
- A cut bell or tube becomes a **flat plate of that outline** and changes character. The UI says so [P].

### 5.3 Exciters
- While old sound rings after the object changes, mode bars show only the current object's modes [P].
- Strike: raised-cosine pulse, 0.2 to 8 ms, set by mallet hardness [B].
- Scrape: band-limited noise, density and tilt from speed, plus seeded micro-impacts for grit [B].
- Bow: friction curve against the summed velocity at the contact point, at sample rate [B], solved within the sample [P].
  - Measured on one steel-like disc, 12 speed and force settings, 4 s each: with a one-sample delay, contact
    velocity reached about 25 times bow speed at high force; solved within the sample, it stayed under 1.6 times.
  - In that prototype the loudest partial was often a high mode. Decisions 27 and 28 are the answer.
  - What decides the regime is bow speed over sticking speed, and sticking speed rises with pressure: below about 1 it
    chokes, from 1 to 9 it sings, above that it squeals.
  - Measured on a steel disc with Hold bow: 273.0 Hz throughout, under 10 cents of drift from second 2 to 10, with the level wandering about 2 dB on purpose (decision 28).
  - Paired modes can cancel under the bow and grow unnoticed by it, so energy far above the bow's speed is bled off [P].
  - Grain and hiss follow the strongest unmuted mode under the bow, fade under a damping finger, and differ a little per side for stereo [P].
- Drone: at each sample every point reads the object's motion where it sits, through a band-pass round its mode, soft-clips it and pushes the same spot. The clip sets the level; a little seeded noise and drift keep it alive, and the clipped signal adds overtones placed left or right with the point [P].
  - Measured on a steel disc with two points (273 and 459 Hz): levels move 2 to 4 dB at 0% interaction, and 30 dB or more at 100%, without the whole drone dying out. Six points with 96 modes cost about 15 to 18% of real time.
- Roll: the strike pulse repeated inside one voice, with seeded variation per hit [P].
- Energy is clamped per mode, and a non-finite value resets that voice [B, detail P].

### 5.4 Bank and output
- Loss per mode = alpha + beta x f squared [B]. Modes 90 dB below the voice's strongest mode are culled [B; reference P, decision 24], but never while being excited [P].
- Frequency and decay are smoothed per block [B]. Measured: a 1000 to 700 Hz glide over 0.5 s, stepped per block,
  left artefacts at -113 dBFS.
- Cost measured offline: 768 resonators use 7.5% of real time, before exciters and output stages.
- Chain: bank, pickup, soft-clip contact mic, optional room (small, hall, none), limiter, meter [B].
- **Stereo pickup** [U, method P]. Every mode is heard, at equal total power, but placed in the stereo field:
  - Balance: from how strongly the mode moves at two virtual mics placed at unequal spots on the object. Low modes stay nearer the centre.
  - Lean: the contact point shifts the whole image towards the side that was struck.
  - Phase: each mode reaches left and right up to 35 degrees either side of centre, which gives even a single ringing mode some width.
  - Centring: the average lean of an object's lowest modes is removed, so any drawn outline sits in the middle.
  - Limits: balance and phase are capped so that no mode loses more than 3 dB in mono.
  - A Stereo width control runs from 20% to 100%. It never reaches mono.
  - Contact mic and limiter process both channels; the limiter is linked so the image does not shift.
- Room responses are generated from a fixed seed. Live and export use the same worklet code. The live context
  asks for 48 kHz, matching export [P].
- Audio starts on the first user gesture, and that first strike must be heard [P].

## 6. UI
- **The object is drawn in 3D [U, 24 December 2026]:** a slab with side walls, bevelled edges, holes with depth, one lamp, highlights that suit
  the material and a soft shadow. Tubes and bells are shaded round until they are cut. At rest its face is exactly flat to the canvas, so drawing and scaling are unaffected.
- **It tilts as it is played [U]:** a hit tips the struck side away by about 3 degrees (quick click) to 6.5 (hardest) near an edge, less towards the centre, and a soft spring settles it
  in about 1.5 s. A scrape, bow, roll or damping finger leans it towards the contact. Pointers follow the tilted face, so you play the point you see,
  and the object pivots about a held contact, so it stays under a still hand [P].
- The tilt adds nothing to the sound: it only decides which point of the face is under the pointer. Takes store that point, so they replay exactly. Reduced motion keeps the lighting and stops the movement. Without WebGL the object is drawn flat [P].
- Left 60%: canvas with mode shapes and strike ripples. Bottom: waveform, mode spectrum, record lane [B].
- Right column: material strip and morph, mallet hardness, damping finger size, mode count, room [B], plus tool
  selector, pressure and roll settings [P].
- Roll rate and length sit in the right column. Hold bow sits beside the tool selector, over the canvas [P].
- Start or stop, Feedback, Interaction and Clear points sit under the tool selector, only while the Drone tool is chosen or points exist [P].
- The brief puts the material strip **both** beneath the canvas (section 3) and in the right column (section 5).
  This spec uses the right column (decision 17).
- Every mode is a bar that glows while ringing [B]. With 96 bars each is only a few pixels wide, so hovering or
  arrowing to a bar shows its number, frequency and decay, and arrow keys select it [P].
- Below 900 px wide, the layout stacks with the canvas first [P].
- Visual, contrast and accessibility rules are in `CLAUDE.md`.

## 7. Acceptance criteria
**A** = automated (Playwright/Chromium or Node). **L** = the user listens. **M** = manual check. Measured passes never
replace an L. Automated timing guards against regressions; criterion 48 checks it on the user's laptop.

| Milestone | Deliverables |
|---|---|
| M1 Ring | Bar and plate starters; size; stereo pickup and width; glass, steel, oak; strike, force and hardness; keyboard strike; voices; contact mic and limiter; waveform, spectrum, meter; ripples |
| M2 Draw | Outline, holes, scale, undo; all starters; solver worker, plate and membrane; mode display; mode count; fine mode |
| M3 Touch | Scrape, damp and finger size; tool selector, pressure; all materials; blend and morph; rooms; mode mute and solo |
| M4 Ship | Record, trim, variations, WAV and ZIP, presets |
| M5 Bow | Bow, Hold bow, roll / buzz |

### M1 Ring
1. (A) Opened from `file://` with the network off, the page makes sound and logs no errors.
2. (A) Bar partials are within 0.5% of 1 : 2.756 : 5.404 : 8.933.
3. (A) Glass, steel and oak differ: decay times are ordered steel > glass > oak, and each mode's decay is within 5% of the damping formula.
4. (A) Striking the bar at its centre leaves mode 2 at least 40 dB below its level for an end strike.
5. (A) A shorter mallet pulse raises the spectral centroid, monotonically over 5 hardness steps.
6. (A) Before the clip stage, a 600 ms hold is 24 dB louder (within 3 dB) than a quick tap, and has a higher spectral centroid. The first click after page load sounds.
7. (A) No output sample exceeds -1 dBFS with 8 voices at full force.
8. (A) From `pointerup` to the first excited sample inside the engine takes at most 20 ms, excluding device output latency.
49. (A) With no room, every object and material gives a stereo signal: left/right correlation below 0.95 and above 0 at full width, and below 1 at minimum width.
50. (A) No mode loses more than 3 dB when the channels are averaged to mono, relative to its stereo power.
51. (A) Striking the left end leans left and the right end leans right by at least 1 dB each compared with the centre, at full width; a centre strike is balanced within 3 dB at every size.
52. (L) The dry sound has a sense of space on headphones and on speakers. Accepted by the user on 24 December 2026.
9. (L) A click produces a convincing glass, steel and wood hit, with strike position audible [B]. Accepted by the user on 24 December 2026.

### M2 Draw
42. (A) The 96 x 96 result swaps in for new strikes only; ringing sound continues without a jump.
48. (M) The interface shows commit-to-playable time. It is under 1 s at 48 x 48 on the user's laptop [B].
10. (A) Every test shape solves in under 1 s at 48 x 48 with 96 modes: square, disc, blob, holed plate, thin bar, L-shape [B].
11. (A) Free square plate frequencies are within 2% of published values (first 6, Poisson 0.3), disc within 3%.
    The reference numbers and their source are recorded in the test file.
12. (A) No zero-frequency mode reaches the bank. Paired modes of the square and disc are both present.
13. (A) Doubling scale halves every frequency within 0.1%, without a solve.
14. (A) Cutting a hole changes mode ratios. When a bar switches from formula to solver, the uncut outline's lowest mode moves by less than 1%.
15. (A) Self-crossing, tiny, split and too-thin outlines give the stated result or message, never a hang.
16. (A) Mode shapes display after commit, with nodal lines matching the known first patterns of a square and disc; a still version shows with reduced motion.
17. (A) The page stays responsive during a 96 x 96 solve: no main-thread task over 50 ms.
18. (L) Several drawn shapes sound like believable, distinct objects; Plate and Membrane are compared [B: "plays correctly"]. Drawn shapes accepted by the user on 24 December 2026; the Plate and Membrane comparison is still open.

### M3 Touch
43. (A) Small room and hall lengthen the tail, hall more. Every room setting, including None, is stereo.
44. (A) Muting or soloing a mode changes live sound, and the same mute state applies in export (checked at M4).
45. (A) A larger damping finger measurably damps more modes.
46. (A) Two taps 150 ms apart on touch are two strikes. The other half, two fingers within 80 ms are a roll, is checked at M5, where rolls are built.
53. (A) Escape silences a hall tail, and the hall works again on the next hit.
19. (A) Movement at the 6 px threshold gives strike or scrape as specified, never both.
20. (A) Scrape level and centroid rise with speed over 5 steps, over the same stretch of the object. During a sudden speed change, the largest
    sample-to-sample step is no more than 1.5 times the largest at the faster steady speed.
21. (A) A material morph leaves artefacts at least 80 dB below peak on a single-mode test, measured above the range of the glide.
22. (A) Damping at a point shortens modes in proportion to their strength there. It works with the left button also held.
23. (A) All 10 materials differ pairwise by at least 5% in pitch or 20% in decay at 200 Hz or 5 kHz, and their lowest mode is audible (above 40 Hz) on the default plate.
24. (M) Every gesture works on touch through the tool selector, and with a trackpad.
25. (L) Scrapes respond smoothly to speed; morphing has no zipper noise [B]. All 10 materials are recognisable. Scrapes and morphs accepted by the user on 24 December 2026; telling the 10 materials apart is still open.

### M4 Ship
26. (A) One click exports a ZIP of 12 valid WAV files with the specified names and format [B].
27. (A) Same take and seed twice gives identical bytes. A different seed gives different audio, and all 12 differ from each other.
28. (A) Starting from silence at 48 kHz with Room off, a take rendered from its log matches the live engine output within -90 dB.
29. (A) Position jitter never lands off the object or in a hole, over 1,000 seeded draws.
30. (A) Files have no non-finite samples and stay under -1 dBFS. Files using the default end finish at least 60 dB below their peak, unless they reach the 30 s limit.
31. (A) Presets survive a reload. With storage blocked, the app runs and shows the message.
32. (M) Exported files open in the user's audio editor.
33. (L) Twelve glass clinks sound like one object hit twelve times, not copies and not twelve objects.

### M5 Bow
34. (A) Bowing a steel disc for 10 s across the full speed and pressure range never blows up or produces a non-finite value.
35. (A) At the default setting, with Hold bow and with an uneven hand-like drag, the loudest partial is one of the 5 lowest modes. With Hold bow it stays within 10 cents, and its level, averaged over each second, within 3 dB from second 2 to second 10.
36. (A) Three regimes exist: *sings* (loudest partial is one of the 5 lowest modes), *squeals* (loudest is mode 10 or higher)
    and *chokes* (no partial sustains within 20 dB of the singing level).
37. (A) Roll hits the set rate within 5% and uses one voice. A quick right-click rolls; a long one damps.
38. (L) Bowing a steel disc gives a stable singing tone [B]. First version rejected by the user as too pure; the second (decision 28, medium roughness) accepted by the user on 24 December 2026.
54. (A) With Hold bow at the default setting, at least 4 of overtones 2 to 8 are within 20 dB of the note, and the level, in 0.1 s steps, wanders by 0.8 to 4 dB.

### M6 Drone
60. (A) Each point drives a mode suited to its place, and a single point holds a steady tone.
61. (A) At 0% interaction two points stay within 8 dB; at 100% at least one swings by more than 15 dB, and the sum never falls 20 dB below its loudest second.
62. (A) Muting a point's mode silences it. Stopping lets the object ring away, removing a point leaves the others, a damping finger quiets it, and moving a point does not click.
63. (A) Six points at full feedback stay finite and bounded on every material, under 35% of real time.
64. (A) Drones repeat exactly, record, export and vary like every other sound.
65. (A) A drone is stereo with no room effect.
66. (A) Placing, moving, removing, keyboard, touch, Escape, presets, and changes of shape and material work as in 3.3.
67. (L) Drones sound good, and the points audibly affect each other. Accepted by the user on 24 December 2026.

### 3D look
55. (A) The object shows a side wall and uneven light; at rest its face is undistorted.
56. (A) A hit tips the struck side away, 1.5 to 5 degrees for a quick click near a corner, more for a hard hit, never past 7, and it returns exactly to rest.
57. (A) While it is tilted, the contact stays within 2.5 px of the pointer, moving or still. Drawing is always on a flat object.
58. (A) Reduced motion stops the tilt. Without WebGL, or if it fails, the object is drawn flat and still plays.
59. (L) The depth, lighting and movement look right to the user. The amount of tilt was accepted by the user on 24 December 2026; depth and lighting have drawn no comment yet.

### Every milestone
39. (A) Every control works by keyboard, with a visible focus ring, label and at least 4.5:1 text contrast.
40. (A) No `Math.random` in the app, no network request, and one `index.html`.
41. (M) Before-and-after screenshots accompany each UI change.

## 8. Risks

| Risk | Response |
|---|---|
| Other browsers treat `file://` differently. Only Chromium could be tested here | Decision 5; try Blob if `data:` fails; user checks Safari and Firefox at M1 |
| The solve exceeds 1 s on a slower laptop (0.7 s here for a full square) | Fewer modes first, rest in background; faster small-matrix step (about 40% of the time now) |
| The bow sings by measurement but may still sound synthetic | Closed: the user accepted the sound (L38) |
| Material numbers sound wrong [B] | Kept in one table; tuned by ear at each L check |
| Thin plates put much energy in high modes and may sound harsh | Mallet hardness, damping and mode count; L9 and L18 |
| Audio dropouts on weak machines | Culling, mode count control, visible load warning |
| Moving or renaming the file can lose presets in some browsers (not tested) | Say so beside the preset list |

## 9. Questions answered
The user accepted every recommendation below on 23 December 2026. Question 2 therefore stands at desktop Chrome and Edge.
Question 5: no recordings supplied, so tuning is by the user's ear.

1. **Bring the plate model forward from M5 to M2 and make it the default?**
   Recommended: yes. It measured about as fast as the membrane, matches the brief's bar ratios and has the high
   partials metal and glass need. The membrane stays as an option. Otherwise M2 to M4 would probably sound drum-like.
2. **Which operating system, browser and input device (mouse, trackpad, touch, pen) will you use?**
   Recommended if unsure: desktop Chrome and Edge with mouse or trackpad required; Safari, Firefox and tablets best effort.
   Only Chromium can be tested here.
3. **Should the build stop for your listening after M1 and M2, or run to M5 first?**
   Recommended: stop after each. Everything later rests on whether those hits convince you, which tests cannot tell.
4. **When a sound morphs from steel to stone, should its pitch slide too, or only its decay and brightness?**
   Recommended: slide, as the brief implies. It can be heard as a bend; the alternative is to keep the pitch fixed.
5. **Do you have reference recordings to tune the materials against?** The brief asks for them.
   Recommended if not: tune by your ear alone at the listening stops.
6. **May `CLAUDE.md` change to load the AudioWorklet from a `data:` URL instead of a Blob URL?**
   Recommended: yes. Blob worklets failed on `file://` in Chromium in two independent checks; `data:` worked.
