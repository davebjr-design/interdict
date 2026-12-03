# CIC optical sensor suite: science, operator manual and implementation guide (saved 2026-12-02, from Dave)

Source: Dave's "CIC Optical Sensor Suite" guide. Complete as received. Companion to `em-spectrum-sim-spec.md` and `thermal-ir-sim-spec.md`; how all three are used in the game is in `science-station.md`.

Premise: optical sensing is **passive** (unlike radar, it does not reveal us). At long range targets collapse to single pixels of light; the work is extracting position, brightness, colour and motion from those pixels to classify asteroids, satellites, ships, missiles and stations. Simulate the physics rather than revealing labels at a fixed distance.

## 1. Science and simulation maths

### 1.1 Diffraction limit and imaging regimes
Rayleigh criterion: theta ≈ 1.22 lambda / D (theta in radians; lambda in metres, e.g. 0.55e-6 visible green, 10e-6 LWIR; D = aperture in metres). Spatial resolution at distance d: R_s = theta * d.

Regimes for a target of size L:
- **Resolved silhouette** (R_s < 0.1 L): an actual pixelated shape.
- **Coarse blob** (0.1 L <= R_s < 0.5 L): an elongated smudge; orientation barely discernible.
- **Unresolved point source** (R_s >= 0.5 L): an Airy disk. Visual identification is impossible; use photometry, spectroscopy and astrometry.

### 1.2 Photometry (reflected sunlight)
F_vis ∝ A * alpha * Phi(beta) / (d_sun^2 * d_obs^2). A = cross-section facing the sensor (m2); alpha = albedo 0-1; Phi(beta) = phase function of the Sun-target-observer angle (Lambertian sphere vs sharp specular glint from a flat panel).

### 1.3 Thermal infrared (self-emission)
Stefan-Boltzmann: P = epsilon * sigma * A * T^4 (epsilon: matte radiators about 0.9, polished gold foil about 0.05; sigma = 5.67e-8 W m^-2 K^-4). Wien: lambda_peak = 2.898e-3 m K / T.
- Cold asteroid or hull (250 K): about 11.6 um (LWIR).
- Ship radiators (600 K): about 4.8 um (MWIR).
- Missile or thruster plume (2500 K): about 1.16 um (near-IR / visible).

### 1.4 Signal-to-noise ratio
SNR = S t_exp / sqrt(S t_exp + B t_exp + N_read^2). S = target photon rate; B = background sky plus thermal dark rate; t_exp = exposure; N_read = read noise (electrons).
Gameplay hook: longer exposure reveals fainter targets, but fast movers (missiles) smear into streaks unless the operator switches to **Rate-Track mode**.

## 2. Target classification matrix
| Class | Astrometry (motion, residuals) | Photometry (light curve) | Spectroscopy and thermal |
|---|---|---|---|
| **Asteroid** | Purely ballistic; zero residuals (matches a Keplerian orbit) | Smooth slow sinusoid (tumbling rock, minutes to hours); low albedo 0.05-0.25 | Broad flat silicate/carbon reflection; cold peak about 200-300 K (LWIR) |
| **Satellite** | Ballistic, occasional tiny station-keeping micro-burns | Rapid sharp periodic **specular glints** (flat arrays and dishes) | Strong silicon (solar cell) and gold/aluminium (MLI foil) reflection; warm bus about 300 K |
| **Space station** | Fixed orbital elements; very bright; resolves to a silhouette at longer range because L is large | Complex steady multi-harmonic curve (rotating ring plus static spires) | Mixed metallic/solar spectrum; massive steady MWIR/LWIR radiator signature 400-600 K |
| **Spaceship** | Ballistic while coasting; **sudden residual spikes** during course corrections or braking burns | Irregular glints depending on attitude; artificially stabilised (no chaotic tumble unless crippled) | Metallic hull plus distinct **radiator band** 500-800 K; transient emission lines during RCS or main-drive burns |
| **Missile** | High angular velocity; **continuous non-ballistic acceleration** (residuals diverge fast) | Dim or invisible in visible light when coasting; blinding point source when boosting | Intense **SWIR/visible spike** 2000-3500 K with sharp chemical/plasma lines; vanishes at burnout |

## 3. The three screens and operator manual
Selecting a contact on Screen 1 pipes its data to Screens 2 and 3.

