# EM spectrum analyzer simulation: full spec (saved 2026-12-01, from Dave; complete except one field)

Source: Dave's "Space-domain EM spectrum analyzer simulator" spec for the sensors-station EM section. Known gap: `hopChannelsHz` for `stealth_burst_comms` is empty in the source (`"hopChannelsHz":,`). The tail of the JSON is also missing its closing brackets in the paste; the data below is cleaned up.

## 1. Objective
Interactive real-time spectrum analyzer (RTSA) and vector signal analyzer (VSA) for a space SIGINT / EW interface. Four synchronized screens read one shared RF buffer across [f_center - span/2, f_center + span/2]; the operator isolates, de-clutters, Doppler-compensates and classifies emissions.

## 2. The four screens
- **A. Frequency domain (swept or real-time trace).** X = frequency, Y = power (dBm, about -160 to 0). Live FFT trace; **Max Hold** overlay (`max(maxHold[bin], current[bin])`, manual reset) catches bursts; **Average** overlay (`avg = a*current + (1-a)*avg`) pulls weak carriers from the noise. Use: wideband triage, bandwidth measurement, broadband propulsion noise vs narrowband artificial carriers.
- **B. Waterfall.** X = frequency, Y = time scrolling over 15-60 s, colour = power (Viridis/Inferno). Curved or slanted lines = Doppler from orbital or high radial velocity; broad diagonal sweeps = natural solar or magnetospheric bursts; stepped blocks = frequency-hopping comms; periodic horizontal ticks = pulsars or rotating radar.
- **C. Persistence (density heatmap).** X = frequency, Y = power, colour = hit-rate density. Accumulator `density[freqBin][powerBin]`, hit cells incremented each frame, decay `density *= 0.96` per tick; warm = frequent, cool = rare. Use: signal-under-signal detection of low-duty-cycle covert bursts or radar pulses under a continuous high-power source or natural noise.
- **D. Time domain and demodulation, two sub-modes.** D1 IQ constellation (I vs Q after carrier and Doppler correction, persistence fade): identify BPSK/QPSK/16-QAM/64-QAM, judge SNR from cluster spread (error vector magnitude). D2 zero-span (power vs time at one tuned frequency within RBW, microseconds to milliseconds): measure PRF and pulse width of unmodulated signals such as radar or pulsars.

## 3. Physics
- **Received power (free-space loss):** P_rx = P_tx + G_tx + G_rx - 20 log10(d) - 20 log10(f) + 147.55 dBm (d in m, f in Hz).
- **Doppler:** f_obs = f0 * sqrt((1 + vr/c) / (1 - vr/c)), about f0 (1 + vr/c); vr positive when closing, c = 2.99792458e8 m/s. Doppler rate about f0 * a_r / c. Operator controls `dopplerOffsetHz` and `dopplerDriftRateHzPerSec`, subtracted before the IQ demodulator; if the residual exceeds the lock threshold, rotate the constellation continuously (`phase += 2 pi residualFreq dt`).
- **Noise floor:** N_floor = 10 log10(k T_sys 1000) + 10 log10(RBW), about -174 + 10 log10(T_sys / 290) + 10 log10(RBW) dBm (k = 1.380649e-23; T_sys 290 K standard, 50 K cryogenic dish). Add Gaussian noise per bin, sigma falling with video averaging.
- **RBW vs sweep time:** sweep time proportional to Span / RBW^2. Smaller RBW lowers the floor and sharpens resolution but slows the sweep, so short bursts are missed in swept mode unless the user switches to real-time persistence.
- **Spectral shapes and IQ:**
  1. Narrowband digital carrier: S(f) = P_rx sinc^2((f - f_obs) / R_s), R_s the symbol rate. Symbols: BPSK {+-1}, QPSK {+-1 +- j}/sqrt2, 16-QAM {+-1, +-3} +- j{+-1, +-3} normalised, plus complex AWGN: r_k = s_k e^{j(2 pi df_err t + phi0)} + n_I + j n_Q, sigma_n = 1 / sqrt(2 SNR_linear).
  2. Broadband propulsion, reactor or natural continuum: Gaussian S(f) = P_rx exp(-(f - f_obs)^2 / (2 sigma_bw^2)); IQ is pure complex Gaussian noise (a featureless circular cloud).
  3. Pulsed radar or pulsar: A(t) = 1 when (t mod T_PRI) < pulse width, else 0; T_PRI = 1 / PRF.

