# interPhace · Update 80

## Mixer mastering page — complete live chain

Update 72 uses Update 69 as its baseline; the experimental drum voice updates 70 and 71 are not included. Tap active iP B2 to cycle P1 Mixer and P2 Mastering. The second page uses the permanent diamond faceplate and seven existing slider slots in interPhace white: Tone (-6 to +6 dB), Warmth, Compression, Widening, Soft Clip (all 0–100%), Output Gain (-12 to +6 dB), and Limiter (0–100%). All defaults are zero. The values are saved and restored with the project and iP snapshots; hold B2 to reset only the active page. Update 73 routes all live auditions, mixer playback and arrangements into one session-local stereo master bus after channel levels, ducking and arrangement gates. Tone uses complementary low and high shelves at 250 Hz and 3 kHz, -Tone/2 and +Tone/2 dB respectively. At zero both filters have unity gain; moving Tone smooths the two gains with a 15 ms time constant. The master stays connected through the existing per-engine 120 ms stop fades, then disconnects; the next playback session creates a separate bus. No dry-path lookahead latency, note renders or sample cache changes. Update 74 adds Warmth immediately after Tone: a low/mid-focused parallel nonlinear residue with a mild asymmetric soft-saturation curve, 2x oversampling on only that branch, DC rejection and high-frequency smoothing. The straight-through mix is undelayed, and Warmth at 0% adds nothing. At 100%, the residue is blended at 70% of its nominal level, so louder inputs gain more harmonic character and some mild peak rounding without blanket gain boost. Slider moves ramp over 25 ms. Update 75 replaces the overly gentle Warmth curve with a lower-knee, bounded even-harmonic component plus a restrained symmetric soft saturation term. Ordinary signal levels now produce much more second-harmonic content without a blanket gain boost. At high levels the even component is reduced to prevent excessive distortion. The graph, 2x residual oversampling, dry path, wet ramp, slider range and every other effect are unchanged. Update 76 adds one stereo-linked causal compression worklet following Warmth. Compression amount controls threshold (-10 to -34 dB), ratio (1:1 to 4.5:1), attack (28 to 8 ms) and release (180 to 95 ms), with a 6 dB soft knee. A bass-de-emphasized detector preserves low-end punch, and one gain applied to both channels preserves stereo balance. Up to 3 dB of slow partial gain recovery is bounded by the actual gain reduction: the compressor never boosts above the dry level. A fixed 20% dry share at high settings keeps compression musical rather than crushing the mix. At 0% the worklet copies PCM unchanged; edits settle over 25 ms. There is no lookahead, clipping, limiting, or extra cache processing. Update 77 adds Widening after Compression, using the existing stereo Expand worklet (180 Hz high-pass on Side). It adds only the difference between channels, with opposite signs on left and right. The mono sum and centered sources are unchanged; low-frequency Side is approximately unchanged, while high-frequency Side can be doubled (+6 dB) at 100%. There is no artificial delay-based stereo or new worklet module. The added Side gain ramps over 25 ms and is zero at 0%. Update 78 adds stereo-linked Soft Clip after Widening, using a second processor registered in the existing master dynamics module. The control progressively lowers the soft knee (-0.5 to -18 dBFS) and asymptotic ceiling (-0.1 to -7 dBFS); peaks below the knee are unchanged, above it a smooth soft-saturation curve rounds extremes without raising gain. A 25 ms amount transition preserves live edit continuity. At 0% it copies PCM exactly. The processor operates at the session sample rate without added latency or oversampling, and is not a true-peak limiter. Update 79 adds Output Gain after Soft Clip, before the limiter position. Its -12 to +6 dB range maps directly to linear gain, with exact unity at 0 dB and 25 ms ramps during edits. It does not change the input levels of the other mastering processors or the individual mixer faders. Update 80 activates the final Limiter stage. At 0% it is exact bypass; at positive amounts it enforces a stereo-linked sample-peak ceiling from approximately -1 to -6 dBFS without makeup gain, with instantaneous attack and 160–90 ms recovery. Ceiling changes smooth over 25 ms; engaging begins protecting at the current ceiling and disengaging fades to bypass. This is a causal sample-peak limiter, not an oversampled true-peak or lookahead limiter. All seven controls are live. Standalone WAV and note-cache rendering bypass the master. Setting the limiter to zero removes final peak protection.

## bassPhace UI

Bass slider readouts use percentages for pattern probabilities, voice levels, sustain and filter envelope. Shape displays TRI/SAW at its endpoints. Resonance and Drive display a normalized 0–100% while preserving their original 0–60 stored domain. Attack shows the nominal 3 ms safety floor for stored values below 3. No audio processing, control ranges or saved values change.

Slate bP retains its full B1 note/duration grid without a page title. B2 is the pattern designer: Density, Pitch Variety, Syncopation and Duration. Tap B2 again to switch between the first and second halves of the visible B1 pattern (four bars per page on a wide display, two on a compact display). Tap the title to alternate the lower half-grid and the shared phrase canvas. Both B2 windows read and edit the B1 notes directly; B5 generates only the current B2 window, or the full visible pattern on B1. Hold B5 for whole-engine generation. B4 cycles Voice, Envelope and Tone using unchanged synthesis parameter keys. B3 uses the full-size, untitled performance grid and follows the B1 note timeline. Per-note performance editing is still reserved for a later design. B6 remains register, loop length, ducking and eight snapshots. Bass settings and patterns persist with the project; the seventh mixer fader controls the new monophonic live bass. B1/B3, B4 and B6 audition the complete visible loop; B2 auditions its selected window. B4 plays a root quarter-note pulse if the pattern is empty. The three B4 pages control the persistent sine, triangle and saw voice with glide, ADSR, filter, drive and filter envelope. B6 ducking follows audible kick hits in the mixer. Playback follows the unchanged common clock, with the same mixer gain during bass audition and full mix. Bass oscillators initialize at the root rather than 440 Hz, and note and filter envelopes have explicit onsets. Glide applies only when the preceding stored note duration overlaps the next onset; separated or just-touching notes retrigger at the target pitch on the clock, with a short fade of the preceding tail. The arrangement sequencer includes Bass in column seven: select a stored source bar B1–B8, and apply the same level/fade shapes in iP B3. Empty Bass assignments are rests. The narrow display still shows the first four sequencer lanes; use the wide view for Noise, Drone and Bass. Bass WAV export remains deferred.

On small portrait touch displays (480 CSS pixels or narrower), main slider readouts are larger and softer, positioned just above the rail. Labels and values stay on one line, with viewport-adaptive sizing and ellipsis only when required. Single and dual sliders keep their 44 px slots and existing interaction. Desktop, tablet, landscape and step-editor layout and audio behavior are unchanged.