### Screen 1: Focal plane and astrometric survey ("The Eye")
Purpose: detection, tracking, orbit and manoeuvre analysis.
- Layout: main viewport (70 percent), inverted monochrome focal plane (black stars and targets on light grey; the eye finds faint contrast better inverted) with a logarithmic stretch. Bottom strip (30 percent): astrometric residual plot (arcseconds of deviation from the predicted ballistic path over time).
- Controls: `Track Mode` Sidereal (stars are dots, movers streak) vs Rate-Track (locked contact is a dot, stars streak); `Blink Comparator` (flips between now and T-10 s so movers jump out); `Exposure / Band` (t_exp and filter: Visible, SWIR, LWIR).
- Procedure: (1) wide-field LWIR survey in Sidereal with Blink to spot warm movers against the static starfield; (2) designate a contact and switch to Rate-Track to stack light and raise SNR; (3) watch the residual plot: flat at 0 arcsec = unpowered coast (asteroid, dead hulk or stealth coasting ship); curving divergence = active thrust (ship manoeuvre or incoming missile).

### Screen 2: Photometry and light-curve analyser ("The Pulse")
Purpose: spin rate, tumbling and physical geometry of unresolved point sources.
- Layout: top (60 percent) scrolling brightness vs time (apparent magnitude or photon flux); bottom (40 percent) periodogram (FFT) of dominant rotation frequencies.
- Controls: `Integration Window` (1 s, 10 s, 60 s); `Phase-Fold` (wraps the light curve over the dominant period to show the repeating shape signature).
- Procedure: (1) sharp narrow spikes are specular glints from flat artificial surfaces; natural rocks do not produce razor-sharp glints; (2) periodogram: one clean peak = controlled spin stabilisation (station or satellite); several chaotic peaks = tumbling wreck or irregular asteroid; (3) flat line with no periodicity suggests a 3-axis stabilised spacecraft holding its nose on you.

### Screen 3: Spectrometer and thermal waterfall ("The Fingerprint")
Purpose: surface materials, heat rejection and propulsion chemistry.
- Layout: top (55 percent) 1D spectrum, intensity vs wavelength from 0.4 um to 15 um, with toggleable reference overlays (silicate rock, solar silicon, gold foil, hydrazine/fusion plume, blackbody curves); bottom (45 percent) spectral waterfall (X = wavelength, Y = time scrolling down, colour = intensity).
- Controls: `Overlay Templates` (snap known material curves on the live graph); `Blackbody Fit` (fits T in kelvin to the IR hump).
- Procedure: (1) Blackbody Fit the IR hump: below 300 K is likely natural or powered down; a 500-800 K hump = active shipboard radiators; (2) watch the waterfall for sudden horizontal bright flashes in Visible/SWIR: RCS or main-drive ignitions; (3) compare sharp emission lines with the database to identify the drive type (chemical missile vs ion/fusion warship).

## 4. Implementation guide (reference TypeScript, as given)

### 4.1 Data structures
```typescript
export type TargetClass = 'ASTEROID' | 'SATELLITE' | 'SHIP' | 'MISSILE' | 'STATION';

export interface OpticalTarget {
  id: string;
  trueClass: TargetClass;
  position: [number, number, number]; // meters
  velocity: [number, number, number]; // m/s
  acceleration: [number, number, number]; // m/s^2 (thrust)

  // Physical & Optical Properties
  sizeMeters: number;       // Characteristic length L
  albedo: number;           // 0.0 to 1.0
  specularFactor: number;   // 0.0 (matte rock) to 1.0 (flat mirrors/panels)
  spinRateHz: number;       // Rotation frequency
  temperatureK: number;     // Hull/radiator equilibrium temp
  emissivity: number;       // 0.0 to 1.0
  isThrusting: boolean;
  plumeTempK: number;       // e.g., 2800K for chemical missile
}

export interface SensorConfig {
  apertureMeters: number;   // e.g., 1.5m shipboard telescope
  wavelengthMicrons: number;// 0.55 (Vis), 1.5 (SWIR), 10.0 (LWIR)
  exposureSeconds: number;  // Integration time
  readNoise: number;        // Electrons
  backgroundRate: number;   // Photons/sec sky glow
}
```