## 4. Emitter presets
| id | category | label | centre Hz | bandwidth Hz | tx dBm | distance m | radial v m/s | accel m/s2 | modulation | temporal behaviour | visual signature |
|---|---|---|---|---|---|---|---|---|---|---|---|
| pulsar_psr_b1919 | NATURAL | Millisecond pulsar | 1,420,405,751 | 450,000 | 95 | 3.086e19 | -12,000 | | NONE_GAUSSIAN | PULSED, PRF 31.5 Hz, width 2 ms | Wide noisy bump; perfectly periodic horizontal ticks in Waterfall; Gaussian bell pulse in Zero-Span; circular noise cloud in IQ |
| solar_type3_burst | NATURAL | Type III solar radio burst | 1,421,000,000 | 800,000 | 110 | 1.496e11 | 0 | | NONE_GAUSSIAN | CHIRP_SWEEP, drift -180,000 Hz/s, repeat every 12 s | Fast downward-sweeping broadband diagonal streak in Waterfall; diffuse background cloud in Persistence |
| nav_relay_sat | SATELLITE | Orbital telemetry and nav relay | 1,420,800,000 | 25,000 | 42 | 4.2e7 | 3,400 | -12.5 | QPSK | CONTINUOUS | Razor-sharp carrier peak; smooth S-curve Doppler drift in Waterfall; bright red core in Persistence; 4 tight dots in IQ once Doppler-compensated |
| ship_ion_drive | SHIP_PROPULSION | MPD thruster plume | 1,419,800,000 | 1,200,000 | 58 | 8.5e7 | 18,500 | | NONE_GAUSSIAN | THROTTLE_MODULATED, duty 0.85 | Broadband elevated noise-floor hump; thick smeared band in Waterfall and Persistence; chaotic swirl in IQ |
| ship_fcr_radar | SHIP_SENSOR | X-band phased-array tracking radar (downconverted) | 1,421,350,000 | 150,000 | 78 | 8.5e7 | 18,500 | | CHIRP_PULSE | PULSED, PRF 1200 Hz, width 15 us | High-power narrow spike; rapid vertical dashes in Waterfall; sharp square pulses in Zero-Span (high PRF = target lock) |
| stealth_burst_comms | INFORMATION_TX | Covert burst / FHSS data dump | 1,421,000,000 | 60,000 | 46 | 6.0e7 | -4,200 | | 16QAM | FHSS_BURST, hop channels NOT RECEIVED, burst 0.15 s every 3.5 s | Hidden inside the solar burst in the swept trace; faint cyan/green ghost dots in Persistence; 16-point grid in IQ during burst windows |

## 5. Operator workflow (four-stage deduction funnel)
1. **Detect (spectrum trace).** Max Hold catches bursts; Average pulls weak carriers from the noise; place a frequency marker on an anomaly.
2. **Track kinematics (waterfall).** Watch the slope over 10+ s: zero = stationary; linear = constant radial velocity; curved S = orbital pass or accelerating burn; stair-steps = frequency hopping.
3. **De-clutter (persistence).** Tune onto broadband natural interference or thruster plumes; look for sharp high-contrast dots or dual-level outlines inside the diffuse cloud to spot ships masking their emissions.
4. **Classify intent (zero-span and IQ).** Tune to the emitter and adjust Doppler offset and drift until the IQ constellation stops spinning. 2 or 4 clean points (BPSK/QPSK) = automated telemetry, nav buoy or distress beacon. 16 or 64 grid points (QAM) = high-throughput encrypted data or reconnaissance upload. No IQ lock plus square zero-span pulses = active radar (low PRF = wide-area search; high or escalating PRF = fire-control lock). No IQ lock plus Gaussian zero-span envelope plus periodic PRI = natural pulsar.

## 6. Implementation requirements (as given)
- Loop: `requestAnimationFrame` at 30-60 FPS; update emitter positions and velocities; compute spectral power bins (N = 512 or 1024); update Waterfall and Persistence buffers together; generate IQ samples for the tuned frequency.
- Controls: centre frequency (MHz) and span (MHz); RBW (affects floor and sweep speed); trace modes Live / Max Hold / Average; Doppler compensation (kHz) and drift rate (Hz/s), which stabilise the IQ constellation; per-preset on/off toggles to test signal-under-signal masking; a classification submission panel (tag a marker with emitter category, modulation and threat/intent for score and feedback).

## How it connects to the game (Claude's note, not Dave's)
This is the EM section of the sensors station: category "em" in `visibility_tiers.md` and stages 2-4 in `triage-and-classify-flow.md` get a face here. Thruster plume = a ship's drive burn (a course change shows up as a throttle-modulated hump); radar PRF escalation = a fire-control lock warning; burst comms = the covert emitter a stealth ship can leak under natural noise.