Noise and Drone now live in **nP (noisePhace)**. B1–B4 each have two pages: purple P1 for Noise, mint P2 for Drone. Tap the active bank to switch between them; selecting another bank keeps the selected engine. Hold the active bank to reset that page. B5 generates the active page; hold B5 to generate the four banks of that engine only. B6 opens one settings page and returns to the last nP working page. The sixth Phace selector now opens bassPhace (bP).

nP B6 shares Export Length, Kick Ducking and Opposed Orbit across both engines. A snapshot saves both patches and shared settings. The two mixer channels, sequencer lanes, individual patch files and WAV exports remain separate. Harmony Follow is removed; the drone uses its normal voicing and existing sequencer degree shifts. Actual scheduled kick hits control duck depth and recovery; both WAV plans use the same kick take. Zero bypasses ducking.

The mixer faders still show 0 dB by default. A single live-playback calibration now applies to every Phace audition and the full mix: Arp/Synth −3 dB, Noise −27 dB, Drone −21 dB; Kick, Snare and Hat are unchanged. The same fader setting produces the same channel gain regardless of where playback starts. Standalone WAVs and older project migration rules are unchanged. Project version 5 imports older projects and keeps independent patch values. Old shared settings use Drone first if both exist. Occupied older Drone snapshots fill the new eight-slot bank first, then Noise snapshots; missing controls in single-engine snapshots return to defaults when loaded. Old dnP locations migrate to nP P2. Save a copy of the prior project before opening it in this version.

When extracting over an older installation, the five old pages/dnP-b*-p1.js files and tests/bed-harmony.js are obsolete; remove them if still present. They are not referenced by the app.

The pitch cache keeps one set of per-pass notes and gate lengths. Moving a synth slider reuses those notes while updating the patch and prioritizing the next notes from the current playhead. Grid, timing, scale, register and loop changes invalidate the plan. B1 resolves each harmony and melody slice once per grid revision.

Phrase sliders update the score and drawing immediately. During continuous movement the background cache plan runs at most once per 90 ms, with a final refresh on release if needed. B2 part volume and manual entry defaults bypass note planning. The synth patch settling time remains 150 ms.

aP B3 cycles Performance (P), Chance, Volume and Gate for the current B1 arrangement. During playback, 1P:2 means arrangement 1, pass 2. The B6 loop runs four times per cycle. Pressing Play starts on pass 1.

Hold a B3 Performance step until the fill completes, then release to clear every pass at that step. The B1 entry stays in place and earlier modulation continues. To copy a B3 Performance step, open it and dismiss the modal. Open a blank step within three seconds and tap the large readout to paste all passes. B1 uses the same three-second window. You can edit the copy before accepting it. Occupied steps always open with their own settings.

On Performance, tap any step, choose a Phrase slider and pass, then set an absolute value. Tap the large value to commit all changes together. The initial selection is Articulation on pass 2. A direct drag edits the selected command or recalls one already stored on that step.

Play starts with the B2 settings. Each change carries through blank steps and passes, including pass 4 into pass 1. Only Original restores that control to B2. A new value replaces the previous one. Stopping and starting playback resets all four controls. Tap a pass to select it. Filled passes contain instructions. Hold a pass to clear all its instructions at this step. The far-left dash removes only the selected control's instruction, leaving earlier changes in effect. One position to the right, Original restores the B2 setting (O). Choosing the matching B2 value also restores it. The dim text beside the label shows the B2 reference. The right side shows the current value. Variation calls its unvaried pattern Base. Tap the large readout to confirm. Zero is a real value. P, C, A and V mark commands in pass order. A plus sign means multiple controls on the same pass. Four dashes mark a B1 entry without commands.

Playback reshapes Phrase-generated material from the original seed, including mixed sources. Manual pins, deletions and separately generated parts retain their own settings. B2 audition stays independent. B5 replaces the loop’s commands. The opening step reads OAAA. On pass 1, Original restores every control used by the generator to its B2 setting. Pass 2 returns to the original articulation halfway through. Pass 3 holds longer notes. Pass 4 changes Variation halfway through and keeps both changes until pass 1 begins. Hold B3 to clear visible automation. Melody WAVs include the full four-pass cycle for automated arrangements.

All grid editors share the dP Chance readout size and a fixed readout height at each viewport. Page recipes supply content and color only for the readout. Text scales down only when it would overflow, leaving the controls in place. Modal slider labels use the main slider typography.

Drag directly on a grid step to preview its value. Only the slider being dragged appears. Release to accept automatically after 180 ms. A new gesture finishes the previous drag first. Grid drags start after six pixels with a mouse or nine with touch. Tap a step to open its editor instead. Every slider and button in that editor previews a draft. Tap the large readout or wait two seconds after editing to apply changes. Tap outside or press Escape to cancel. An untouched preview closes without writing.

On iP B1, each drum lane lists visible bars with hits for that instrument. Arp checks M1–M4 for actual note starts in each visible bar, including linked B2 parts. Zero Chance or Volume is silent. Existing assignments remain editable when their sources are cleared. Empty lanes show a dash. Synth steps and Drone and Noise degrees remain independent of bar content.

aP B1 arranges live B2 ideas. Drag directly on a step to change Source. Source lists only parts with notes in visible B2 bars. Full phrases and mixed pairs require both parts. Cleared sources remain available on their existing entries. When all sources are empty, blank cells show only the dash. Direct dragging moves six to twelve pixels per additional source, depending on list length. A1MA2H plays A1 Melody and A2 Harmony. Select the dash and confirm to erase an entry.

The first blank step starts at the dash, Bar 1, Beat 1 and Length 1.0. Blank cells recall the last settings for three seconds. Open an entry, dismiss it and tap a blank cell to copy those settings. Tap the large readout to confirm.

Position counts from beat one. Length counts complete bars plus additional beats, from 0.1 to 4.0. To hear only the second half of A1 Melody’s second bar on an empty timeline, choose step 9, A1M, Bar 2, Beat 3 and Length 0.2. The display reads A1M 2.3. On phones, bars 3 and 4 are disabled. Existing hidden sources stay saved and silent.

Melody and Harmony interrupt only their own part. Removing an interruption reveals any remaining span. Each bar reopens independently. Multi-bar placement stops at the visible end or an occupied later bar start.

B5 on B1 rearranges populated B2 bars across the visible board. Save a project first. Old B1 notes still play until replaced. A Melody patch contains the arrangement and B3 settings. Save the whole project to keep the B2 music with the arrangement.