### 4.2 Physics and resolution calculator
```typescript
const STEFAN_BOLTZMANN = 5.670374419e-8;
const WIEN_CONSTANT = 2.897771955e-3;

export interface OpticalReading {
  distanceMeters: number;
  spatialResolutionMeters: number;
  regime: 'RESOLVED' | 'BLOB' | 'POINT_SOURCE';
  apparentFlux: number;
  snr: number;
  peakWavelengthMicrons: number;
  isManeuvering: boolean;
}

export function evaluateTargetOptics(
  target: OpticalTarget,
  observerPos: [number, number, number],
  sensor: SensorConfig,
  simTimeSec: number
): OpticalReading {
  const dx = target.position[0] - observerPos[0];
  const dy = target.position[1] - observerPos[1];
  const dz = target.position[2] - observerPos[2];
  const dist = Math.max(1, Math.hypot(dx, dy, dz));

  // 1. Diffraction Limit & Regime
  const lambdaMeters = sensor.wavelengthMicrons * 1e-6;
  const angularResRad = 1.22 * (lambdaMeters / sensor.apertureMeters);
  const spatialRes = angularResRad * dist;

  let regime: 'RESOLVED' | 'BLOB' | 'POINT_SOURCE' = 'POINT_SOURCE';
  if (spatialRes < target.sizeMeters * 0.1) regime = 'RESOLVED';
  else if (spatialRes < target.sizeMeters * 0.5) regime = 'BLOB';

  // 2. Photometric Flux (Reflected + Spin Glint + Thermal)
  const area = Math.PI * Math.pow(target.sizeMeters / 2, 2);
  const spinPhase = 2 * Math.PI * target.spinRateHz * simTimeSec;

  // Sharp glint for artificial flat surfaces, smooth sine for rocks
  const glint = target.specularFactor * Math.pow(Math.max(0, Math.cos(spinPhase)), 16);
  const diffuse = target.albedo * (0.7 + 0.3 * Math.sin(spinPhase));

  // Simplified visible vs thermal weighting
  const isThermalBand = sensor.wavelengthMicrons > 3.0;
  let signalRate = 0;

  if (!isThermalBand) {
    // Visible / SWIR: reflected sunlight + active thruster plume
    const solarConstantScale = 1e14; // Tuned for game scale
    signalRate = (area * (diffuse + glint * 5.0) * solarConstantScale) / (dist * dist);
    if (target.isThrusting) {
      signalRate += (1e16) / (dist * dist); // Plumes are blinding in SWIR/Vis
    }
  } else {
    // LWIR / MWIR: Stefan-Boltzmann thermal emission
    const temp = target.isThrusting ? Math.max(target.temperatureK, target.plumeTempK * 0.5) : target.temperatureK;
    const radiatedPower = target.emissivity * STEFAN_BOLTZMANN * area * Math.pow(temp, 4);
    signalRate = (radiatedPower * 1e8) / (dist * dist);
  }

  // 3. Signal-to-Noise Ratio (SNR)
  const t = sensor.exposureSeconds;
  const totalSignal = signalRate * t;
  const noise = Math.sqrt(totalSignal + sensor.backgroundRate * t + Math.pow(sensor.readNoise, 2));
  const snr = totalSignal / Math.max(1e-6, noise);

  // 4. Thermal Peak (Wien's Law)
  const effectiveTemp = target.isThrusting ? target.plumeTempK : target.temperatureK;
  const peakMicrons = (WIEN_CONSTANT / effectiveTemp) * 1e6;

  // 5. Astrometric Residual Flag (Maneuvering)
  const accelMag = Math.hypot(...target.acceleration);
  const isManeuvering = accelMag > 0.01; // > 1 cm/s^2 detectable over time

  return {
    distanceMeters: dist,
    spatialResolutionMeters: spatialRes,
    regime,
    apparentFlux: signalRate,
    snr,
    peakWavelengthMicrons: peakMicrons,
    isManeuvering
  };
}
```

### 4.3 Rendering and UI tips
- **Screen 1 (focal plane):** render targets as 2D Gaussian/Airy sprites with radius proportional to `spatialResolutionMeters`. Post-process: Poisson shot noise (scaled inversely to `exposureSeconds`), logarithmic tone-map `log(1 + pixel * gain)`, then invert (`1.0 - value`) for the operator monochrome look.
- **Screen 2 (light curve and FFT):** ring buffer of the last 256 `apparentFlux` samples (Gaussian noise scaled by `1 / snr` added to each). Run a light 1D FFT on the buffer every 0.5 s for the periodogram.
- **Screen 3 (spectrometer and waterfall):** a 64-bin array from 0.4 um to 15 um, filled with a simplified Planck curve centred on `peakWavelengthMicrons`, plus narrow Gaussian spikes at specific bins when `target.isThrusting`. For the waterfall, write the 64 bins as one row into a scrolling 2D texture (ring-buffered canvas).

## How it connects to the game (Claude's notes, not Dave's)
- Overlap with the thermal spec: this guide's LWIR band, blackbody fit and plume lines duplicate parts of `thermal-ir-sim-spec.md`. Proposed split: optical owns visible/SWIR reflected light, astrometry (residuals), light curves and resolved silhouettes; thermal owns MWIR/LWIR radiometry, dual-band temperature and size. One shared target model feeds both.
- The **astrometric residual plot** is the direct instrument for "a course change gives a ship away" in `triage-and-classify-flow.md`: flat = drifting, divergence = burn. It also yields the bearing and velocity a firing solution needs.
- The three **imaging regimes** give a natural range ladder: point source (classify by physics), blob, resolved silhouette (visual ID).
- The engine is 2D; the 3D vectors in the reference code reduce to x, y with z = 0.
