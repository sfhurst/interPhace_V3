# Saturation audit · Build 178 to Rebuild 153

All 29 active preset names, indices and suggested wet percentages matched between the original DSP bank and Rebuild 152. Rebuild 153 keeps those selections. Existing FM patches with saved Saturation settings can sound different at load.

## Findings

- The old 4× waveshaper delayed the wet path by 192 frames in the test engine. Combining this with immediate dry audio produced frequency-dependent cancellation. The new graph measures and compensates that difference, uses a linear dry/wet blend and applies fixed per-curve compensation calibrated on a 0.22 peak sine. This preserves dynamics. It cannot guarantee equal perceived loudness across different notes or patches.
- The original Transformer asymmetry term was odd-symmetric and its low-shelf field was unused. The new transfer adds an even component. Tape is still a static shaping curve. Its hysteresis setting affects the shape without modelling magnetic memory.
- Hard Clip and Fuzz amplified quiet signals aggressively. Smoother knees reduced the high-frequency residual on the test below. Velcro and Destroyed Analog retain low-level gating. Strong distortion still compresses peaks and can lift quiet tails.
- Console Clean and Console Push are nearly linear at moderate input. Warm and Barely Warm are subtle at default amounts. Keep the preset indices for patch compatibility and test these at several levels before retiring any. Useful future controls include drive, tone cutoff, output trim and a mode-specific bias, knee or gate.

## Render results

Qt WebEngine offline audio, 48 kHz. Columns show dB. Gain compares output RMS to a 400 Hz sine at the preset's suggested amount. Quiet, mid and hot use peak amplitudes 0.04, 0.20 and 0.80. THD is fully wet harmonic energy relative to the fundamental at mid level. HF measures the fully wet residual outside the fundamental, DC and in-band harmonics of a 7.3 kHz sine at 0.20 peak. It is an aliasing indicator, including numeric noise. More negative means less residual. These are electrical measurements, not listening judgments.

| Preset | 178 mid | 153 mid | 153 quiet | 153 hot | 178 THD | 153 THD | 178 HF | 153 HF |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Warm | -3.4 | 0.0 | 0.0 | -0.3 | -38.5 | -38.5 | -78.7 | -77.3 |
| Soft Tape | -4.8 | 0.0 | 0.1 | -0.4 | -34.1 | -34.1 | -75.8 | -76.1 |
| Tube | -5.8 | 0.0 | 0.2 | -0.7 | -30.3 | -30.3 | -70.7 | -70.4 |
| Console | -4.8 | 0.0 | 0.2 | -0.9 | -30.5 | -30.5 | -72.5 | -72.4 |
| Driven | -1.1 | 0.0 | 0.5 | -1.5 | -27.7 | -27.7 | -68.9 | -68.9 |
| Hot | 3.0 | 0.1 | 1.0 | -2.3 | -25.9 | -25.9 | -67.3 | -67.3 |
| Overdrive | 6.7 | 0.1 | 1.7 | -3.5 | -23.8 | -23.8 | -64.4 | -64.4 |
| Crunch | 9.5 | 0.2 | 2.7 | -5.0 | -19.8 | -19.8 | -63.6 | -63.7 |
| Burn | 11.5 | 0.3 | 3.6 | -7.0 | -15.2 | -15.2 | -58.8 | -58.8 |
| Fuzzed | 11.6 | 0.6 | 3.5 | -8.7 | -10.4 | -10.4 | -53.4 | -53.4 |
| Melt | 10.7 | 0.8 | -1.1 | -9.9 | -7.2 | -7.2 | -45.4 | -45.4 |
| Barely Warm | -1.9 | 0.0 | 0.0 | -0.1 | -58.0 | -58.0 | -98.8 | -78.7 |
| Velvet | -4.4 | 0.0 | 0.0 | -0.3 | -50.1 | -50.1 | -66.7 | -95.8 |
| Tape Low | -5.1 | 0.0 | 0.2 | -1.0 | -33.9 | -33.9 | -90.4 | -82.5 |
| Tape Hot | 2.0 | 0.1 | 0.6 | -2.2 | -25.9 | -25.9 | -88.0 | -89.9 |
| Tube Soft | -4.1 | 0.0 | 0.2 | -1.2 | -26.4 | -26.4 | -66.3 | -66.3 |
| Tube Push | 3.8 | 0.1 | 0.8 | -2.7 | -23.0 | -23.0 | -63.1 | -63.1 |
| Console Clean | -4.9 | 0.0 | 0.0 | -0.2 | -121.3 | -99.6 | -90.2 | -86.6 |
| Console Push | -2.4 | 0.0 | 0.0 | -1.6 | -100.4 | -99.6 | -74.0 | -86.9 |
| Transformer | -0.1 | 0.1 | 0.4 | -1.8 | -28.9 | -28.1 | -90.1 | -93.5 |
| Diode | 1.6 | -0.1 | -0.5 | -2.5 | -24.7 | -24.7 | -60.5 | -60.5 |
| Soft Clip | 3.9 | 0.2 | 2.3 | -3.1 | -16.3 | -16.3 | -80.6 | -75.4 |
| Hard Clip | 3.6 | 0.4 | 9.1 | -5.3 | -6.9 | -8.5 | -30.1 | -54.1 |
| Rectified | -5.9 | 0.0 | 0.2 | -1.4 | -18.3 | -18.3 | -63.6 | -63.8 |
| Broken Tube | 9.0 | 0.3 | 2.9 | -5.4 | -17.2 | -17.2 | -59.5 | -59.5 |
| Smashed Console | 6.4 | 0.3 | 1.7 | -5.2 | -21.2 | -21.2 | -75.8 | -77.6 |
| Fuzz | 10.9 | 0.5 | 5.7 | -7.4 | -6.7 | -13.2 | -31.4 | -93.0 |
| Velcro | 9.0 | 0.7 | 2.4 | -8.8 | -10.8 | -11.9 | -44.2 | -41.9 |
| Destroyed Analog | 6.8 | 0.6 | 0.5 | -9.3 | -16.9 | -17.0 | -49.8 | -58.8 |

## Performance and scope

Three offline runs with 21 one-second cached FM notes and Fuzzed at 90% gave median render times of 138 ms for 21 separate effect renders, 110 ms for one shared chain playing all notes, and 23 ms for the dry sequence. The shared chain processes every playback and avoids re-rendering notes on effect edits. Prebaked audio costs less CPU to replay. These figures do not measure desktop Chrome audio-thread headroom.

Live playback testing covered the preset bank, a wet sweep, FM, Pretty, an aP melody, iP and repeated stops. The cache reported zero misses, failures, skips or shortened notes. No note rebuilds occurred during the effect sweeps. A separate 180-second FM render with both texture layers took about 1.93 seconds. Its first second matched a cropped render within 0.00000002 sample amplitude. Serial and parallel gain and tail arithmetic were checked with test processors. Desktop Chrome listening and physical device stress testing remain outstanding.