B2 grid notes show octave and scale degree. Chords show the root degree in Roman numerals. In E minor, F♯dim (ii°) becomes F♯2 (2) when you choose Note at F♯2.

The B2 editor shows the grid name above the controls. The Harmony root readout retains the octave. Note enters a single pitch.

Start playback on B2 Harmony or Melody to audition that part alone. Start on Phrase to hear both while editing. Navigation keeps the original slot and part playing until Stop. The mixer follows the last selected B2 view and slot when you press Play with Arp selected.

B2 Volume adjusts the entire Harmony or Melody part of the selected A1–A4 slot during playback. Each part has its own fader. 75% preserves the recorded balance, 0% mutes it, and 100% adds about 2.5 dB. The fader leaves note velocities intact and follows the source into B1, B3 and Melody WAVs.

Full phrases retain the original Phrase Lab 03 balance between harmony and melody. The plot shows attacks inside the loop. Release tails still cross the boundary. B2 Arp Tone can play an uncached attack live while the note buffer renders.

aP B2 opens Phrase. Select a personality with B4 and generate with B5. Tap the title for Harmony and Melody. The shared canvas previews the score. The lower grid runs down eight steps per column. On phones the first two bars play and the last two remain saved.

Set entry controls before tapping a cell. In Melody, moving the pitch slider applies the page settings. Opening and closing without moving it leaves existing properties intact. Slide fully left to erase. Tap a continuation cell to insert a note there. In Harmony, choose Set to apply current controls to a previous entry, New to insert inside a sustain, or Erase to protect a rest. Repeat counts attacks within a manual note. B5 uses the same slider for melody density. Generating replaces the visible part, or both parts on Phrase. Hold B2 to clear the corresponding scope. Save a snapshot before replacing an idea.

Older split steps and ties are read as Melody. Keep original files for older versions. WAV kits still read B1. See the aP section of the manual for details.

Noise synthesis runs at the 48 kHz WAV rate. Playback at other rates uses a 64-tap output converter with 33 source frames of delay (about 0.69 ms). At 48 kHz the converter is bypassed. The processor caches control-dependent coefficients, skips inactive motion calculations and limits artifact scanning to occupied slots and gaps between them. The random draw order stays intact. Run node tests/noise-rates.js and node tests/noise-live.js from the app folder.

In a six-second fixed-seed patch with active movement, artifacts and both effects, seven bands from 40 Hz to 20 kHz tracked the 48 kHz reference within 0.12 dB at 44.1 and 96 kHz. This is a patch-specific measurement. Separate live runs and exports can generate different random details.

Noise B4 uses Delay C and Reverb C. Try Delay 70 or Reverb 80 for the study settings. Both can run together. Zero on both keeps the original ambience. The strongest Delay settings limit feedback to keep repeats under control. Stop fades the complete output over 120 ms. There is no timed input cut. Existing patches keep their values and nonzero effects sound different in playback and WAV exports. Drone is unchanged.

Noise and Drone B1–B4 show the selected preset name at half brightness when its settings differ. Restoring the matching values brings it back to full brightness. Noise B1 and B2 Amount stays independent. Drone B1 compares the displayed positions. The audio engines and existing patches are unchanged.

All 20 nP sound sliders and their presets now edit the running processor. Controls glide over 45 ms and Delay blends two pairs of fixed taps over 30 ms. Active crackles keep their character, size and tone. Motion rates change without restarting the waves. Breathing, Opposed Orbit, the low-level echoes at Delay zero and WAV rendering retain their original behavior. Run node tests/noise-live.js for the continuity checks.

Drone B1 has 12 named harmony patterns, 1–5 voices and five Spread positions. Older values still load in their original units. B3 INIT now matches the existing reset and startup movement. To recreate the previous B3 INIT manually, use 38, 13, 27, 24 and 17 in slider order. The sound engine, volume dip and Opposed Orbit are unchanged.

Drone and noise crossfades now start the outgoing fade at the actual edit time, even after a long sustained note. An interrupted fade-in keeps its partial gain. The sound engines, presets and export are unchanged. Open tests/bed-fade.html in a browser to check the rendered crossfades.

OCTAVES and LUMINOUS now start with Spread at 50. In C major, OCTAVES plays C3 C4 C5 C6 C7 and LUMINOUS plays C4 C5 G5 E6 D7. Load the presets again to hear the changes in an existing project. Stored Spread values remain intact. To reproduce Update 15, set Spread to 88 for OCTAVES or 72 for LUMINOUS.

Update 15 scale matching and high-frequency protection remain active. After Spread, a voice above 16 kHz or 40% of the sample rate moves down by whole octaves until it fits. Oscillator partials fade between 40% and 48% of the sample rate. This protects the additive oscillators only. Saturation can still generate higher harmonics.

Drone Source and B2–B4 controls now update the running voice over 45 ms. Delay blends fixed taps over 30 ms. Pitch or voice-count changes keep the settled 220 ms crossfade.

iP B6 Root Note chooses C through B. sP and aP share one Octave setting from 1 to 7, default 4. Either B6 page edits it. Loading a snapshot for either Phace restores that shared setting. Old projects keep their root pitch where possible. A0 through B0 move to octave 1 and C8 moves to C7. Synth sample kits omit pitches above MIDI 127. Melody audio retains the written octave arrows.

Drone B1 Register now shows the five octave shifts directly. Noise and Drone B6 no longer include Octave. Loading Update 11 folds the drone offset into Register, limited to ±2, and discards the noise offset. Opposed Orbit is unchanged.

Play keeps the starting audition while you navigate. Start on iP B2 for the mix, dP B1 or B3 for the kit, or dP B2 for a single drum. Arp keeps the starting melody or pattern. Noise and Drone keep their Opposed Orbit pairing. The mixer and sound controls remain live. Stop and press Play again to choose a new audition. Start on iP B1 or B3 to hear the arrangement.

GLUE follows the drum listening study. A at 25% keeps the attack, B at 50% increases pumping, and C at 100% adds fast compression and saturation. The slider interpolates between these points. Makeup follows the slider using levels calibrated to the study loop. Different kits can vary. The detector listens mostly before the mixer faders and partly after them, so heavy compression can reduce the apparent range of a fader. Live mutes remove drums from the detector. Existing projects retain their amounts and use the revised sound.

dP B6 adds GLUE below Loop Length. Off is the default. The live drum bus and combined drum loop share a soft-knee compressor with no lookahead. Instrument WAVs remain dry. Drum and project snapshots save the setting. The label is reserved for a future editor.

