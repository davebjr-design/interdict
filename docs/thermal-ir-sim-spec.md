# Thermal / infrared detection simulation: full spec (saved 2026-12-01, from Dave)

Source: Dave's "Space-domain infrared / thermal detection simulator" spec for the thermal section of the sensors station. The uploaded file had damaged LaTeX escapes (`\t`, `\f`, `\a` turned into control characters); the formulas below are restored. Nothing appeared to be missing. Companion to `em-spectrum-sim-spec.md`.

## 1. Objective
An infrared search and track (IRST) plus radiometric spectrometer. Four synchronized screens driven by one thermodynamic and radiative-transfer engine: detect sub-pixel thermal targets, tell stars and debris from active spacecraft, analyse exhaust chemistry, and solve true target temperature and cross-sectional area. Sensor bands: SWIR 1.0-2.5 um, MWIR 3.0-5.0 um, LWIR 8.0-14.0 um.

## 2. The four screens
- **A. Radiometric focal plane view (spatial heatmap).** X = azimuth (mrad), Y = elevation (mrad), pixel = band-integrated radiance (W sr^-1 m^-2) or apparent brightness temperature (K).
  - Palettes: White-Hot, Black-Hot, Ironbow, Arctic.
  - Band filter: LWIR (cold or warm hulls and radiators), MWIR (hot plumes, sun-glint), Dual-Band Composite (MWIR red/yellow, LWIR cyan/blue).
  - Unresolved targets (d > D_target / IFOV) render as a 2D Gaussian PSF over a 3x3 or 5x5 kernel, not a single pixel.
  - Track-while-scan reticles: velocity vectors and frame-to-frame correlation boxes on moving point sources.
  - Use: wide-field search against the 2.7 K background, zodiacal dust and starfield; stars (zero proper motion) vs movers.
- **B. Spatial thermal profile (line scan).** X = angular distance along an operator-drawn cursor line (urad or pixels), Y = radiance or apparent temperature. A draggable line across screen A, overlaid with the theoretical PSF curve and the local noise floor (NEdT).
  - Matches the PSF width = unresolved point source (star, asteroid, coasting ship). Asymmetric broadened tail = active plume or expanding debris.
  - On resolved close hulls: temperature drop across radiator fins, reactor housings, sunlit vs shadowed plates.
- **C. Spectral radiance curve (FTIR).** X = wavelength 1-15 um, Y = spectral radiance B_lambda (W sr^-1 m^-2 um^-1).
  - Measured, background-subtracted spectrum of the locked target; dashed Planck blackbody overlay with a temperature slider (100-3500 K) to fit the continuum; subtle molecular markers for H2O (2.7 um), CO2 (4.26 um), CO (4.67 um) and plasma lines.
  - Solid bodies follow smooth Planck curves; chemical rockets show sharp non-thermal spikes at 2.7 and 4.26 um.
  - Dual-band colour temperature: even an unresolved ship's MWIR-to-LWIR ratio gives true surface temperature, and then projected area.
- **D. Temporal radiance / light curve.** X = time (rolling 30-120 s), Y = integrated band flux (W m^-2) or dual-band derived temperature. MWIR flux (amber) and LWIR flux (cyan) together, optional FFT periodogram for rotation period.
  - Tumbling debris, irregular asteroids and spin-stabilised satellites give periodic light curves.
  - MWIR step-spike with little LWIR change = RCS pulse or main-engine ignition; slow exponential LWIR decay after a burn = passive radiator cooling.

## 3. Radiative-transfer engine
- **Planck:** B(lambda, T) = (2 h c^2 / lambda^5) / (exp(h c / (lambda k_B T)) - 1), W sr^-1 m^-3 (multiply by 1e-6 for per-micrometre). h = 6.62607015e-34 J s, c = 2.99792458e8 m/s, k_B = 1.380649e-23 J/K.
- **Wien:** lambda_peak = 2897.77 / T (um). Hull at 280-310 K peaks around 9.5-10.3 um (LWIR); hot reactor radiators at 600-900 K around 3.2-4.8 um (MWIR); thruster nozzles and plumes at 1500-3000 K around 1.0-2.0 um (SWIR/MWIR).
- **Radiant intensity and sensor irradiance** (graybody with emissivity eps(lambda), projected area A_proj, range d):
  1. Band radiance: L_band(T) = integral from lambda1 to lambda2 of eps(lambda) B(lambda, T) d lambda.
  2. Optional plume lines: L_plume(lambda) = sum over i of I_line,i exp(-(lambda - lambda_i)^2 / (2 sigma_line,i^2)).
  3. Inverse square: E_sensor = A_proj L_total / d^2 (W m^-2).