On dP B2 Hat, tap DECAY : OPEN to switch controls. Open defaults to zero in existing projects. The OPEN preset follows NEEDLE. Each new hat chokes the last over 3 ms in playback and rendered patterns. One-shots retain their tails. Cached hats use two repeatable variants per velocity and latency-compensated Shape. Cold starts use a simpler live gain approximation until the bank is ready.

Cached snare hits and WAV kits start at the Brush fade. The silent lead-in is removed without changing the fade, gain, or sequencer timing. The emergency live voice still uses its original approximation.

Open dP B2 on Snare. Tap the second slider name to switch between SNAP and BRUSH. The first word shows which value you are editing. Brush defaults to 0 and fades into the tail as you raise it. The BRUSH preset after RIM sets both values to 50. The original twelve preset slots are unchanged. Snap below 50 softens the leading edge, including in older patches. Shape and velocity are level-calibrated in the cached bank and WAV kits. The emergency live voice uses an approximation if the first bank is unavailable.

Open dP B2 on Kick for the revised engine, the original ten preset names with revised sounds, and LOFI. LOFI carries a 7 dB reduction through edits, snapshots, patches and WAV kits. Existing projects retain their stored controls and use the new engine. Reselect a factory preset to load its new settings.


At widths up to 700 CSS pixels the shared grid shows four columns. Wider views show eight. aP B2 plays two bars on narrow screens and four on wide screens. The iP sequencer shows its first four lanes in the narrow view. Drone, Noise and Bass remain stored and accessible in the wide view. Switching widths across the breakpoint fades and stops transport. Stored bars and snapshots remain available.

This release covers sound design, Phace and mixer audition, project and patch files, and WAV construction kits. Open iP B5 for the manual. For a first listen, start playback on iP B2 or a sound Phace.

Play on iP B1 or B3 starts row 1 and loops after the last B1 assignment in the active lanes across all four pages. Each row lasts one bar. Empty cells are rests. B3 combines Level, Fade and six temporary volume shapes for all seven lanes. Tap Drone or Noise in B1 to toggle it. B1 Generate replaces the current page’s visible assignments and automation using available sources. Old degree assignments and one-bar overrides still play. New On entries leave pitch and tone alone. Sequenced stem export, MIDI and M8S remain deferred. Keep a project ZIP before replacing an installation.

## Start it in VS Code

1. Extract the flat interPhace ZIP directly into **00Source**. Allow it to replace older files. You should see **00Source/index.html**, **00Source/README.md**, and **00Source/.vscode/tasks.json**.
2. In VS Code, choose **File → Open Folder** and open **00Source** itself.
3. Press **Ctrl+Shift+P**, choose **Tasks: Run Task**, then select **interPhace: Start localhost (3000)**. Leave its terminal open while using interPhace.
4. In Chrome, open **http://localhost:3000/**. Bookmark that exact address.

The task uses Python 3 and binds to your computer only. If the Windows task says it cannot find `py`, open **Terminal → New Terminal** in VS Code and try:

```powershell
python -m http.server 3000 --bind 127.0.0.1
```

If neither `py` nor `python` is available, install Python 3 and reopen VS Code. On macOS or Linux, use `python3` in the terminal.

## Install a new build

Stop playback, extract the new ZIP into the same **00Source** folder, and replace the files. Keep the server running and refresh the existing browser tab. If Chrome still shows the old build, press **Ctrl+Shift+R**. If the server was closed or the computer was restarted, run the VS Code task again.

To stop the server, focus its VS Code terminal and press **Ctrl+C**. If port 3000 is already in use, close the extra server before starting another one.

## Project state and audio

Keep using **http://localhost:3000/** in the same browser profile so interPhace can find its autosave. `file://`, `127.0.0.1:3000`, and other ports have separate browser storage. If you ever want to move a working project from the old direct-file setup, export it from there and import its ZIP at the new address.

At localhost, drone and noise use the AudioWorklet audio path. If the worklet cannot load, interPhace reports the error. Opening `index.html` directly uses the compatibility playback path.

## Rebuild 143 — Pretty Voice and Contour

Select Pretty on sP B6. B1 P1 controls the voice, body, harmonics, spread and level. The five voice presets leave Pretty Volume alone. B4 P1 controls the independent body and overtone decays, damping and final release.

In the iP mixer, Synth repeats the project root at the sP loop length. For an aP melody, turn Arp Tone off. Run `cacheDiagnostics()` in the browser console to check the independent FM and Pretty banks. A normal startup now targets 87 buffers. The inactive engine warms last, subject to the cache budget.

## Rebuild 144 — Pretty Tone

Select Pretty in sP B6, then open B1 P2. Hollow emphasizes odd modes, Chime adds inharmonic ringing, Tone changes brightness relative to the played pitch, and Tremolo pulses after the attack. Blend mixes these changes with the original voice. At 0% the other Tone controls can be adjusted without restarting playback. Each Tone preset includes its own Blend setting. Volume and Contour stay independent.

Tone renders into each Pretty note in the existing cache. A soft knee protects unusually high peaks within processed notes. Mixer boosts and sums across channels can still overload the output.

## Rebuild 145 — Pretty drawn envelopes

Select Pretty on sP B6 and open B4 P2. Contour displays the approximate P1 envelope and locks Length and Smoothing. Choose one of 17 shapes or draw to select Custom. Click the Length value to swap between the short range and 20–180 seconds. Pretty and FM remember their own settings and drawings. Custom uses Contour for playback until you draw a curve.

Starting on P1 auditions Contour until Stop. Starting elsewhere uses the selected drawing or preset. The drawing controls the amplitude, and each new rise after silence renews the upper harmonics. The quieter line estimates tremolo's effect when active.

The cache renders only the portion needed for playback. The current 16-bar maximum gives 51.2 seconds at 75 BPM and 128 seconds at 30 BPM, so the end of a 180-second envelope is beyond the current sP loop. A shorter loop or aP gate ends the sound early while preserving the timing of the curve.

## Rebuild 146 — Pretty noise and transient

B1 P3 shares its two source and volume pairs across FM and Pretty. Selecting Off or setting a layer to zero removes it from both cache keys. Audible changes warm the active instrument first. Pretty Volume controls the tonal voice, so set it to zero to hear the layers separately. The mixer controls the combined result.

Continuous noise follows the Pretty Contour shape or the selected drawing. A contact sound plays once per note, beginning at the first stroke and fading by its first rest. The tones and noise can return on subsequent strokes. A gate before the first stroke remains silent. Changing aP degrees reuses the cached notes.

## Rebuild 147 — Pretty presets and B5

Pretty has 10 Voice, 9 Tone and 8 Contour presets. Existing entries retain their slot numbers. Original on Tone recalls the 146 default settings. A preset changes only its own page. The preset name dims when the controls no longer match.

Tap B5 for the displayed page. Hold for B1, B3 and B4 of the active engine. Pretty builds variations from the named page presets, favoring related tone and contour choices while keeping some unexpected combinations. Texture generation uses lower levels for stronger contacts. On the texture page a tap activates both layers. A whole roll may leave either layer off. These controls are shared with FM.

Pretty Volume, Blend, the preset selectors, drawn shape and length range stay selected. Drawing duration can move by about 15% per roll, rounded to a slider step. Smoothing can move by up to 20 points. Contour locks both. B3 filter generation keeps a passband open. B2 stays out of the whole roll. Manual sliders retain their full range.

### Listening examples

The comparison uses C4, G4, D5 and E4 with natural tails allowed to overlap. Each combination uses the default Pretty Volume and no noise or transient.

| Start | Voice | Tone | Contour |
| --- | --- | --- | --- |
| 0 s | Deep Round | Mist | Bloom |
| 5 s | Glass | Still | Chime |
| 10 s | Wood | Cavity | Drop |
| 15 s | Felt Keys | Ripple | Soft |
| 20 s | Reed | Original | Muted |

### Performance audit

In the local Qt WebEngine test, 100 reads of an edited Bell patch with Dirty Vinyl enabled took 40–45 ms on 146 and 1–3 ms on 147. The noise contour calculation now runs at render time and is shared within a patch. This measures parameter handling only.

In a playback test, startup took 558 ms for 87 buffers. One Voice generation rebuilt 21 notes in 308 ms. Three whole rolls that changed texture rebuilt 42 notes each. Pretty was ready in 589–854 ms, both banks in 666–1,022 ms including the 150 ms edit delay. The test recorded 13 Pretty hits, no misses, failures or evictions. Timing depends on the device, patch and note lengths.

## Rebuild 148 — FM cleanup

The FM renderer now blocks DC with a 5 Hz first-order high-pass filter after texture and before caching. Both modulators progressively reduce excessive deviation as the target oscillator approaches its frequency limit. Ordinary modulation depths retain their previous values. Very high notes with extreme shapes such as Destroy can sound different. This guard does not eliminate all FM aliasing.

For a listening check, try Rhodes Soft, Tape Pluck, a sustained bass note and Destroy at the top of an aP pattern. The mixer, playback clock, edit fades, Pretty engine and saved patch format are unchanged.

Qt WebEngine smoke test at 48 kHz: all 58 patches rendered at middle C for up to two seconds each. The default cache filled 87 of 87 buffers. Switching between sP, iP and aP and editing Mod 1 produced 14 FM hits with no misses or shortened notes. Desktop Chrome listening remains unverified.

## Rebuild 162 — Live synth EQ

FM and Pretty share the movable EQ on sP B3. P1 controls High Cut and Low Cut. The outer bypass positions now read Off. The filters use a 12 dB per octave Butterworth response. P2, P3 and P4 each control one peaking band with Low, Mid, High or All frequency selection, ±12 dB gain and Q from 0.5 to 10. Wider bands use lower Q. Gain at 0 dB makes the band neutral. Both cuts Off and all three gains at 0 dB give a flat response. The routing indicator follows those settings.

EQ changes smooth over a 12 ms time constant on the existing graph. The same notes and effect tails keep playing. Both cut filters precede the three bands. Low Cut above High Cut can attenuate much of the signal. Overlapping boosts can add considerable gain. Start with modest settings.

The default EQ position filters the synth and transient. Noise joins at the end. Put Noise before EQ to filter hiss and dust as well. In a parallel row EQ shapes the through signal. The other processors take their input before EQ, and their wet amounts determine how much through signal remains. A fully wet replacement effect can therefore mask parallel EQ. Put EQ on its own row after an effect to filter its entire output.

Selecting an FM factory patch recalls its original Low, Mid and High frequency ranges. Imported projects retain their own range settings. Existing EQ settings now affect playback, including those saved in 55 of 58 FM factory entries. Factory levels have not been rebalanced in this release.

## Rebuild 161 — Convolution

Choose a response on sP B2 P1 and set Wet on B2 P2. Click CONVOLUTION on either page to open its editor. Click the title or tap B2 to return. Hold B2 in the editor to restore the selected response's eight controls and preserve Wet. Editing from Off starts with Piano Body. New edits dim the preset readout. Selecting a preset loads its suggested amount and settings.

### First listen

For the clearest comparisons, use a plucked sound, turn Delay and Reverb off and increase Convolution Wet temporarily. The suggested preset amounts are lower than those in the offline demos. These live recipes are adaptations of the sound studies. Each response is generated locally, with no external audio files.

| Slot | Try | Listen for |
|---|---|---|
| 1 | Piano Body | Short soundboard resonances |
| 6 | Glass | Bright, unevenly spaced overtones |
| 8 | Radio | Restricted bandwidth and enclosure color |
| 18 | Stairwell | Returns from successive landings |
| 22 | Spring | Dispersed metallic attacks |
| 27 | Ghost Chamber | A swelling tail |

### Controls

Size scales the resonances and reflection spacing. Length sets the impulse duration. Body changes the resonant or diffuse component, Reflections adjusts early returns or the moving layers in Ghost Chamber, and Damping rolls off treble as the response decays. These controls rebuild the response in a background worker after 85 ms of inactivity. Very short lengths can trim away late reflections. Pre-delay, Tone and Width operate directly on the wet return. Wet at zero bypasses processing.

The cache holds up to 16 MiB of stereo impulse PCM per audio context, separate from note buffers and browser convolution processing. A cold start with Convolution enabled waits for the selected response. During playback the preceding response stays active until its replacement is ready. Two wet returns crossfade over 120 ms. Changing time or size never retunes the cached note.

By default Convolution and Reverb are parallel. The larger amount sets the shared equal-power mix. Their relative amounts divide the wet signal by energy, so introducing either at a low setting preserves the other. For serial processing, move Convolution above Reverb to place the colored instrument in the space, or below to color the entire tail. Gates and loop boundaries preserve the response. Reversing the order of active tail effects can restart a Delay or Reverb tail to prevent feedback between the outgoing and incoming routes. Stop retains the transport fade.

## Rebuild 160 — Delay