- **Dual-band ratio pyrometry** (sub-pixel target, solid angle A_proj / d^2 below the pixel's): R(T_true) = E_MWIR / E_LWIR = [integral 3-5 um of eps B] / [integral 8-14 um of eps B]. A_proj and d^2 cancel, so inverting R by lookup table gives T_true. With T_true and range d (from radar, parallax or orbital track): A_proj = E_LWIR d^2 / L_LWIR(T_true).
- **Rotational light curve:** omega = 2 pi / P_rot. A_sun(t) = A_0 (1 + delta_a cos(omega t + phi_0)); E_total(t) = [A_sun(t) L_band(T_sun) + A_dark(t) L_band(T_dark)] / d^2 + E_glint(t).
- **Noise and PSF:** per-pixel Gaussian read noise plus photon shot noise (sigma_shot proportional to sqrt(E_pixel)); colder focal plane lowers dark-current noise. PSF(x, y) = (1 / (2 pi sigma_psf^2)) exp(-((x - x0)^2 + (y - y0)^2) / (2 sigma_psf^2)), with sigma_psf about 0.42 (lambda / D_aperture) / IFOV pixels.

## 4. Target presets
| id | category | label | surface K | shadow / plume K | emissivity | area m2 | distance m | ang. velocity mrad/s | rotation s | spectral features | visual signature |
|---|---|---|---|---|---|---|---|---|---|---|---|
| background_star_g2v | NATURAL_CELESTIAL | G-type main sequence star | 5778 | | 0.99 | 1.52e18 | 9.46e16 | [0, 0] | none | none | Stationary point source matching the PSF; extreme SWIR/MWIR peak; flat light curve |
| tumbling_asteroid_c_type | NATURAL_ASTEROID | Carbonaceous near-space asteroid | 245 | shadow 140 | 0.92 | 45,000 | 1.2e8 | [0.04, -0.01] | 18.5 | none | LWIR-only point source; smooth 245 K Planck curve; slow sinusoidal light curve |
| stealth_coasting_corvette | SPACECRAFT_STEALTH | Low-observable coasting hull (heat-sink mode) | 185 | | 0.15 | 320 | 4.5e7 | [-0.12, 0.05] | none | none | Barely above the noise floor in LWIR; invisible in MWIR; sharp PSF point; flat light curve until heat sinks saturate |
| active_chem_burn_frigate | SPACECRAFT_PROPULSION | Bipropellant thruster burn and hot radiators | 680 | plume 2200 | 0.85 | 850 | 9.0e7 | [0.22, 0.08] | none | H2O 2.7 um (rel. 2.4, width 0.18); CO2 4.26 um (rel. 3.8, width 0.22) | Blinding MWIR bloom; asymmetric broadened tail in line scan; sharp 2.7 and 4.26 um spikes; step-function jump in light curve |
| spin_stabilized_recon_sat | SATELLITE | Spin-stabilised comms / recon satellite | 315 | shadow 210 | 0.65 | 18 | 3.6e7 | [0.35, -0.02] | 6.0 | none | Fast linear track across the focal plane; crisp 315 K Planck curve; rapid regular 6 s sinusoidal modulation |
| spent_booster_debris | DEBRIS | Tumbling cryogenic upper stage | 260 | shadow 165 | 0.45 | 42 | 5.2e7 | [0.18, 0.14] | 9.2 | none | Moving LWIR dot; chaotic double-peaked tumbling light curve with periodic specular MWIR glints |

## 5. Operator workflow (four-step thermal deduction funnel)
1. **Detect and separate stars from movers (focal plane).** Toggle LWIR (cold or stealth hulls) and MWIR (hot engines); use frame integration and track correlation to highlight targets with non-zero angular velocity against the fixed starfield.
2. **Check spatial morphology (line scan).** Drag the cursor across a target and compare with the dashed PSF overlay: matches = unresolved point source (distant ship, satellite, star, asteroid); broadened or asymmetric tail = active plume, venting gas or a close resolved hull.
3. **Composition and true temperature (spectral curve).** Lock the spectrometer on the target box and fit the Planck slider to the continuum. Smooth curve peaking at 9-12 um (250-320 K) = passive hull, radiator or asteroid. Sharp spikes at 2.7 um (H2O) and 4.26 um (CO2) = chemical burn; identify propellant. Read the dual-band output for T_true and A_proj to tell a small hot decoy from a large warm warship.
4. **Attitude and intent (light curve).** Watch MWIR and LWIR flux for 15-30 s: periodic sine or sawtooth = tumbling debris or spin-stabilised satellite (measure P_rot); flat steady trace = three-axis stabilised active spacecraft; sudden MWIR step-spike = main-engine ignition or RCS burn.

## 6. Implementation requirements (as given)
- Loop: `requestAnimationFrame` at 30-60 FPS updating target positions, rotational phases, thermal states (thruster burn toggles, heat-sink saturation), the focal-plane pixel buffer and the rolling light-curve history.
- Controls: band filter (LWIR 8-14 um, MWIR 3-5 um, SWIR 1-2.5 um, Dual-Band Composite); colour palette (White-Hot, Black-Hot, Ironbow, Arctic); gain and level (span and centre temperature K) to pull low-observable hulls out of the noise; sensor cryo-cooling and integration time (sets the NEdT noise floor); Planck reference slider 100-3500 K on screen C; a target lock and classification panel showing solved T_true and A_proj and letting the operator classify the target category and propulsion state.

## How it connects to the game (Claude's note, not Dave's)
This is the thermal section of the sensors station: the "thermal" category in `visibility_tiers.md`. The stealth corvette preset (185 K, emissivity 0.15, "flat until heat sinks saturate") is exactly the game's heat-sink model made visible: a ship with a full sink can no longer hide in LWIR. A burn is an MWIR step-spike, which is the jump from stage 1 to 2 in `triage-and-classify-flow.md`. Dual-band ratio gives size, which helps tell decoys from warships during classify.