Select Delay on sP B2 P1. B2 P2 controls its amount. Click the DELAY name on either page to edit the sound. Click the title or tap B2 to return. Hold B2 inside the editor to reset its eight controls to the selected preset while keeping the wet amount. Leaving the editor remembers its parent page.

Edits dim the preset readout. Select another preset to load all its settings and suggested amount. With Delay Off, the first edit starts from Quarter at the existing amount or 22% if the amount was zero. Zero wet bypasses the effect. Projects, synth patches and snapshots store custom settings.

| Control | Behavior |
|---|---|
| Time | Single or paired divisions. The first is left and the second is right. D means dotted and T means triplet. Click the value to switch between sync and 10–4000 ms. Each mode remembers its own setting while editing. |
| Feedback | Up to 86%. Higher values extend the repeat train. |
| Stereo | Independent through full cross-feedback. The last position, Ping-Pong, starts on the left for alternating echoes even from a centered note. |
| Tone | Low-pass cutoff applied on every pass. |
| Diffusion | Spreads repeats into a softer tail. |
| Modulation | Pitch drift from varying tap times, displayed as delay depth. |
| Saturation | Soft saturation inside the loop, with separate return trim. |
| Ducking | Lowers the return under the incoming sound while the feedback keeps circulating. |

Try Triplet Ping (9), Cross Rhythm (24), Tape (27), Dub (30) and Drift (42). The first 41 active slots retain their numbers. Labels follow the original audio roles. The audition settings replace selected old recipes. Existing saved wet amounts remain intact. Factory patches that specify Delay now produce audible repeats and may need balancing.

The live rack stores a single stereo delay history per active rack, about 4.4 MiB at 48 kHz. Delay follows the project BPM, independent of swing. Time changes crossfade taps over 32 ms. The tail survives gates, loop boundaries and upstream changes. Reversing Delay and Reverb starts a fresh delay history so the overlapping routes cannot feed back into one another. Off or 0% retires the delay. Stop uses the existing 120 ms transport fade.

## Rebuild 159 — Reverb

Choose a space on sP B2 P1 and adjust its amount on B2 P2. All 31 slots retain their names and positions. Try Wood Room (18), Plate (20), Concert Hall (7), Bloom (26) and Black Space (30). Selecting these five applies the audition mixes. Saved patches keep their stored amounts. Factory patch balancing remains a separate pass.

FM and Pretty share one stereo reverb after the note gates. Eight feedback lines, early reflections, diffusion, damping and modulation run live. The tail continues across gates, loops and changes to other effects while Reverb stays enabled. Switching spaces fades the outgoing tail over 450 ms. Rapid changes shorten that fade and keep only the latest request. Off or 0% fades to bypass and clears the space. Stop retains the 120 ms transport fade.

Infinite has a finite 16-second nominal decay. Shimmer Space uses brightness and modulation without octave shifting.

## Rebuild 158 — Width

Select Width on sP B2 P1. B2 P2 controls the amount. Off or zero bypasses it. Width uses both stereo channels. The original center passes through once. Width adds equal and opposite signals to the two sides, so summing to mono at this stage restores the input's mono sum. Processing farther down the chain can change that. Wider stereo can still increase peaks.

| Audition | Slot | Name | Amount |
|---|---|---|---|
| 0:18 | 6 | Silk | 48% |
| 0:24 | 9 | Air | 93% |
| 0:30 | 13 | Space | 64% |
| 0:36 | 16 | Immense | 93% |
| 0:48 | 2 | Focus | 68% |
| 0:54 | 4 | Expand | 72% |

Mono at 100% collapses the stereo image. Focus starts at partial narrowing. Tight narrows the bass. Expand emphasizes existing stereo detail above the bass. These four need stereo input to produce a change. Try Detune Ensemble and Chorus Strings before Width, as in the last three audition examples. The other presets generate width from centered content using phase shifts or short fixed reflections. A slow correlation check limits extra left/right bias on sustained tones.

Old synth states, including saved snapshots, are mapped to the nearest new sound using their previous label. Stored amounts are retained. The four factory entries using out-of-range values now have valid selections. The replacement sounds differ from the old processor. Delay remains bypassed.

### Electric Glow audition phrase

The separate MIDI file holds a rolled Dadd9 chord and a four-note melody on two channels to keep the two E4 notes independent. The tempo is approximately 72 BPM. The original audition scheduled seconds directly. MIDI velocity approximates the 2:3 gain ratio. The WAV contains the original dry phrase with the playback level adjusted. Neither file changes the monophonic arp sequencer.

| Note | Start in seconds | Duration in seconds |
|---|---|---|
| D3 | 0 | 5.80 |
| A3 | 0.025 | 5.70 |
| E4 | 0.110 | 4.90 |
| F♯4 | 0.210 | 4.70 |
| C♯5 | 1.520 | 1.40 |
| A4 | 2.350 | 1.45 |
| G♯4 | 3.180 | 1.35 |
| E4 | 4.030 | 1.78 |

The dry test used FM Electric Glow, with transient and noise disabled. Attack 22 ms, first hold 17 ms, first decay 450 ms to 61%, second hold for the remaining duration before a 500 ms final decay. Chord notes use 0.16 gain, melody notes 0.24.

## Rebuild 157 — Chorus

Open sP B2 P1 and select Chorus. The corresponding amount is on B2 P2. Selecting a preset applies its suggested amount. Off or 0% bypasses the stage. For the closest comparison with the audition, turn off other effects, especially Detune.

| Audition | Preset | Slot | Suggested amount |
|---|---|---|---|
| 0:30 | Dimension | 20 | 49% |
| 0:36 | Analog | 21 | 41% |
| 0:42 | Strings | 19 | 47% |
| 0:48 | Liquid | 22 | 54% |
| 0:54 | Ambient | 24 | 57% |

All 27 active slots retain their numbers. String Ensemble, Vintage and Cloud now appear as Strings, Analog and Ambient. Existing stored amounts remain unchanged. Ten FM factory patches use lighter Chorus amounts when newly selected. The new processor changes the sound of older patches that already had Chorus selected.

Both stereo inputs feed a shared bank of moving delay taps with independent left and right histories. A bandpass limits the frequencies feeding the moving voices. Strong wet amounts can thin bass or change mono levels. Dimension adds opposite-polarity side information to the original signal. Its amount sets the strength of that addition, so the center stays present even at 100%. In mono, the extra side information cancels. Other Chorus presets use equal-power blends when alone. Parallel stages share the wet budget and a single dry path.

The live rack fills delay histories before a 32 ms preset crossfade. Serial stages add their warmup times. Parallel processors warm up together. The note cache is independent of these controls.

## Rebuild 156 — Detune

Choose Detune on sP B2 P1. P2 sets the wet amount. For the three audition sounds choose Static ±4 (slot 17), Double (9), or Ensemble (12). Double replaces Wobble and Ensemble replaces Chorus-ish. Other slot names are retained. Thirty FM factory patches now specify individual wet amounts. Existing project and snapshot values are left alone, including 100% wet. Select a preset again to apply its new suggested mix.

- Micro through Airy use small tuning movements with a centered dry voice at the suggested settings.
- Shimmer, Float, Double and Ensemble add offset performances. Ensemble has two extra voices per side.
- Static ±2 through Slightly Sharp maintain their pitch offsets beyond 2.5 seconds.
- Drift and the four final settings add independent wandering. Sway, Warble, Underwater, Drunk and Chaos provide deeper bends.

Detune works on the live stereo input after any preceding processors. It keeps a short history per channel. As a moving playback head approaches a limit, a waveform search finds a similar position and the two heads crossfade for 12 ms. Complex attacks can sound different during these transitions. There is no fixed cutoff on note length. The rack keeps dry attacks on time, allows 33 ms extra warmup when switching into Detune, then uses the 32 ms graph fade. Detune alone in a stage uses an equal-power mix. Parallel effects keep the shared wet budget below.

## Rebuild 155 — Bit Crush

On sP B2 P1, select a Bit Crush preset. Use B2 P2 to adjust the wet amount. Off and 0% bypass the processor. The five sampler settings start fully wet to match the audition. Existing saved wet values still load. The processor runs on localhost in a stereo AudioWorklet and uses the same rack transitions as Saturation.

| Slot | Previous name | New name | Sampling model | Audition |
|---|---|---|---|---|
| 12 | Sampler | Classic 12 | 26.04 kHz, 12-bit | 0:12 |
| 13 | 90s Rack | Pitched | 26.04 kHz reduced by seven semitones, 12-bit | 0:16 |
| 14 | Boom Bap | Shaolin | 17.29 kHz, 16-bit | 0:20 |
| 15 | Chopped | Pocket | 24 kHz, 12-bit | 0:24 |
| 16 | Lo-Fi Drum | Dusty | 12 kHz, 12-bit | 0:28 |

These are hardware-inspired sounds. Pitched changes the sampler clock and tone while keeping the played note in tune. Only the three SR ratios intentionally follow device sample rate. Pure bit modes use linear quantization. Dust, Basement and Obliterated use companding. Trims are fixed, so perceived loudness varies with the patch. Wet/dry alignment accounts for average hold time and low-frequency filter delay.

## Effects routing

Click the effects title on sP-b2-p1. Drag any module by its name, including one inside a parallel group.

- Column 1 gives the module a stage of its own. Move up or down to reorder.
- Columns 2–8 join the stage on that row. Dragging a standalone module straight right joins the preceding stage. The first stage stays put if there is no predecessor.
- Parallel modules sort alphabetically. A group larger than eight continues on an indented line.
- The highlighted module follows your changes. Release to commit or press Escape to cancel. The arrow keys also work.
- Hold B2 here to restore the default chain without resetting presets or amounts. Tap B2 or click the title to return. Leaving the page closes the editor.

The default is Transient → EQ → Bit Crush → Saturation → Detune → Chorus → Delay → (Convolution + Reverb) → Width → Noise.

FM and Pretty share a route. The two B2 slider pages follow the route. Projects, synth patches and snapshots retain the existing numbered storage format. Bit Crush, Saturation, Detune, Chorus, Delay, Reverb, Convolution, Width, EQ, Noise and Transient are active.

### Listening check

1. Start a sustained FM or Pretty sound. Choose Saturation on B2 P1, then adjust its amount on B2 P2. Off or 0% bypasses processing. P1 sets each preset’s suggested amount.
2. Compare Tape Hot, Tube Push, Fuzz and Rectified. Keep an eye on the amount as you switch. To compare only the curves, set each to 100%.
3. Add a transient and noise on B1 P3. Move each before, beside and after Saturation. A parallel layer joins the stage output once. Dirty Vinyl’s occasional loss of brightness stays on the underlying instrument.
4. Switch to aP and use the synth sound, then compare Arp Tone. Only the synth uses this rack. Preset and amount edits should leave the note build counts in cacheDiagnostics() unchanged.

### Processing

One real-time effect chain runs after the note gates and before the synth mixer gain. Each active processor supplies a wet output, latency, tail and disposal function. Sequential stages accumulate latency and tail estimates. Parallel branches align to the longest latency, use the longest tail and share a single dry path. In a parallel group the highest amount sets the total wet share and individual amounts divide that share proportionally. Reverb shares one return between successive graphs and crossfades their inputs.

Wet levels smooth over a 6 ms time constant. For changes that replace the graph, the incoming graph runs muted for its measured latency plus 8 ms. Both paths then crossfade together for 32 ms. During a fast drag the next update takes the latest selection once the current fade ends. The original 120 ms stop fade remains. Each playback sample rate gets a short offline impulse test before the clock starts so the dry signal can align with 4× oversampling. At 48 kHz this added 4 ms to the active effect path in the test browser. Bypass removes that delay.

Cached notes carry one channel for the instrument plus one each for enabled Transient and Noise layers. An individual note with both layers needs three times the previous buffer space. The 128 MiB cache limit is unchanged. A full three-minute, three-channel render at 48 kHz uses about 99 MiB before other notes. The playback cache normally renders only the required loop or gate length. Dense, long patches may evict background notes sooner.

See SATURATION-AUDIT.md for measurements and limitations.

## Rebuild 163 — EQ display and range recall

On sP B3, the bright curve shows all five filters together. The dim curve isolates the current page. The translucent fill shows the signal leaving the EQ during playback. Its height indicates relative signal level, independent of the gain labels on the response graph. Parallel sends and noise mixed in later are excluded.

On page 1, drag either end to adjust a cut or drag the lit interval to shift both cuts by matching frequency steps. Rounded frequency tables make the bandwidth approximate. Double-click a knob or its label to turn that cut off. Hold B3 to clear both cuts.

On pages 2–4 each band recalls frequency, gain and Q separately for Low, Mid, High and All. Only the selected range in each band is audible. Hold B3 to reset the selected range. Synth snapshots and files include inactive settings.

## Rebuild 166 — Fixed slider slots and shared EQ geometry

The main slider slots now use permanent HTML for both modes. Reuse the labels, input, and dual rail in each slot. Change visibility and bindings without adding or removing elements. The EQ and envelope read the same CSS inset. The hidden response cache is declared in index.html.

The browser test in tests/eq-layout.js checks element identity, plotted frequency positions and rail alignment across all four EQ pages. It is excluded from app startup.

## Rebuild 167 — Drum WAV construction kits

On iP B4, select DRUMS under AUDIO for the full kit or choose KICK, SNARE and HAT individually. Hold EXPORT and release. Progress appears above EXPORT. The ZIP contains project.json, selected patch JSON files and audio/drums/. The partial indicator means one or more requested types are still pending (MIDI or M8S).

- Each selected drum gets 25%, 50%, 75% and 100% mono 48 kHz 16-bit PCM one-shots. One cached variation represents each layer.
- Each sounding bar within the dP loop gets its own file. Files begin at the bar boundary and preserve the last hit’s decay even beyond the bar.
- DRUMS adds a combined loop when the performance contains sound. The loop uses mixer fader levels, with final tails wrapped to the beginning. Session mutes do not suppress exports. Individual files are pre-fader. Any required peak reduction applies to the entire set together.
- Chance and sample variation are chosen once for each export. The loop and bars share that performance. Separate exports can sound different.
- Import reads only project JSON from an original export ZIP, skipping WAV data. The 8 MiB limit applies to JSON. Standalone patch and project JSON import remain available.

## Rebuild 168 — Noise and drone loops

Choose NOISE and/or DRONE under AUDIO on iP B4. Each uses its own B6 Export Length setting (15, 30, 60, 120, 180 or 300 seconds). Hold EXPORT and release. Column 1, row 15 shows progress.

The ZIP includes audio/noise/ and/or audio/drone/ with stereo 48 kHz 16-bit PCM WAV files. They use the patch settings at export time, including motion and opposed orbit, independent of mixer faders and temporary mutes. Each export runs the live synthesis algorithms with a warm-up and a one-second crossfade across the repeat boundary. Noise varies with each render. The two channels share any reduction needed to avoid clipping.

On localhost, loops render one at a time in background workers. Each five-minute loop adds 57.6 MB to the ZIP. Import still reads only project.json.

## Rebuild 169 — Synth construction kits

On iP B4, select SYNTH in AUDIO, then hold EXPORT and release. The separate SYNTH selection in PATCHES adds a reusable JSON patch. Use localhost for effects processing.

The active FM or Pretty patch renders over the same three scale registers as aP. Seven-note scales produce 21 pitches and five-note scales produce 15. Filenames include the engine, pitch number and note name (Cs means C sharp). The project root is marked once per set.

- audio/synth/dry/ contains mono notes before the modular rack, including the patch's own tone and texture.
- audio/synth/wet/ contains stereo notes after routing, EQ and active effects. Rebuild 171 captures effects tails automatically. With the rack bypassed, wet is a stereo copy of dry.
- audio/synth/layers/ contains enabled root noise and transient layers. Needle Drop supplies five variations. FM with a carrier and audible harmony settings also exports a wet root with both harmony levels disabled.

All samples use 48 kHz 16-bit PCM at the synth's pre-mixer level. Files exceeding full scale receive peak protection. The exporter captures settings at the start, renders each pitch separately and leaves playback cache entries alone. A full three-minute envelope across 21 pitches can exceed 1 GB. For a smaller kit shorten the envelope before exporting. Progress appears at C1R15.

## Rebuild 170 — Melody construction kits

On iP B4 select MELODY under AUDIO and hold EXPORT. The ZIP includes project.json and stereo 48 kHz 16-bit PCM WAVs in audio/melody/. Progress appears at C1R15. Use localhost for worklet effects.

- The exporter reads M1 through M4 on aP B1 within the aP B6 loop length. Copy B2 patterns onto B1 to include them. Empty phrases and bars without attacks are skipped.
- Each full file keeps all bars, including rests, with one continuous effects chain. Individual bar files start at the bar boundary with no previous sound. A note that crosses a bar line stays with its starting bar. Extra release time can extend files beyond the grid, so trim to the grid for exact loops.
- aP B6 Arp Tone uses its own short reflections. Turn Arp Tone off to use the active FM or Pretty patch, routing and EQ. Mixer settings have no effect on the kit.
- The same chance decisions, split notes, swing, volume and gate timing apply to the full phrase and bar cuts. Effects start fresh for each cut. Each file receives peak protection only when needed.

## Rebuild 171 — Automatic effects tails

Synth and Melody WAV exports follow the active routing. Stages in series add time and parallel branches use the longest estimate. Delay follows tempo or fixed time and feedback. The exporter scans both channels backward after rendering, so quiet gaps between echoes survive. It keeps the original note or grid length and fades the end of any extra audio. Additional rendering is capped at 120 seconds after the last sounding note. High feedback and long reverbs can increase render time and ZIP size.

The two B6 Effects Release sliders are retired. Older projects, patches and snapshots load without those values. Arp Tone uses a fixed 30 ms reflection release. Live synth effects continue across notes and loops until Stop.

## Rebuild 173 — Autosave, mixer reset and import checks

Edits on Effects Routing, Delay and Convolution now autosave while those pages are open. Reload returns to the parent effects page. Hold the active iP B2 button to restore mixer defaults and clear both stored and temporary mutes during playback.

Project, patch and snapshot imports check slider limits, including alternate settings and inactive EQ memories, before applying any changes. A rejected import leaves the current project intact.

## Rebuild 174 — Playback cache priorities

The cache reserves space before rendering. It prioritizes the selected synth root, the current aP source in playback order and the drum banks. Other patterns and unused degrees use remaining space. The inactive synth warms last. Switching a melody, voice or engine recalculates priorities, including for existing buffers. The PCM cache budget remains 128 MiB. Render workspaces and audio sources that are still playing can use additional memory.

Run `cacheDiagnostics()` in the browser console. A normal seven-note scale targets 87 buffers. With long layered patches, `deferred` counts lower-priority buffers waiting for space. They become eligible automatically when priorities change or space opens up. `readyPercent` still measures all requested buffers. A settled cache can have less than 100% ready with zero misses. Check playback misses, skipped and shortened notes separately. The diagnostic entries show priority, with lower numbers scheduled first.

For a manual stress check, use 30 BPM, a 16-bar synth loop, a 180-second drawn envelope and audible noise and transient layers. Disable Arp Tone. Place a different sustained pitch in each eight-bar melody. After rendering settles, verify that the root, opening pitch and drums are ready. Switch melodies, then shorten the envelope and check that the deferred count returns to zero.

An isolated regression test is available with `node tests/cache-priority.js`. It runs outside the app.
