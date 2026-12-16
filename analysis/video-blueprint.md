# Video Blueprint — How You Invented Electricity

> **Spec:** `studio2d-blueprint/1.0` · **Project:** `how-you-invented-electricity` · **Duration:** `69.53s` · **Format:** `1080x1920 @ 30fps (9:16)`

## A. Metadata

```yaml blueprint:metadata
blueprintVersion: "1.0"
projectName: how-you-invented-electricity
title: How You Invented Electricity
sourceVideo: How_You_Invented_Electricity_4cd85ad4.mp4
durationSec: 69.53
width: 1080
height: 1920
fps: 30
aspectRatio: 9:16
audio:
  sampleRate: 44100
  channels: 2
  hasVoiceOver: true
  hasBackgroundMusic: true
  hasSfx: true
  extractedAudioPath: /analysis/reference-audio.wav
```

## B. Global Style

```yaml blueprint:global_style
artStyle: 2.5D warm miniature diorama room with white-outlined 2D cartoon cutout characters and selective bloom
theme: warm-diorama
colorPalette:
  - "#7C4B24"
  - "#FFB703"
  - "#38BDF8"
  - "#1E4C9A"
  - "#0A1026"
characterStyle: bean-cartoon-sticker
backgroundStyle: 3d-cutaway-diorama
lighting: warm-tungsten-key-cool-moonlit-rim
consistencyRules:
  - All 2D characters wear thick black outlines surrounded by crisp white paper-sticker outlines
  - Warm wooden planks, vintage striped wallpaper, and glowing emissive props create strong
    foreground-background contrast
  - Centered uppercase bold white subtitles with heavy black stroke stay in the lower 20% safe zone
```

## C. Asset Manifest

```yaml blueprint:asset_manifest
characters:
  - id: char-inventor
    kind: character
    label: The Inventor (2D Cutout Sticker)
    source: procedural://character/bean-cartoon
    required: true
    provenance: observed
  - id: char-cat
    kind: character
    label: Workshop Grey Cat (2D Cutout Sticker)
    source: procedural://character/cat-cartoon
    required: true
    provenance: observed
  - id: char-royal-guard
    kind: character
    label: British Royal Guard (Bearskin Cutout)
    source: procedural://character/royal-guard
    required: true
    provenance: observed
  - id: char-president
    kind: character
    label: Startled President Cutout
    source: procedural://character/bean-cartoon
    required: true
    provenance: observed
  - id: char-first-lady
    kind: character
    label: First Lady Cutout
    source: procedural://character/bean-cartoon
    required: true
    provenance: observed
backgrounds:
  - id: bg-workshop-room
    kind: background
    label: Warm Oak Workshop Diorama
    source: procedural://layout/diorama-room
    required: true
    provenance: observed
  - id: bg-palace-hall
    kind: background
    label: 1746 Royal Palace Hall
    source: procedural://layout/palace-hall
    required: true
    provenance: observed
  - id: bg-flyout-village
    kind: background
    label: Cutaway Room & Night Village Flyout
    source: procedural://layout/flyout-world
    required: true
    provenance: observed
  - id: bg-power-street
    kind: background
    label: Moonlit Street & Power Grid
    source: procedural://layout/power-street
    required: true
    provenance: observed
  - id: bg-royal-bedroom
    kind: background
    label: Royal Magenta Bedroom
    source: procedural://layout/royal-bedroom
    required: true
    provenance: observed
  - id: bg-dresser-closeup
    kind: background
    label: Moonlit Dresser Finale Showcase
    source: procedural://layout/dresser-closeup
    required: true
    provenance: observed
props:
  - id: prop-rug
    kind: prop
    label: Red & Gold Geometric Floor Rug
    source: procedural://prop/rug
    required: true
    provenance: observed
  - id: prop-dresser
    kind: prop
    label: Oak Wooden Dresser
    source: procedural://prop/dresser
    required: true
    provenance: observed
  - id: prop-workbench
    kind: prop
    label: Workshop Wooden Workbench
    source: procedural://prop/workbench
    required: true
    provenance: observed
  - id: prop-amber-stone
    kind: prop
    label: Glowing Amber Stone
    source: procedural://prop/amber-stone
    required: true
    provenance: observed
  - id: prop-sulfur-globe
    kind: prop
    label: Spinning Sulfur Ball Machine
    source: procedural://prop/sulfur-globe
    required: true
    provenance: observed
  - id: prop-leyden-jar
    kind: prop
    label: Glowing Cyan Leyden Jar
    source: procedural://prop/leyden-jar
    required: true
    provenance: observed
  - id: prop-pedestal
    kind: prop
    label: Royal Brass Pedestal
    source: procedural://prop/pedestal
    required: true
    provenance: observed
  - id: prop-voltaic-pile
    kind: prop
    label: Copper-Zinc Voltaic Pile Battery
    source: procedural://prop/voltaic-pile
    required: true
    provenance: observed
  - id: prop-copper-spool
    kind: prop
    label: Copper Wire Coil
    source: procedural://prop/copper-spool
    required: true
    provenance: observed
  - id: prop-magnet-generator
    kind: prop
    label: Hand-Crank Magnet Coil Generator
    source: procedural://prop/magnet-generator
    required: true
    provenance: observed
  - id: prop-steam-engine
    kind: prop
    label: Brass Flywheel Steam Engine
    source: procedural://prop/steam-engine
    required: true
    provenance: observed
  - id: prop-power-pole
    kind: prop
    label: Wooden Utility Power Pole
    source: procedural://prop/power-pole
    required: true
    provenance: observed
  - id: prop-transformer-box
    kind: prop
    label: Pole-Mounted AC Transformer
    source: procedural://prop/transformer-box
    required: true
    provenance: observed
  - id: prop-picket-fence
    kind: prop
    label: White Wooden Picket Fence
    source: procedural://prop/picket-fence
    required: true
    provenance: observed
  - id: prop-royal-bed
    kind: prop
    label: Quilted Royal Bed
    source: procedural://prop/royal-bed
    required: true
    provenance: observed
  - id: prop-table-lamp
    kind: prop
    label: Warm Glowing Table Lamp
    source: procedural://prop/table-lamp
    required: true
    provenance: observed
  - id: prop-fridge
    kind: prop
    label: Open Retro Refrigerator
    source: procedural://prop/fridge
    required: true
    provenance: observed
  - id: prop-wall-clock
    kind: prop
    label: Round Wall Clock
    source: procedural://prop/wall-clock
    required: true
    provenance: observed
  - id: prop-hanging-bulb
    kind: prop
    label: Wall-Wired Tungsten Bulb
    source: procedural://prop/hanging-bulb
    required: true
    provenance: observed
images: []
audio:
  - id: aud-ref-master
    kind: audio
    label: Extracted Reference Audio Track
    source: /analysis/reference-audio.wav
    required: false
    provenance: observed
fonts:
  - id: font-primary
    kind: font
    label: Be Vietnam Pro ExtraBold
    source: procedural://font/be-vietnam-pro
    required: true
    provenance: inferred
```

## D. Character Definitions

```yaml blueprint:characters
- id: inventor
  name: The Inventor
  assetId: char-inventor
  gender: male
  style: bean-cartoon
  voice: auto
  visualDescription: 2D cutout character with crisp white sticker outline, round beige head, brown hair tufts
    with single top hair antenna, navy-blue coat, brown center apron, and red triangular neckerchief.
  appearance:
    headColor: "#F3C794"
    shirtColor: "#1E4C9A"
    pantsColor: "#1E293B"
    outlineColor: "#111827"
    hat: none
    hatColor: "#DC2626"
    glasses: false
    stickerOutline: true
    scarfColor: "#D62828"
    apronColor: "#8B4A1C"
  defaultPosition:
    - 0
    - 0
    - -0.35
  defaultScale: 1.05
  defaultPose: idle
  expressions:
    - neutral
    - calm
    - happy
    - angry
    - determined
    - surprised
    - electrocuted
    - tired
    - proud
  availableAnimations:
    - kneel-rub
    - crank-turn
    - hair-spike-shock
    - armchair-relax
  provenance: observed
- id: spark-cat
  name: Workshop Cat
  assetId: char-cat
  gender: female
  style: cat-cartoon
  voice: auto
  visualDescription: Cute grey cartoon cat with white sticker outline, yellow eyes, pointed ears, pink nose, and
    frizzed-out spiky electrocuted fur state.
  appearance:
    headColor: "#9CA3AF"
    shirtColor: "#9CA3AF"
    pantsColor: "#6B7280"
    outlineColor: "#111827"
    hat: none
    hatColor: "#9CA3AF"
    glasses: false
    stickerOutline: true
    furColor: "#9CA3AF"
  defaultPosition:
    - -0.65
    - 0.86
    - 0.58
  defaultScale: 0.62
  defaultPose: sit
  expressions:
    - calm
    - neutral
    - surprised
    - electrocuted
    - sleeping
  availableAnimations:
    - sit-idle
    - frizz-shock
    - curled-sleep
    - fence-perch
  provenance: observed
- id: royal-guard
  name: Royal Guard
  assetId: char-royal-guard
  gender: male
  style: royal-guard
  voice: auto
  visualDescription: British Royal Guard cutout with tall black bearskin hat, scarlet red tunic with white
    cross-straps, brass belt buckle, and white sticker outline.
  appearance:
    headColor: "#F3C794"
    shirtColor: "#DC2626"
    pantsColor: "#111827"
    outlineColor: "#111827"
    hat: bearskin
    hatColor: "#18181B"
    glasses: false
    stickerOutline: true
  defaultPosition:
    - 0.4
    - 0
    - -0.2
  defaultScale: 0.96
  defaultPose: guard-stand
  expressions:
    - neutral
    - angry
    - shocked
    - surprised
  availableAnimations:
    - guard-line-jump
    - shock-ripple
  provenance: observed
- id: president
  name: Startled President
  assetId: char-president
  gender: male
  style: bean-cartoon
  voice: auto
  visualDescription: Older cartoon character in white nightshirt sitting startled in a royal bed.
  appearance:
    headColor: "#F6C99E"
    shirtColor: "#E5E7EB"
    pantsColor: "#CBD5E1"
    outlineColor: "#111827"
    hat: none
    hatColor: "#9CA3AF"
    glasses: false
    stickerOutline: true
  defaultPosition:
    - -0.55
    - 0.45
    - -0.25
  defaultScale: 0.85
  defaultPose: bed-rest
  expressions:
    - surprised
    - sweat
    - shocked
  availableAnimations:
    - startle-jump
  provenance: observed
- id: first-lady
  name: First Lady
  assetId: char-first-lady
  gender: female
  style: bean-cartoon
  voice: auto
  visualDescription: Cartoon character in pink nightgown sitting startled in the royal bed.
  appearance:
    headColor: "#F6C99E"
    shirtColor: "#F472B6"
    pantsColor: "#FBCFE8"
    outlineColor: "#111827"
    hat: none
    hatColor: "#92400E"
    glasses: false
    stickerOutline: true
  defaultPosition:
    - 0.55
    - 0.45
    - -0.25
  defaultScale: 0.85
  defaultPose: bed-rest
  expressions:
    - surprised
    - sweat
    - shocked
  availableAnimations:
    - startle-jump
  provenance: observed
```

## E. Scene Definitions

```yaml blueprint:scenes
- id: SC01_1
  title: Amber & Cat Static Spark in Dark Room (Beat 1/3)
  startSec: 0
  endSec: 2.17
  durationSec: 2.17
  layout: diorama-room
  backgroundAssetId: bg-workshop-room
  backgroundPreset: room
  camera:
    preset: push-in
    from: &a1
      - 0
      - 2.7
      - 5.9
    to: &a2
      - 0.1
      - 2.25
      - 4.9
    target: &a3
      - 0
      - 0.85
      - 0.35
    fov: 38
    dof: false
    dofFocusDistance: 5.2
  lighting: &a4
    ambientIntensity: 0.28
    keyIntensity: 1.2
    dimFactor: 0.62
  layers: &a5
    - background
    - rug-floor
    - characters
    - props
    - vfx
    - captions
  characters:
    - actorId: sc01-inventor
      characterId: inventor
      position: &a6
        - -0.35
        - 0
        - 0.15
      scale: 1.05
      facing: right
      pose: kneel
      emotion: calm
      opacity: 1
      layer: 2
    - actorId: sc01-cat
      characterId: spark-cat
      position: &a7
        - 0.55
        - 0.04
        - 0.55
      scale: 0.62
      facing: left
      pose: sit
      emotion: calm
      opacity: 1
      layer: 2
  objects: &a8
    - id: sc01-rug
      assetId: prop-rug
      model: rug
      position:
        - 0
        - 0.015
        - 0.55
      rotation:
        - 0
        - 0
        - 0
      scale: 1
      emissiveIntensity: 0
      spinSpeed: 0
      visible: true
      layer: 0
    - id: sc01-dresser
      assetId: prop-dresser
      model: dresser
      position:
        - -1.1
        - 0
        - -1.65
      rotation:
        - 0
        - 0
        - 0
      scale: 1.05
      emissiveIntensity: 0
      spinSpeed: 0
      visible: true
      layer: 0
    - id: sc01-amber
      assetId: prop-amber-stone
      model: amber-stone
      position:
        - 0.32
        - 0.25
        - 0.72
      rotation:
        - 0.2
        - 0.4
        - 0
      scale: 1.1
      emissiveColor: "#FFA62B"
      emissiveIntensity: 2.6
      spinSpeed: 0
      visible: true
      layer: 2
  vfx: &a9
    - id: sc01-spark
      type: electric-spark
      from:
        - 0.25
        - 0.4
        - 0.75
      to:
        - 0.68
        - 0.82
        - 0.58
      color: "#FFE066"
      startSec: 2.1
      endSec: 5.4
      intensity: 3.6
    - id: sc01-aura
      type: glow-aura
      from:
        - 0.32
        - 0.32
        - 0.72
      to:
        - 0.32
        - 0.32
        - 0.72
      color: "#FF9F1C"
      startSec: 1.8
      endSec: 5.2
      intensity: 2.8
    - id: sc01-smoke
      type: steam-puff
      from:
        - 0.55
        - 0.75
        - 0.55
      to:
        - 0.55
        - 1.5
        - 0.55
      color: "#CBD5E1"
      startSec: 2.4
      endSec: 6.2
      intensity: 1.4
  transition: cut
  transitionDurationSec: 0.15
  provenance: &a10
    timing: observed
    visuals: observed
    camera: observed
    confidence: 0.94
- id: SC01_2
  title: Amber & Cat Static Spark in Dark Room (Beat 2/3)
  startSec: 2.17
  endSec: 4.33
  durationSec: 2.16
  layout: diorama-room
  backgroundAssetId: bg-workshop-room
  backgroundPreset: room
  camera:
    preset: pull-out
    from: *a1
    to: *a2
    target: *a3
    fov: 38
    dof: false
    dofFocusDistance: 5.2
    zoomFrom: 1.08
    zoomTo: 1.24
  lighting: *a4
  layers: *a5
  characters:
    - actorId: sc01-inventor
      characterId: inventor
      position: *a6
      scale: 1.28
      facing: right
      pose: kneel
      emotion: calm
      opacity: 1
      layer: 2
    - actorId: sc01-cat
      characterId: spark-cat
      position: *a7
      scale: 0.76
      facing: left
      pose: sit
      emotion: calm
      opacity: 1
      layer: 2
  objects: *a8
  vfx: *a9
  transition: cut
  transitionDurationSec: 0.15
  provenance: *a10
- id: SC01_3
  title: Amber & Cat Static Spark in Dark Room (Beat 3/3)
  startSec: 4.33
  endSec: 6.5
  durationSec: 2.17
  layout: diorama-room
  backgroundAssetId: bg-workshop-room
  backgroundPreset: room
  camera:
    preset: push-in
    from: *a1
    to: *a2
    target: *a3
    fov: 38
    dof: false
    dofFocusDistance: 5.2
  lighting: *a4
  layers: *a5
  characters:
    - actorId: sc01-inventor
      characterId: inventor
      position: *a6
      scale: 1.05
      facing: right
      pose: kneel
      emotion: calm
      opacity: 1
      layer: 2
    - actorId: sc01-cat
      characterId: spark-cat
      position: *a7
      scale: 0.62
      facing: left
      pose: sit
      emotion: calm
      opacity: 1
      layer: 2
  objects: *a8
  vfx: *a9
  transition: cut
  transitionDurationSec: 0.15
  provenance: *a10
- id: SC02_1
  title: Spinning Sulfur Globe Static Machine (Beat 1/2)
  startSec: 6.5
  endSec: 9.25
  durationSec: 2.75
  layout: diorama-room
  backgroundAssetId: bg-workshop-room
  backgroundPreset: room
  camera:
    preset: shake
    from: &a11
      - 0.05
      - 1.85
      - 4.7
    to: &a12
      - -0.08
      - 1.78
      - 4.15
    target: &a13
      - -0.15
      - 1.15
      - 0.35
    fov: 36
    dof: false
    dofFocusDistance: 4.5
  lighting: &a14
    ambientIntensity: 0.42
    keyIntensity: 1.85
    dimFactor: 0.95
  layers: &a15
    - background
    - workbench
    - characters
    - props
    - vfx
    - captions
  characters:
    - actorId: sc02-inventor
      characterId: inventor
      position: &a16
        - -0.05
        - 0
        - -0.35
      scale: 1.08
      facing: right
      pose: crank
      emotion: determined
      opacity: 1
      layer: 1
  objects: &a17
    - id: sc02-desk
      assetId: prop-workbench
      model: workbench
      position:
        - 0
        - 0
        - 0.55
      rotation:
        - 0
        - 0
        - 0
      scale: 1.02
      emissiveIntensity: 0
      spinSpeed: 0
      visible: true
      layer: 1
    - id: sc02-sulfur
      assetId: prop-sulfur-globe
      model: sulfur-globe
      position:
        - -0.45
        - 0.86
        - 0.68
      rotation:
        - 0
        - 0.08
        - 0
      scale: 1.15
      emissiveColor: "#FFE066"
      emissiveIntensity: 2.8
      spinSpeed: 4.2
      visible: true
      layer: 2
    - id: sc02-bulb
      assetId: prop-hanging-bulb
      model: hanging-bulb
      position:
        - 0.95
        - 2.35
        - -1.85
      rotation:
        - 0
        - 0
        - 0
      scale: 1
      emissiveColor: "#FFE8A3"
      emissiveIntensity: 0.4
      spinSpeed: 0
      visible: true
      layer: 0
  vfx: &a18
    - id: sc02-spark
      type: electric-spark
      from:
        - -0.75
        - 1.38
        - 0.72
      to:
        - -0.18
        - 1.48
        - 0.65
      color: "#FFF3B0"
      startSec: 1.2
      endSec: 4.2
      intensity: 4
    - id: sc02-aura
      type: glow-aura
      from:
        - -0.52
        - 1.32
        - 0.7
      to:
        - -0.52
        - 1.32
        - 0.7
      color: "#FFE066"
      startSec: 1
      endSec: 4.2
      intensity: 3.4
    - id: sc02-particles
      type: particles
      from:
        - -0.55
        - 1.3
        - 0.7
      to:
        - -0.35
        - 1.5
        - 0.7
      color: "#FEF08A"
      startSec: 1.2
      endSec: 4
      intensity: 2.6
  transition: cut
  transitionDurationSec: 0.15
  provenance: &a19
    timing: observed
    visuals: observed
    camera: observed
    confidence: 0.94
- id: SC02_2
  title: Spinning Sulfur Globe Static Machine (Beat 2/2)
  startSec: 9.25
  endSec: 12
  durationSec: 2.75
  layout: diorama-room
  backgroundAssetId: bg-workshop-room
  backgroundPreset: room
  camera:
    preset: pan-right
    from: *a11
    to: *a12
    target: *a13
    fov: 36
    dof: false
    dofFocusDistance: 4.5
    zoomFrom: 1.08
    zoomTo: 1.24
  lighting: *a14
  layers: *a15
  characters:
    - actorId: sc02-inventor
      characterId: inventor
      position: *a16
      scale: 1.32
      facing: right
      pose: crank
      emotion: determined
      opacity: 1
      layer: 1
  objects: *a17
  vfx: *a18
  transition: cut
  transitionDurationSec: 0.15
  provenance: *a19
- id: SC03
  title: Catching Sparks in the Leyden Jar
  startSec: 12
  endSec: 14.5
  durationSec: 2.5
  layout: diorama-room
  backgroundAssetId: bg-workshop-room
  backgroundPreset: room
  camera:
    preset: push-in
    from:
      - 0.05
      - 1.9
      - 4.9
    to:
      - 0
      - 1.82
      - 4.35
    target:
      - 0
      - 1.15
      - 0.35
    fov: 36
    dof: false
    dofFocusDistance: 4.6
  lighting:
    ambientIntensity: 0.38
    keyIntensity: 1.65
    dimFactor: 0.88
  layers:
    - background
    - workbench
    - characters
    - props
    - vfx
    - captions
  characters:
    - actorId: sc03-inventor
      characterId: inventor
      position:
        - 0.22
        - 0
        - -0.35
      scale: 1.05
      facing: left
      pose: talk
      emotion: determined
      opacity: 1
      layer: 1
    - actorId: sc03-cat
      characterId: spark-cat
      position:
        - -0.62
        - 0.86
        - 0.62
      scale: 0.64
      facing: right
      pose: sit
      emotion: calm
      opacity: 1
      layer: 2
  objects:
    - id: sc03-desk
      assetId: prop-workbench
      model: workbench
      position:
        - 0
        - 0
        - 0.55
      rotation:
        - 0
        - 0
        - 0
      scale: 1.02
      emissiveIntensity: 0
      spinSpeed: 0
      visible: true
      layer: 1
    - id: sc03-jar
      assetId: prop-leyden-jar
      model: leyden-jar
      position:
        - -0.05
        - 0.86
        - 0.65
      rotation:
        - 0
        - 0
        - 0
      scale: 1.15
      emissiveColor: "#38BDF8"
      emissiveIntensity: 3.4
      spinSpeed: 0
      visible: true
      layer: 2
    - id: sc03-sulfur
      assetId: prop-sulfur-globe
      model: sulfur-globe
      position:
        - 0.75
        - 0.86
        - 0.58
      rotation:
        - 0
        - -0.25
        - 0
      scale: 0.9
      emissiveColor: "#FFE066"
      emissiveIntensity: 1.2
      spinSpeed: 2
      visible: true
      layer: 2
    - id: sc03-clock
      assetId: prop-wall-clock
      model: wall-clock
      position:
        - 0.85
        - 2.75
        - -2.42
      rotation:
        - 0
        - 0
        - 0
      scale: 0.9
      emissiveIntensity: 0
      spinSpeed: 0
      visible: true
      layer: 0
  vfx:
    - id: sc03-spark
      type: electric-spark
      from:
        - 0.45
        - 1.32
        - 0.62
      to:
        - -0.05
        - 1.48
        - 0.65
      color: "#7DD3FC"
      startSec: 0.6
      endSec: 2.5
      intensity: 3.8
    - id: sc03-aura
      type: glow-aura
      from:
        - -0.05
        - 1.18
        - 0.65
      to:
        - -0.05
        - 1.18
        - 0.65
      color: "#38BDF8"
      startSec: 0.8
      endSec: 2.5
      intensity: 3.5
  transition: crossfade
  transitionDurationSec: 0.25
  provenance:
    timing: observed
    visuals: observed
    camera: observed
    confidence: 0.94
- id: SC04_1
  title: 1746 Palace Experiment — 180 Royal Guards (Beat 1/2)
  startSec: 14.5
  endSec: 17.25
  durationSec: 2.75
  layout: palace-hall
  backgroundAssetId: bg-palace-hall
  backgroundPreset: palace
  camera:
    preset: crane-out
    from: &a20
      - 0.35
      - 2.15
      - 4.6
    to: &a21
      - 2.85
      - 3.35
      - 7.6
    target: &a22
      - -0.1
      - 1.1
      - 0.2
    targetTo: &a23
      - 0.6
      - 1
      - -0.4
    fov: 40
    dof: false
    dofFocusDistance: 6.2
  lighting: &a24
    ambientIntensity: 0.55
    keyIntensity: 2.1
    keyColor: "#FFE4A3"
    dimFactor: 1.05
  layers: &a25
    - palace-architecture
    - red-carpet
    - pedestal
    - guards-line
    - vfx
    - captions
  characters:
    - actorId: sc04-guard-1
      characterId: royal-guard
      position: &a26
        - -0.45
        - 0
        - -0.3
      scale: 0.95
      facing: left
      pose: guard-stand
      emotion: neutral
      opacity: 1
      layer: 2
    - actorId: sc04-guard-2
      characterId: royal-guard
      position: &a27
        - 0.45
        - 0
        - -0.15
      scale: 0.95
      facing: left
      pose: guard-stand
      emotion: angry
      opacity: 1
      layer: 2
    - actorId: sc04-guard-3
      characterId: royal-guard
      position: &a28
        - 1.35
        - 0
        - 0.05
      scale: 0.95
      facing: left
      pose: guard-stand
      emotion: angry
      opacity: 1
      layer: 2
    - actorId: sc04-guard-4
      characterId: royal-guard
      position: &a29
        - 2.25
        - 0
        - 0.25
      scale: 0.95
      facing: left
      pose: guard-stand
      emotion: angry
      opacity: 1
      layer: 2
    - actorId: sc04-cat
      characterId: spark-cat
      position: &a30
        - 2.9
        - 0.04
        - 0.52
      scale: 0.52
      facing: left
      pose: sit
      emotion: surprised
      opacity: 1
      layer: 2
  objects: &a31
    - id: sc04-pedestal
      assetId: prop-pedestal
      model: pedestal
      position:
        - -1.25
        - 0
        - -0.2
      rotation:
        - 0
        - 0
        - 0
      scale: 1
      emissiveIntensity: 0
      spinSpeed: 0
      visible: true
      layer: 1
    - id: sc04-jar
      assetId: prop-leyden-jar
      model: leyden-jar
      position:
        - -1.25
        - 0.78
        - -0.2
      rotation:
        - 0
        - 0
        - 0
      scale: 1.25
      emissiveColor: "#38BDF8"
      emissiveIntensity: 4.2
      spinSpeed: 0
      visible: true
      layer: 2
  vfx: &a32
    - id: sc04-chain-spark
      type: electric-spark
      from:
        - -1.25
        - 1.35
        - -0.2
      to:
        - 2.6
        - 1.25
        - 0.35
      color: "#7DD3FC"
      startSec: 1.2
      endSec: 5.2
      intensity: 4.2
    - id: sc04-jar-aura
      type: glow-aura
      from:
        - -1.25
        - 1.15
        - -0.2
      to:
        - -1.25
        - 1.15
        - -0.2
      color: "#38BDF8"
      startSec: 0
      endSec: 5.5
      intensity: 3.6
    - id: sc04-flash
      type: shock-flash
      from:
        - 0.6
        - 1.2
        - 0.1
      to:
        - 0.6
        - 1.2
        - 0.1
      color: "#E0F2FE"
      startSec: 3.6
      endSec: 4.6
      intensity: 3.2
  transition: crossfade
  transitionDurationSec: 0.35
  provenance: &a33
    timing: observed
    visuals: observed
    camera: observed
    confidence: 0.93
- id: SC04_2
  title: 1746 Palace Experiment — 180 Royal Guards (Beat 2/2)
  startSec: 17.25
  endSec: 20
  durationSec: 2.75
  layout: palace-hall
  backgroundAssetId: bg-palace-hall
  backgroundPreset: palace
  camera:
    preset: push-in
    from: *a20
    to: *a21
    target: *a22
    targetTo: *a23
    fov: 40
    dof: false
    dofFocusDistance: 6.2
    zoomFrom: 1.08
    zoomTo: 1.24
  lighting: *a24
  layers: *a25
  characters:
    - actorId: sc04-guard-1
      characterId: royal-guard
      position: *a26
      scale: 1.16
      facing: left
      pose: guard-stand
      emotion: neutral
      opacity: 1
      layer: 2
    - actorId: sc04-guard-2
      characterId: royal-guard
      position: *a27
      scale: 1.16
      facing: left
      pose: guard-stand
      emotion: angry
      opacity: 1
      layer: 2
    - actorId: sc04-guard-3
      characterId: royal-guard
      position: *a28
      scale: 1.16
      facing: left
      pose: guard-stand
      emotion: angry
      opacity: 1
      layer: 2
    - actorId: sc04-guard-4
      characterId: royal-guard
      position: *a29
      scale: 1.16
      facing: left
      pose: guard-stand
      emotion: angry
      opacity: 1
      layer: 2
    - actorId: sc04-cat
      characterId: spark-cat
      position: *a30
      scale: 0.63
      facing: left
      pose: sit
      emotion: surprised
      opacity: 1
      layer: 2
  objects: *a31
  vfx: *a32
  transition: cut
  transitionDurationSec: 0.35
  provenance: *a33
- id: SC05
  title: Leyden Jar Empties in One Snap
  startSec: 20
  endSec: 22.5
  durationSec: 2.5
  layout: diorama-room
  backgroundAssetId: bg-workshop-room
  backgroundPreset: room
  camera:
    preset: shake
    from:
      - 0
      - 1.9
      - 4.8
    to:
      - 0
      - 1.82
      - 4.45
    target:
      - 0
      - 1.12
      - 0.35
    fov: 36
    dof: false
    dofFocusDistance: 4.6
  lighting:
    ambientIntensity: 0.36
    keyIntensity: 1.5
    dimFactor: 0.85
  layers:
    - background
    - workbench
    - characters
    - props
    - vfx
    - captions
  characters:
    - actorId: sc05-inventor
      characterId: inventor
      position:
        - 0.22
        - 0
        - -0.35
      scale: 1.05
      facing: left
      pose: talk
      emotion: calm
      opacity: 1
      layer: 1
    - actorId: sc05-cat
      characterId: spark-cat
      position:
        - -0.58
        - 0.86
        - 0.62
      scale: 0.65
      facing: right
      pose: sit
      emotion: surprised
      opacity: 1
      layer: 2
  objects:
    - id: sc05-desk
      assetId: prop-workbench
      model: workbench
      position:
        - 0
        - 0
        - 0.55
      rotation:
        - 0
        - 0
        - 0
      scale: 1.02
      emissiveIntensity: 0
      spinSpeed: 0
      visible: true
      layer: 1
    - id: sc05-jar
      assetId: prop-leyden-jar
      model: leyden-jar
      position:
        - -0.08
        - 0.86
        - 0.64
      rotation:
        - 0
        - 0
        - 0
      scale: 1.15
      emissiveColor: "#67E8F9"
      emissiveIntensity: 3.8
      spinSpeed: 0
      visible: true
      layer: 2
    - id: sc05-clock
      assetId: prop-wall-clock
      model: wall-clock
      position:
        - 0.85
        - 2.75
        - -2.42
      rotation:
        - 0
        - 0
        - 0
      scale: 0.9
      emissiveIntensity: 0
      spinSpeed: 0
      visible: true
      layer: 0
  vfx:
    - id: sc05-flash
      type: shock-flash
      from:
        - -0.15
        - 1.35
        - 0.65
      to:
        - -0.15
        - 1.35
        - 0.65
      color: "#E0F2FE"
      startSec: 1.1
      endSec: 1.8
      intensity: 4.5
    - id: sc05-spark
      type: electric-spark
      from:
        - -0.1
        - 1.4
        - 0.65
      to:
        - -0.6
        - 1.35
        - 0.62
      color: "#93C5FD"
      startSec: 1
      endSec: 2.3
      intensity: 4
    - id: sc05-smoke
      type: steam-puff
      from:
        - -0.58
        - 1.35
        - 0.62
      to:
        - -0.58
        - 2
        - 0.62
      color: "#CBD5E1"
      startSec: 1.3
      endSec: 2.5
      intensity: 1.6
  transition: crossfade
  transitionDurationSec: 0.3
  provenance:
    timing: observed
    visuals: observed
    camera: observed
    confidence: 0.94
- id: SC06_1
  title: Voltaic Pile — Copper & Zinc Battery (Beat 1/4)
  startSec: 22.5
  endSec: 25.13
  durationSec: 2.63
  layout: diorama-room
  backgroundAssetId: bg-workshop-room
  backgroundPreset: room
  camera:
    preset: zoom-to-prop
    from: &a34
      - 0
      - 1.88
      - 4.75
    to: &a35
      - -0.38
      - 1.45
      - 3.05
    target: &a36
      - -0.15
      - 1.12
      - 0.55
    targetTo: &a37
      - -0.42
      - 1.15
      - 0.62
    fov: 35
    dof: true
    dofFocusDistance: 3.4
  lighting: &a38
    ambientIntensity: 0.4
    keyIntensity: 1.85
    keyColor: "#FFD580"
    dimFactor: 0.95
  layers: &a39
    - background
    - workbench
    - characters
    - props
    - vfx
    - captions
  characters:
    - actorId: sc06-inventor
      characterId: inventor
      position: &a40
        - -0.08
        - 0
        - -0.35
      scale: 1.06
      facing: right
      pose: point
      emotion: determined
      opacity: 1
      layer: 1
  objects: &a41
    - id: sc06-desk
      assetId: prop-workbench
      model: workbench
      position:
        - 0
        - 0
        - 0.55
      rotation:
        - 0
        - 0
        - 0
      scale: 1.02
      emissiveIntensity: 0
      spinSpeed: 0
      visible: true
      layer: 1
    - id: sc06-pile
      assetId: prop-voltaic-pile
      model: voltaic-pile
      position:
        - -0.46
        - 0.86
        - 0.62
      rotation:
        - 0
        - 0.15
        - 0
      scale: 1.18
      emissiveColor: "#FFA62B"
      emissiveIntensity: 2.8
      spinSpeed: 0
      visible: true
      layer: 2
    - id: sc06-jar
      assetId: prop-leyden-jar
      model: leyden-jar
      position:
        - -1.15
        - 0.86
        - 0.55
      rotation:
        - 0
        - 0
        - 0
      scale: 0.85
      emissiveColor: "#38BDF8"
      emissiveIntensity: 0.3
      spinSpeed: 0
      visible: true
      layer: 1
    - id: sc06-spool
      assetId: prop-copper-spool
      model: copper-spool
      position:
        - 0.58
        - 0.86
        - 0.65
      rotation:
        - 0
        - -0.2
        - 0
      scale: 0.72
      emissiveColor: "#FFE066"
      emissiveIntensity: 1.8
      spinSpeed: 0
      visible: true
      layer: 2
  vfx: &a42
    - id: sc06-wire
      type: wire-glow
      from:
        - -0.46
        - 1.52
        - 0.62
      to:
        - 0.58
        - 1.15
        - 0.65
      color: "#FFB703"
      startSec: 5.5
      endSec: 9.2
      intensity: 3.4
    - id: sc06-spark
      type: electric-spark
      from:
        - 0.46
        - 1.16
        - 0.65
      to:
        - 0.68
        - 1.24
        - 0.65
      color: "#FFF3B0"
      startSec: 6.2
      endSec: 9
      intensity: 3.6
    - id: sc06-aura
      type: glow-aura
      from:
        - -0.46
        - 1.22
        - 0.62
      to:
        - -0.46
        - 1.22
        - 0.62
      color: "#FFA62B"
      startSec: 6
      endSec: 9.4
      intensity: 3.2
  transition: cut
  transitionDurationSec: 0.2
  provenance: &a43
    timing: observed
    visuals: observed
    camera: observed
    confidence: 0.94
- id: SC06_2
  title: Voltaic Pile — Copper & Zinc Battery (Beat 2/4)
  startSec: 25.13
  endSec: 27.75
  durationSec: 2.62
  layout: diorama-room
  backgroundAssetId: bg-workshop-room
  backgroundPreset: room
  camera:
    preset: pan-left
    from: *a34
    to: *a35
    target: *a36
    targetTo: *a37
    fov: 35
    dof: true
    dofFocusDistance: 3.4
    zoomFrom: 1.08
    zoomTo: 1.24
  lighting: *a38
  layers: *a39
  characters:
    - actorId: sc06-inventor
      characterId: inventor
      position: *a40
      scale: 1.29
      facing: right
      pose: point
      emotion: determined
      opacity: 1
      layer: 1
  objects: *a41
  vfx: *a42
  transition: cut
  transitionDurationSec: 0.2
  provenance: *a43
- id: SC06_3
  title: Voltaic Pile — Copper & Zinc Battery (Beat 3/4)
  startSec: 27.75
  endSec: 30.38
  durationSec: 2.63
  layout: diorama-room
  backgroundAssetId: bg-workshop-room
  backgroundPreset: room
  camera:
    preset: pan-right
    from: *a34
    to: *a35
    target: *a36
    targetTo: *a37
    fov: 35
    dof: true
    dofFocusDistance: 3.4
  lighting: *a38
  layers: *a39
  characters:
    - actorId: sc06-inventor
      characterId: inventor
      position: *a40
      scale: 1.06
      facing: right
      pose: point
      emotion: determined
      opacity: 1
      layer: 1
  objects: *a41
  vfx: *a42
  transition: cut
  transitionDurationSec: 0.2
  provenance: *a43
- id: SC06_4
  title: Voltaic Pile — Copper & Zinc Battery (Beat 4/4)
  startSec: 30.38
  endSec: 33
  durationSec: 2.62
  layout: diorama-room
  backgroundAssetId: bg-workshop-room
  backgroundPreset: room
  camera:
    preset: pan-left
    from: *a34
    to: *a35
    target: *a36
    targetTo: *a37
    fov: 35
    dof: true
    dofFocusDistance: 3.4
    zoomFrom: 1.08
    zoomTo: 1.24
  lighting: *a38
  layers: *a39
  characters:
    - actorId: sc06-inventor
      characterId: inventor
      position: *a40
      scale: 1.29
      facing: right
      pose: point
      emotion: determined
      opacity: 1
      layer: 1
  objects: *a41
  vfx: *a42
  transition: cut
  transitionDurationSec: 0.2
  provenance: *a43
- id: SC07_1
  title: Hand-Crank Magnet & Coil Generator (Beat 1/4)
  startSec: 33
  endSec: 35.38
  durationSec: 2.38
  layout: diorama-room
  backgroundAssetId: bg-workshop-room
  backgroundPreset: room
  camera:
    preset: push-in
    from: &a44
      - 0.05
      - 1.92
      - 4.95
    to: &a45
      - -0.05
      - 1.84
      - 4.45
    target: &a46
      - 0
      - 1.15
      - 0.3
    fov: 36
    dof: false
    dofFocusDistance: 4.7
  lighting: &a47
    ambientIntensity: 0.45
    keyIntensity: 2.15
    keyColor: "#FFD670"
    dimFactor: 1.05
  layers: &a48
    - background
    - workbench
    - characters
    - props
    - vfx
    - captions
  characters:
    - actorId: sc07-inventor
      characterId: inventor
      position: &a49
        - 0.1
        - 0
        - -0.35
      scale: 1.05
      facing: left
      pose: crank
      emotion: happy
      opacity: 1
      layer: 1
  objects: &a50
    - id: sc07-desk
      assetId: prop-workbench
      model: workbench
      position:
        - 0
        - 0
        - 0.55
      rotation:
        - 0
        - 0
        - 0
      scale: 1.02
      emissiveIntensity: 0
      spinSpeed: 0
      visible: true
      layer: 1
    - id: sc07-gen
      assetId: prop-magnet-generator
      model: magnet-generator
      position:
        - -0.45
        - 0.86
        - 0.65
      rotation:
        - 0
        - 0.05
        - 0
      scale: 1.18
      emissiveColor: "#FFE066"
      emissiveIntensity: 2.4
      spinSpeed: 5.5
      visible: true
      layer: 2
    - id: sc07-bulb
      assetId: prop-hanging-bulb
      model: hanging-bulb
      position:
        - 0.65
        - 2.38
        - -2.35
      rotation:
        - 0
        - 0
        - 0
      scale: 1.15
      emissiveColor: "#FFF3B0"
      emissiveIntensity: 4
      spinSpeed: 0
      visible: true
      layer: 0
    - id: sc07-clock
      assetId: prop-wall-clock
      model: wall-clock
      position:
        - -0.82
        - 2.75
        - -2.42
      rotation:
        - 0
        - 0
        - 0
      scale: 0.95
      emissiveIntensity: 0
      spinSpeed: 0
      visible: true
      layer: 0
  vfx: &a51
    - id: sc07-pulse
      type: cable-pulse
      from:
        - -0.45
        - 1.18
        - 0.65
      to:
        - 0.65
        - 2.38
        - -2.25
      color: "#FFE066"
      startSec: 2.6
      endSec: 7.4
      intensity: 3.2
    - id: sc07-aura
      type: glow-aura
      from:
        - 0.65
        - 2.38
        - -2.25
      to:
        - 0.65
        - 2.38
        - -2.25
      color: "#FFD166"
      startSec: 2.8
      endSec: 7.4
      intensity: 4.2
  transition: cut
  transitionDurationSec: 0.2
  provenance: &a52
    timing: observed
    visuals: observed
    camera: observed
    confidence: 0.95
- id: SC07_2
  title: Hand-Crank Magnet & Coil Generator (Beat 2/4)
  startSec: 35.38
  endSec: 37.75
  durationSec: 2.37
  layout: diorama-room
  backgroundAssetId: bg-workshop-room
  backgroundPreset: room
  camera:
    preset: pan-left
    from: *a44
    to: *a45
    target: *a46
    fov: 36
    dof: false
    dofFocusDistance: 4.7
    zoomFrom: 1.08
    zoomTo: 1.24
  lighting: *a47
  layers: *a48
  characters:
    - actorId: sc07-inventor
      characterId: inventor
      position: *a49
      scale: 1.28
      facing: left
      pose: crank
      emotion: happy
      opacity: 1
      layer: 1
  objects: *a50
  vfx: *a51
  transition: cut
  transitionDurationSec: 0.2
  provenance: *a52
- id: SC07_3
  title: Hand-Crank Magnet & Coil Generator (Beat 3/4)
  startSec: 37.75
  endSec: 40.13
  durationSec: 2.38
  layout: diorama-room
  backgroundAssetId: bg-workshop-room
  backgroundPreset: room
  camera:
    preset: pan-right
    from: *a44
    to: *a45
    target: *a46
    fov: 36
    dof: false
    dofFocusDistance: 4.7
  lighting: *a47
  layers: *a48
  characters:
    - actorId: sc07-inventor
      characterId: inventor
      position: *a49
      scale: 1.05
      facing: left
      pose: crank
      emotion: happy
      opacity: 1
      layer: 1
  objects: *a50
  vfx: *a51
  transition: cut
  transitionDurationSec: 0.2
  provenance: *a52
- id: SC07_4
  title: Hand-Crank Magnet & Coil Generator (Beat 4/4)
  startSec: 40.13
  endSec: 42.5
  durationSec: 2.37
  layout: diorama-room
  backgroundAssetId: bg-workshop-room
  backgroundPreset: room
  camera:
    preset: pan-left
    from: *a44
    to: *a45
    target: *a46
    fov: 36
    dof: false
    dofFocusDistance: 4.7
    zoomFrom: 1.08
    zoomTo: 1.24
  lighting: *a47
  layers: *a48
  characters:
    - actorId: sc07-inventor
      characterId: inventor
      position: *a49
      scale: 1.28
      facing: left
      pose: crank
      emotion: happy
      opacity: 1
      layer: 1
  objects: *a50
  vfx: *a51
  transition: cut
  transitionDurationSec: 0.2
  provenance: *a52
- id: SC08_1
  title: Steam Engine Drive & Town Cutaway Flyout (Beat 1/2)
  startSec: 42.5
  endSec: 45.5
  durationSec: 3
  layout: flyout-world
  backgroundAssetId: bg-flyout-village
  backgroundPreset: village
  camera:
    preset: flyout
    from: &a53
      - 0.15
      - 1.9
      - 4.75
    to: &a54
      - 0.4
      - 9.2
      - 10.6
    target: &a55
      - 0
      - 1.1
      - 0
    targetTo: &a56
      - 0
      - 0.35
      - -3.5
    fov: 42
    dof: false
    dofFocusDistance: 7.5
  lighting: &a57
    ambientIntensity: 0.42
    keyIntensity: 2
    keyColor: "#FFD68A"
    dimFactor: 0.95
  layers: &a58
    - village-exterior
    - cutaway-room
    - workbench
    - characters
    - props
    - vfx
    - captions
  characters:
    - actorId: sc08-inventor
      characterId: inventor
      position: &a59
        - 0.55
        - 0
        - -0.35
      scale: 1
      facing: left
      pose: cheer
      emotion: happy
      opacity: 1
      layer: 1
  objects: &a60
    - id: sc08-desk
      assetId: prop-workbench
      model: workbench
      position:
        - 0
        - 0
        - 0.55
      rotation:
        - 0
        - 0
        - 0
      scale: 1
      emissiveIntensity: 0
      spinSpeed: 0
      visible: true
      layer: 1
    - id: sc08-gen
      assetId: prop-magnet-generator
      model: magnet-generator
      position:
        - -0.62
        - 0.86
        - 0.62
      rotation:
        - 0
        - 0
        - 0
      scale: 1
      emissiveColor: "#FFE066"
      emissiveIntensity: 2.4
      spinSpeed: 6
      visible: true
      layer: 2
    - id: sc08-steam
      assetId: prop-steam-engine
      model: steam-engine
      position:
        - 0.55
        - 0.86
        - 0.62
      rotation:
        - 0
        - 0
        - 0
      scale: 1.15
      emissiveColor: "#FB923C"
      emissiveIntensity: 1.8
      spinSpeed: 7.2
      visible: true
      layer: 2
    - id: sc08-bulb
      assetId: prop-hanging-bulb
      model: hanging-bulb
      position:
        - 0.4
        - 2.38
        - -2.35
      rotation:
        - 0
        - 0
        - 0
      scale: 1.1
      emissiveColor: "#FFF3B0"
      emissiveIntensity: 3.8
      spinSpeed: 0
      visible: true
      layer: 0
  vfx: &a61
    - id: sc08-steam-puff
      type: steam-puff
      from:
        - 0.72
        - 1.52
        - 0.62
      to:
        - 0.72
        - 2.5
        - 0.62
      color: "#F1F5F9"
      startSec: 0
      endSec: 6
      intensity: 1.8
    - id: sc08-pulse
      type: cable-pulse
      from:
        - -0.55
        - 1.18
        - 0.62
      to:
        - 3.2
        - 2.9
        - -4.5
      color: "#FFD166"
      startSec: 1
      endSec: 6
      intensity: 3
  transition: cut
  transitionDurationSec: 0.25
  provenance: &a62
    timing: observed
    visuals: observed
    camera: observed
    confidence: 0.95
- id: SC08_2
  title: Steam Engine Drive & Town Cutaway Flyout (Beat 2/2)
  startSec: 45.5
  endSec: 48.5
  durationSec: 3
  layout: flyout-world
  backgroundAssetId: bg-flyout-village
  backgroundPreset: village
  camera:
    preset: pan-left
    from: *a53
    to: *a54
    target: *a55
    targetTo: *a56
    fov: 42
    dof: false
    dofFocusDistance: 7.5
    zoomFrom: 1.08
    zoomTo: 1.24
  lighting: *a57
  layers: *a58
  characters:
    - actorId: sc08-inventor
      characterId: inventor
      position: *a59
      scale: 1.22
      facing: left
      pose: cheer
      emotion: happy
      opacity: 1
      layer: 1
  objects: *a60
  vfx: *a61
  transition: cut
  transitionDurationSec: 0.25
  provenance: *a62
- id: SC09_1
  title: Alternating Current Power Lines & Humming Transformer (Beat 1/4)
  startSec: 48.5
  endSec: 51.25
  durationSec: 2.75
  layout: power-street
  backgroundAssetId: bg-power-street
  backgroundPreset: night
  camera:
    preset: pan-right
    from: &a63
      - -1.4
      - 3.05
      - 5.4
    to: &a64
      - 0.65
      - 2.2
      - 5.2
    target: &a65
      - 0
      - 2.25
      - -0.5
    targetTo: &a66
      - 0.1
      - 1.9
      - -0.3
    fov: 38
    dof: false
    dofFocusDistance: 5.2
  lighting: &a67
    ambientIntensity: 0.34
    keyIntensity: 1.35
    keyColor: "#DBEAFE"
    dimFactor: 0.78
  layers: &a68
    - night-sky-moon
    - houses
    - power-poles
    - transformer
    - characters
    - vfx
    - captions
  characters:
    - actorId: sc09-cat
      characterId: spark-cat
      position: &a69
        - -0.85
        - 0.92
        - 1.15
      scale: 0.56
      facing: right
      pose: sit
      emotion: surprised
      opacity: 1
      layer: 2
  objects: &a70
    - id: sc09-pole
      assetId: prop-power-pole
      model: power-pole
      position:
        - 0.15
        - 0
        - 0.1
      rotation:
        - 0
        - 0.15
        - 0
      scale: 1.15
      emissiveIntensity: 0
      spinSpeed: 0
      visible: true
      layer: 1
    - id: sc09-transformer
      assetId: prop-transformer-box
      model: transformer-box
      position:
        - -0.28
        - 2.05
        - 0.32
      rotation:
        - 0
        - 0.2
        - 0
      scale: 1.15
      emissiveColor: "#FACC15"
      emissiveIntensity: 0.9
      spinSpeed: 0
      visible: true
      layer: 2
    - id: sc09-fence
      assetId: prop-picket-fence
      model: picket-fence
      position:
        - -0.9
        - 0
        - 1.25
      rotation:
        - 0
        - 0.15
        - 0
      scale: 1
      emissiveIntensity: 0
      spinSpeed: 0
      visible: true
      layer: 1
  vfx: &a71
    - id: sc09-ac-wave
      type: ac-wave
      from:
        - -2.4
        - 3.15
        - 0.15
      to:
        - 2.4
        - 3.15
        - 0.15
      color: "#FFD166"
      startSec: 0.2
      endSec: 11
      intensity: 3.6
    - id: sc09-hum-rings
      type: hum-rings
      from:
        - -0.28
        - 2.35
        - 0.35
      to:
        - -0.28
        - 2.35
        - 0.35
      color: "#93C5FD"
      startSec: 5
      endSec: 11
      intensity: 2.8
  transition: crossfade
  transitionDurationSec: 0.3
  provenance: &a72
    timing: observed
    visuals: observed
    camera: observed
    confidence: 0.94
- id: SC09_2
  title: Alternating Current Power Lines & Humming Transformer (Beat 2/4)
  startSec: 51.25
  endSec: 54
  durationSec: 2.75
  layout: power-street
  backgroundAssetId: bg-power-street
  backgroundPreset: night
  camera:
    preset: pan-right
    from: *a63
    to: *a64
    target: *a65
    targetTo: *a66
    fov: 38
    dof: false
    dofFocusDistance: 5.2
    zoomFrom: 1.08
    zoomTo: 1.24
  lighting: *a67
  layers: *a68
  characters:
    - actorId: sc09-cat
      characterId: spark-cat
      position: *a69
      scale: 0.68
      facing: right
      pose: sit
      emotion: surprised
      opacity: 1
      layer: 2
  objects: *a70
  vfx: *a71
  transition: cut
  transitionDurationSec: 0.3
  provenance: *a72
- id: SC09_3
  title: Alternating Current Power Lines & Humming Transformer (Beat 3/4)
  startSec: 54
  endSec: 56.75
  durationSec: 2.75
  layout: power-street
  backgroundAssetId: bg-power-street
  backgroundPreset: night
  camera:
    preset: pan-left
    from: *a63
    to: *a64
    target: *a65
    targetTo: *a66
    fov: 38
    dof: false
    dofFocusDistance: 5.2
  lighting: *a67
  layers: *a68
  characters:
    - actorId: sc09-cat
      characterId: spark-cat
      position: *a69
      scale: 0.56
      facing: right
      pose: sit
      emotion: surprised
      opacity: 1
      layer: 2
  objects: *a70
  vfx: *a71
  transition: cut
  transitionDurationSec: 0.3
  provenance: *a72
- id: SC09_4
  title: Alternating Current Power Lines & Humming Transformer (Beat 4/4)
  startSec: 56.75
  endSec: 59.5
  durationSec: 2.75
  layout: power-street
  backgroundAssetId: bg-power-street
  backgroundPreset: night
  camera:
    preset: pan-right
    from: *a63
    to: *a64
    target: *a65
    targetTo: *a66
    fov: 38
    dof: false
    dofFocusDistance: 5.2
    zoomFrom: 1.08
    zoomTo: 1.24
  lighting: *a67
  layers: *a68
  characters:
    - actorId: sc09-cat
      characterId: spark-cat
      position: *a69
      scale: 0.68
      facing: right
      pose: sit
      emotion: surprised
      opacity: 1
      layer: 2
  objects: *a70
  vfx: *a71
  transition: cut
  transitionDurationSec: 0.3
  provenance: *a72
- id: SC10_1
  title: Everyday Electric Homes — Lamp, Fridge & Royal Bedroom (Beat 1/2)
  startSec: 59.5
  endSec: 61.5
  durationSec: 2
  layout: royal-bedroom
  backgroundAssetId: bg-royal-bedroom
  backgroundPreset: bedroom
  camera:
    preset: push-in
    from: &a73
      - 0
      - 2.15
      - 5.4
    to: &a74
      - 0
      - 2
      - 4.7
    target: &a75
      - 0
      - 1.1
      - 0
    fov: 38
    dof: false
    dofFocusDistance: 5
  lighting: &a76
    ambientIntensity: 0.5
    keyIntensity: 2.1
    keyColor: "#FFE082"
    dimFactor: 1.05
  layers: &a77
    - bedroom-walls
    - bed-and-lamp
    - characters
    - vfx
    - captions
  characters:
    - actorId: sc10-president
      characterId: president
      position: &a78
        - -0.52
        - 0.62
        - 0.05
      scale: 0.86
      facing: right
      pose: bed-rest
      emotion: surprised
      opacity: 1
      layer: 2
    - actorId: sc10-lady
      characterId: first-lady
      position: &a79
        - 0.48
        - 0.62
        - 0.05
      scale: 0.86
      facing: left
      pose: bed-rest
      emotion: sweat
      opacity: 1
      layer: 2
  objects: &a80
    - id: sc10-bed
      assetId: prop-royal-bed
      model: royal-bed
      position:
        - 0
        - 0
        - 0.15
      rotation:
        - 0
        - 0
        - 0
      scale: 1.08
      emissiveIntensity: 0
      spinSpeed: 0
      visible: true
      layer: 1
    - id: sc10-lamp
      assetId: prop-table-lamp
      model: table-lamp
      position:
        - 1.55
        - 0.52
        - -0.35
      rotation:
        - 0
        - 0
        - 0
      scale: 1.1
      emissiveColor: "#FFD166"
      emissiveIntensity: 3.4
      spinSpeed: 0
      visible: true
      layer: 2
    - id: sc10-fridge
      assetId: prop-fridge
      model: fridge
      position:
        - -1.85
        - 0
        - -0.8
      rotation:
        - 0
        - 0.35
        - 0
      scale: 0.9
      emissiveColor: "#E0F2FE"
      emissiveIntensity: 1.8
      spinSpeed: 0
      visible: true
      layer: 1
  vfx: &a81
    - id: sc10-glow
      type: glow-aura
      from:
        - 0
        - 2.55
        - 0
      to:
        - 0
        - 2.55
        - 0
      color: "#FFD166"
      startSec: 0.4
      endSec: 4
      intensity: 3
  transition: cut
  transitionDurationSec: 0.2
  provenance: &a82
    timing: observed
    visuals: observed
    camera: observed
    confidence: 0.92
- id: SC10_2
  title: Everyday Electric Homes — Lamp, Fridge & Royal Bedroom (Beat 2/2)
  startSec: 61.5
  endSec: 63.5
  durationSec: 2
  layout: royal-bedroom
  backgroundAssetId: bg-royal-bedroom
  backgroundPreset: bedroom
  camera:
    preset: pan-right
    from: *a73
    to: *a74
    target: *a75
    fov: 38
    dof: false
    dofFocusDistance: 5
    zoomFrom: 1.08
    zoomTo: 1.24
  lighting: *a76
  layers: *a77
  characters:
    - actorId: sc10-president
      characterId: president
      position: *a78
      scale: 1.05
      facing: right
      pose: bed-rest
      emotion: surprised
      opacity: 1
      layer: 2
    - actorId: sc10-lady
      characterId: first-lady
      position: *a79
      scale: 1.05
      facing: left
      pose: bed-rest
      emotion: sweat
      opacity: 1
      layer: 2
  objects: *a80
  vfx: *a81
  transition: cut
  transitionDurationSec: 0.2
  provenance: *a82
- id: SC11_1
  title: Elektron — Greek for Amber (Illuminated Finale) (Beat 1/3)
  startSec: 63.5
  endSec: 65.51
  durationSec: 2.01
  layout: dresser-closeup
  backgroundAssetId: bg-dresser-closeup
  backgroundPreset: room
  camera:
    preset: push-in
    from: &a83
      - 0.15
      - 2.1
      - 4.9
    to: &a84
      - 0
      - 1.85
      - 3.85
    target: &a85
      - 0
      - 1.28
      - 0.2
    fov: 36
    dof: true
    dofFocusDistance: 4
  lighting: &a86
    ambientIntensity: 0.48
    keyIntensity: 2.2
    keyColor: "#FFD180"
    dimFactor: 1.05
  layers: &a87
    - window-night
    - dresser-top
    - mini-inventions
    - cat
    - vfx
    - captions
  characters:
    - actorId: sc11-cat
      characterId: spark-cat
      position: &a88
        - 0.08
        - 1.06
        - 0.42
      scale: 0.56
      facing: right
      pose: sit
      emotion: calm
      opacity: 1
      layer: 2
  objects: &a89
    - id: sc11-dresser
      assetId: prop-dresser
      model: dresser
      position:
        - 0
        - 0
        - 0.35
      rotation:
        - 0
        - 0
        - 0
      scale: 1.25
      emissiveIntensity: 0
      spinSpeed: 0
      visible: true
      layer: 1
    - id: sc11-gen
      assetId: prop-magnet-generator
      model: magnet-generator
      position:
        - -0.95
        - 1.06
        - 0.4
      rotation:
        - 0
        - 0.2
        - 0
      scale: 0.65
      emissiveColor: "#FFE066"
      emissiveIntensity: 0.6
      spinSpeed: 1.2
      visible: true
      layer: 2
    - id: sc11-jar
      assetId: prop-leyden-jar
      model: leyden-jar
      position:
        - -0.35
        - 1.06
        - 0.35
      rotation:
        - 0
        - 0
        - 0
      scale: 0.72
      emissiveColor: "#38BDF8"
      emissiveIntensity: 2.8
      spinSpeed: 0
      visible: true
      layer: 2
    - id: sc11-amber
      assetId: prop-amber-stone
      model: amber-stone
      position:
        - 0.35
        - 1.12
        - 0.52
      rotation:
        - 0
        - 0.3
        - 0
      scale: 0.85
      emissiveColor: "#FFA62B"
      emissiveIntensity: 3
      spinSpeed: 0
      visible: true
      layer: 2
    - id: sc11-lamp
      assetId: prop-table-lamp
      model: table-lamp
      position:
        - 0.98
        - 1.06
        - 0.28
      rotation:
        - 0
        - 0
        - 0
      scale: 0.95
      emissiveColor: "#FFD166"
      emissiveIntensity: 3.6
      spinSpeed: 0
      visible: true
      layer: 2
  vfx: &a90
    - id: sc11-spark
      type: electric-spark
      from:
        - 0.32
        - 1.28
        - 0.52
      to:
        - 0.1
        - 1.48
        - 0.42
      color: "#FFE066"
      startSec: 3.2
      endSec: 5.5
      intensity: 3.8
    - id: sc11-aura
      type: glow-aura
      from:
        - 0.35
        - 1.24
        - 0.52
      to:
        - 0.35
        - 1.24
        - 0.52
      color: "#FFA62B"
      startSec: 2.5
      endSec: 6
      intensity: 3
  transition: crossfade
  transitionDurationSec: 0.4
  provenance: &a91
    timing: observed
    visuals: observed
    camera: observed
    confidence: 0.95
- id: SC11_2
  title: Elektron — Greek for Amber (Illuminated Finale) (Beat 2/3)
  startSec: 65.51
  endSec: 67.52
  durationSec: 2.01
  layout: dresser-closeup
  backgroundAssetId: bg-dresser-closeup
  backgroundPreset: room
  camera:
    preset: pan-left
    from: *a83
    to: *a84
    target: *a85
    fov: 36
    dof: true
    dofFocusDistance: 4
    zoomFrom: 1.08
    zoomTo: 1.24
  lighting: *a86
  layers: *a87
  characters:
    - actorId: sc11-cat
      characterId: spark-cat
      position: *a88
      scale: 0.68
      facing: right
      pose: sit
      emotion: calm
      opacity: 1
      layer: 2
  objects: *a89
  vfx: *a90
  transition: cut
  transitionDurationSec: 0.4
  provenance: *a91
- id: SC11_3
  title: Elektron — Greek for Amber (Illuminated Finale) (Beat 3/3)
  startSec: 67.52
  endSec: 69.53
  durationSec: 2.01
  layout: dresser-closeup
  backgroundAssetId: bg-dresser-closeup
  backgroundPreset: room
  camera:
    preset: pan-right
    from: *a83
    to: *a84
    target: *a85
    fov: 36
    dof: true
    dofFocusDistance: 4
  lighting: *a86
  layers: *a87
  characters:
    - actorId: sc11-cat
      characterId: spark-cat
      position: *a88
      scale: 0.56
      facing: right
      pose: sit
      emotion: calm
      opacity: 1
      layer: 2
  objects: *a89
  vfx: *a90
  transition: cut
  transitionDurationSec: 0.4
  provenance: *a91
```

## F. Animation Timeline

```yaml blueprint:animations
- id: anim-sc01-cat-shock-sub1
  sceneId: SC01_1
  targetType: actor
  targetId: sc01-cat
  property: emotion
  startSec: 2.1
  endSec: 5.6
  from: calm
  to: electrocuted
  easing: step
  loop: false
- id: anim-sc01-cat-shock-sub2
  sceneId: SC01_2
  targetType: actor
  targetId: sc01-cat
  property: emotion
  startSec: 2.1
  endSec: 5.6
  from: calm
  to: electrocuted
  easing: step
  loop: false
- id: anim-sc01-cat-shock-sub3
  sceneId: SC01_3
  targetType: actor
  targetId: sc01-cat
  property: emotion
  startSec: 2.1
  endSec: 5.6
  from: calm
  to: electrocuted
  easing: step
  loop: false
- id: anim-sc01-inv-happy-sub1
  sceneId: SC01_1
  targetType: actor
  targetId: sc01-inventor
  property: emotion
  startSec: 2.6
  endSec: 5.4
  from: calm
  to: happy
  easing: step
  loop: false
- id: anim-sc01-inv-happy-sub2
  sceneId: SC01_2
  targetType: actor
  targetId: sc01-inventor
  property: emotion
  startSec: 2.6
  endSec: 5.4
  from: calm
  to: happy
  easing: step
  loop: false
- id: anim-sc01-inv-happy-sub3
  sceneId: SC01_3
  targetType: actor
  targetId: sc01-inventor
  property: emotion
  startSec: 2.6
  endSec: 5.4
  from: calm
  to: happy
  easing: step
  loop: false
- id: anim-sc01-amber-rub-sub1
  sceneId: SC01_1
  targetType: prop
  targetId: sc01-amber
  property: position
  startSec: 0.2
  endSec: 2.2
  from: &a1
    - 0.22
    - 0.25
    - 0.72
  to: &a2
    - 0.46
    - 0.34
    - 0.66
  easing: ease-in-out
  loop: true
- id: anim-sc01-amber-rub-sub2
  sceneId: SC01_2
  targetType: prop
  targetId: sc01-amber
  property: position
  startSec: 0.2
  endSec: 2.2
  from: *a1
  to: *a2
  easing: ease-in-out
  loop: true
- id: anim-sc01-amber-rub-sub3
  sceneId: SC01_3
  targetType: prop
  targetId: sc01-amber
  property: position
  startSec: 0.2
  endSec: 2.2
  from: *a1
  to: *a2
  easing: ease-in-out
  loop: true
- id: anim-sc02-inv-shock-sub1
  sceneId: SC02_1
  targetType: actor
  targetId: sc02-inventor
  property: emotion
  startSec: 2
  endSec: 4.5
  from: determined
  to: electrocuted
  easing: step
  loop: false
- id: anim-sc02-inv-shock-sub2
  sceneId: SC02_2
  targetType: actor
  targetId: sc02-inventor
  property: emotion
  startSec: 2
  endSec: 4.5
  from: determined
  to: electrocuted
  easing: step
  loop: false
- id: anim-sc03-inv-wow
  sceneId: SC03
  targetType: actor
  targetId: sc03-inventor
  property: emotion
  startSec: 1.1
  endSec: 2.5
  from: determined
  to: surprised
  easing: step
  loop: false
- id: anim-sc04-guard1-jump-sub1
  sceneId: SC04_1
  targetType: actor
  targetId: sc04-guard-1
  property: position
  startSec: 3.4
  endSec: 4.4
  from: &a3
    - -0.45
    - 0
    - -0.3
  to: &a4
    - -0.45
    - 0.42
    - -0.3
  easing: spring
  loop: false
- id: anim-sc04-guard1-jump-sub2
  sceneId: SC04_2
  targetType: actor
  targetId: sc04-guard-1
  property: position
  startSec: 3.4
  endSec: 4.4
  from: *a3
  to: *a4
  easing: spring
  loop: false
- id: anim-sc04-guard2-jump-sub1
  sceneId: SC04_1
  targetType: actor
  targetId: sc04-guard-2
  property: position
  startSec: 3.55
  endSec: 4.55
  from: &a5
    - 0.45
    - 0
    - -0.15
  to: &a6
    - 0.45
    - 0.42
    - -0.15
  easing: spring
  loop: false
- id: anim-sc04-guard2-jump-sub2
  sceneId: SC04_2
  targetType: actor
  targetId: sc04-guard-2
  property: position
  startSec: 3.55
  endSec: 4.55
  from: *a5
  to: *a6
  easing: spring
  loop: false
- id: anim-sc04-guard3-jump-sub1
  sceneId: SC04_1
  targetType: actor
  targetId: sc04-guard-3
  property: position
  startSec: 3.7
  endSec: 4.7
  from: &a7
    - 1.35
    - 0
    - 0.05
  to: &a8
    - 1.35
    - 0.42
    - 0.05
  easing: spring
  loop: false
- id: anim-sc04-guard3-jump-sub2
  sceneId: SC04_2
  targetType: actor
  targetId: sc04-guard-3
  property: position
  startSec: 3.7
  endSec: 4.7
  from: *a7
  to: *a8
  easing: spring
  loop: false
- id: anim-sc04-guard4-jump-sub1
  sceneId: SC04_1
  targetType: actor
  targetId: sc04-guard-4
  property: position
  startSec: 3.85
  endSec: 4.85
  from: &a9
    - 2.25
    - 0
    - 0.25
  to: &a10
    - 2.25
    - 0.42
    - 0.25
  easing: spring
  loop: false
- id: anim-sc04-guard4-jump-sub2
  sceneId: SC04_2
  targetType: actor
  targetId: sc04-guard-4
  property: position
  startSec: 3.85
  endSec: 4.85
  from: *a9
  to: *a10
  easing: spring
  loop: false
- id: anim-sc04-guard-shock-emo-sub1
  sceneId: SC04_1
  targetType: actor
  targetId: sc04-guard-1
  property: emotion
  startSec: 1.3
  endSec: 5.5
  from: neutral
  to: shocked
  easing: step
  loop: false
- id: anim-sc04-guard-shock-emo-sub2
  sceneId: SC04_2
  targetType: actor
  targetId: sc04-guard-1
  property: emotion
  startSec: 1.3
  endSec: 5.5
  from: neutral
  to: shocked
  easing: step
  loop: false
- id: anim-sc05-inv-electro
  sceneId: SC05
  targetType: actor
  targetId: sc05-inventor
  property: emotion
  startSec: 1.1
  endSec: 2.5
  from: calm
  to: electrocuted
  easing: step
  loop: false
- id: anim-sc05-cat-electro
  sceneId: SC05
  targetType: actor
  targetId: sc05-cat
  property: emotion
  startSec: 1.1
  endSec: 2.5
  from: surprised
  to: electrocuted
  easing: step
  loop: false
- id: anim-sc06-inv-wow-sub1
  sceneId: SC06_1
  targetType: actor
  targetId: sc06-inventor
  property: emotion
  startSec: 6
  endSec: 9
  from: determined
  to: surprised
  easing: step
  loop: false
- id: anim-sc06-inv-wow-sub2
  sceneId: SC06_2
  targetType: actor
  targetId: sc06-inventor
  property: emotion
  startSec: 6
  endSec: 9
  from: determined
  to: surprised
  easing: step
  loop: false
- id: anim-sc06-inv-wow-sub3
  sceneId: SC06_3
  targetType: actor
  targetId: sc06-inventor
  property: emotion
  startSec: 6
  endSec: 9
  from: determined
  to: surprised
  easing: step
  loop: false
- id: anim-sc06-inv-wow-sub4
  sceneId: SC06_4
  targetType: actor
  targetId: sc06-inventor
  property: emotion
  startSec: 6
  endSec: 9
  from: determined
  to: surprised
  easing: step
  loop: false
- id: anim-sc06-pile-dim-sub1
  sceneId: SC06_1
  targetType: prop
  targetId: sc06-pile
  property: emissiveIntensity
  startSec: 8.8
  endSec: 10.4
  from: 3.2
  to: 0.1
  easing: ease-out
  loop: false
- id: anim-sc06-pile-dim-sub2
  sceneId: SC06_2
  targetType: prop
  targetId: sc06-pile
  property: emissiveIntensity
  startSec: 8.8
  endSec: 10.4
  from: 3.2
  to: 0.1
  easing: ease-out
  loop: false
- id: anim-sc06-pile-dim-sub3
  sceneId: SC06_3
  targetType: prop
  targetId: sc06-pile
  property: emissiveIntensity
  startSec: 8.8
  endSec: 10.4
  from: 3.2
  to: 0.1
  easing: ease-out
  loop: false
- id: anim-sc06-pile-dim-sub4
  sceneId: SC06_4
  targetType: prop
  targetId: sc06-pile
  property: emissiveIntensity
  startSec: 8.8
  endSec: 10.4
  from: 3.2
  to: 0.1
  easing: ease-out
  loop: false
- id: anim-sc07-inv-tired-sub1
  sceneId: SC07_1
  targetType: actor
  targetId: sc07-inventor
  property: emotion
  startSec: 7.2
  endSec: 9.5
  from: happy
  to: tired
  easing: step
  loop: false
- id: anim-sc07-inv-tired-sub2
  sceneId: SC07_2
  targetType: actor
  targetId: sc07-inventor
  property: emotion
  startSec: 7.2
  endSec: 9.5
  from: happy
  to: tired
  easing: step
  loop: false
- id: anim-sc07-inv-tired-sub3
  sceneId: SC07_3
  targetType: actor
  targetId: sc07-inventor
  property: emotion
  startSec: 7.2
  endSec: 9.5
  from: happy
  to: tired
  easing: step
  loop: false
- id: anim-sc07-inv-tired-sub4
  sceneId: SC07_4
  targetType: actor
  targetId: sc07-inventor
  property: emotion
  startSec: 7.2
  endSec: 9.5
  from: happy
  to: tired
  easing: step
  loop: false
- id: anim-sc07-bulb-dim-sub1
  sceneId: SC07_1
  targetType: prop
  targetId: sc07-bulb
  property: emissiveIntensity
  startSec: 7.3
  endSec: 9.4
  from: 4
  to: 0.2
  easing: ease-out
  loop: false
- id: anim-sc07-bulb-dim-sub2
  sceneId: SC07_2
  targetType: prop
  targetId: sc07-bulb
  property: emissiveIntensity
  startSec: 7.3
  endSec: 9.4
  from: 4
  to: 0.2
  easing: ease-out
  loop: false
- id: anim-sc07-bulb-dim-sub3
  sceneId: SC07_3
  targetType: prop
  targetId: sc07-bulb
  property: emissiveIntensity
  startSec: 7.3
  endSec: 9.4
  from: 4
  to: 0.2
  easing: ease-out
  loop: false
- id: anim-sc07-bulb-dim-sub4
  sceneId: SC07_4
  targetType: prop
  targetId: sc07-bulb
  property: emissiveIntensity
  startSec: 7.3
  endSec: 9.4
  from: 4
  to: 0.2
  easing: ease-out
  loop: false
- id: anim-sc11-cat-spark-sub1
  sceneId: SC11_1
  targetType: actor
  targetId: sc11-cat
  property: emotion
  startSec: 3.2
  endSec: 5.6
  from: calm
  to: electrocuted
  easing: step
  loop: false
- id: anim-sc11-cat-spark-sub2
  sceneId: SC11_2
  targetType: actor
  targetId: sc11-cat
  property: emotion
  startSec: 3.2
  endSec: 5.6
  from: calm
  to: electrocuted
  easing: step
  loop: false
- id: anim-sc11-cat-spark-sub3
  sceneId: SC11_3
  targetType: actor
  targetId: sc11-cat
  property: emotion
  startSec: 3.2
  endSec: 5.6
  from: calm
  to: electrocuted
  easing: step
  loop: false
```

## G. Audio Timeline

```yaml blueprint:audio
- id: bgm-explainer
  kind: music
  assetId: aud-ref-master
  startSec: 0
  endSec: 69.53
  volume: 0.24
  fadeInSec: 0.4
  fadeOutSec: 1
  provenance: observed
- id: vo-01
  kind: voice-over
  speaker: inventor
  sceneId: SC01
  text: IF YOU RUB AMBER ON THE CAT IN THE DARK,
  startSec: 0.1
  endSec: 2.3
  volume: 1
  fadeInSec: 0.02
  fadeOutSec: 0.05
  provenance: observed
- id: vo-02
  kind: voice-over
  speaker: inventor
  sceneId: SC01
  text: IT SPARKS. YOU HAVE A NIGHT LIGHT.
  startSec: 2.35
  endSec: 4.4
  volume: 1
  fadeInSec: 0.02
  fadeOutSec: 0.05
  provenance: observed
- id: vo-03
  kind: voice-over
  speaker: inventor
  sceneId: SC01
  text: BUT THE SPARK DIES IN A SECOND.
  startSec: 4.5
  endSec: 6.45
  volume: 1
  fadeInSec: 0.02
  fadeOutSec: 0.05
  provenance: observed
- id: vo-04
  kind: voice-over
  speaker: inventor
  sceneId: SC02
  text: SO YOU SPIN A BALL OF SULPHUR AGAINST YOUR PALM.
  startSec: 6.55
  endSec: 9.2
  volume: 1
  fadeInSec: 0.02
  fadeOutSec: 0.05
  provenance: observed
- id: vo-05
  kind: voice-over
  speaker: inventor
  sceneId: SC02
  text: BIGGER SPARKS. EXCEPT THEY LEAK AWAY.
  startSec: 9.3
  endSec: 11.95
  volume: 1
  fadeInSec: 0.02
  fadeOutSec: 0.05
  provenance: observed
- id: vo-06
  kind: voice-over
  speaker: inventor
  sceneId: SC03
  text: SO YOU CATCH THEM IN A JAR OF WATER.
  startSec: 12.05
  endSec: 14.45
  volume: 1
  fadeInSec: 0.02
  fadeOutSec: 0.05
  provenance: observed
- id: vo-07
  kind: voice-over
  speaker: royal-guard
  sceneId: SC04
  text: IN 1746, ONE JAR MADE A HUNDRED AND EIGHTY ROYAL GUARDS JUMP AT ONCE.
  startSec: 14.55
  endSec: 19.9
  volume: 1
  fadeInSec: 0.02
  fadeOutSec: 0.05
  provenance: observed
- id: vo-08
  kind: voice-over
  speaker: inventor
  sceneId: SC05
  text: BUT A JAR EMPTIES IN ONE SNAP.
  startSec: 20.05
  endSec: 22.45
  volume: 1
  fadeInSec: 0.02
  fadeOutSec: 0.05
  provenance: observed
- id: vo-09
  kind: voice-over
  speaker: inventor
  sceneId: SC06
  text: SO YOU STACK COPPER AND ZINC DISCS WITH SALTY PAPER IN BETWEEN.
  startSec: 22.55
  endSec: 26.5
  volume: 1
  fadeInSec: 0.02
  fadeOutSec: 0.05
  provenance: observed
- id: vo-10
  kind: voice-over
  speaker: inventor
  sceneId: SC06
  text: THIS IS A BATTERY. ITS TRICKLE MAKES A WIRE GLOW.
  startSec: 26.6
  endSec: 30.3
  volume: 1
  fadeInSec: 0.02
  fadeOutSec: 0.05
  provenance: observed
- id: vo-11
  kind: voice-over
  speaker: inventor
  sceneId: SC06
  text: EXCEPT THE ZINC GETS EATEN, AND THE GLOW DIES.
  startSec: 30.4
  endSec: 32.95
  volume: 1
  fadeInSec: 0.02
  fadeOutSec: 0.05
  provenance: observed
- id: vo-12
  kind: voice-over
  speaker: inventor
  sceneId: SC07
  text: SO YOU SPIN A MAGNET INSIDE A COIL OF WIRE. LIGHT, FOR AS LONG AS YOU TURN.
  startSec: 33.05
  endSec: 38.2
  volume: 1
  fadeInSec: 0.02
  fadeOutSec: 0.05
  provenance: observed
- id: vo-13
  kind: voice-over
  speaker: inventor
  sceneId: SC07
  text: THIS IS A GENERATOR. BUT YOUR ARM GIVES OUT BEFORE THE NIGHT DOES.
  startSec: 38.3
  endSec: 42.45
  volume: 1
  fadeInSec: 0.02
  fadeOutSec: 0.05
  provenance: observed
- id: vo-14
  kind: voice-over
  speaker: inventor
  sceneId: SC08
  text: SO A STEAM ENGINE TURNS IT FOR YOU. EXCEPT YOUR WIRES ONLY REACH A MILE. AFTER THAT, DARKNESS.
  startSec: 42.55
  endSec: 48.45
  volume: 1
  fadeInSec: 0.02
  fadeOutSec: 0.05
  provenance: observed
- id: vo-15
  kind: voice-over
  speaker: spark-cat
  sceneId: SC09
  text: SO YOU MAKE THE CURRENT SWING BACK AND FORTH. A BOX ON THE POLE SENDS IT FOR MILES.
  startSec: 48.6
  endSec: 53.8
  volume: 1
  fadeInSec: 0.02
  fadeOutSec: 0.05
  provenance: observed
- id: vo-16
  kind: voice-over
  speaker: spark-cat
  sceneId: SC09
  text: THAT HUM FROM THE POLE BOX ISN'T A FAULT. IT'S THE CURRENT TURNING, A HUNDRED TIMES A SECOND.
  startSec: 53.9
  endSec: 59.4
  volume: 1
  fadeInSec: 0.02
  fadeOutSec: 0.05
  provenance: observed
- id: vo-17
  kind: voice-over
  speaker: president
  sceneId: SC10
  text: NOW IT RUNS A LAMP, A FRIDGE, AND A PRESIDENT SCARED OF LIGHT SWITCHES.
  startSec: 59.6
  endSec: 63.45
  volume: 1
  fadeInSec: 0.02
  fadeOutSec: 0.05
  provenance: observed
- id: vo-18
  kind: voice-over
  speaker: spark-cat
  sceneId: SC11
  text: CONGRATULATIONS, YOU HAVE INVENTED ELECTRICITY. ELEKTRON. GREEK FOR AMBER.
  startSec: 63.6
  endSec: 69.43
  volume: 1
  fadeInSec: 0.02
  fadeOutSec: 0.05
  provenance: observed
```

## H. Subtitle Timeline

```yaml blueprint:subtitles
- id: sub-01
  sceneId: SC01_1
  speaker: inventor
  text: IF YOU RUB AMBER ON THE CAT IN THE DARK,
  startSec: 0.1
  endSec: 2.3
  position: bottom
  font: Be Vietnam Pro
  fontSize: 58
  color: "#FFFFFF"
  outlineColor: "#000000"
  outlineWidth: 4
  shadow: 0 4px 12px rgba(0,0,0,0.95)
  uppercase: true
  animation: pop
- id: sub-02
  sceneId: SC01_2
  speaker: inventor
  text: IT SPARKS. YOU HAVE A NIGHT LIGHT.
  startSec: 2.35
  endSec: 4.4
  position: bottom
  font: Be Vietnam Pro
  fontSize: 58
  color: "#FFFFFF"
  outlineColor: "#000000"
  outlineWidth: 4
  shadow: 0 4px 12px rgba(0,0,0,0.95)
  uppercase: true
  animation: pop
- id: sub-03
  sceneId: SC01_3
  speaker: inventor
  text: BUT THE SPARK DIES IN A SECOND.
  startSec: 4.5
  endSec: 6.45
  position: bottom
  font: Be Vietnam Pro
  fontSize: 58
  color: "#FFFFFF"
  outlineColor: "#000000"
  outlineWidth: 4
  shadow: 0 4px 12px rgba(0,0,0,0.95)
  uppercase: true
  animation: pop
- id: sub-04
  sceneId: SC02_1
  speaker: inventor
  text: SO YOU SPIN A BALL OF SULPHUR AGAINST YOUR PALM.
  startSec: 6.55
  endSec: 9.2
  position: bottom
  font: Be Vietnam Pro
  fontSize: 58
  color: "#FFFFFF"
  outlineColor: "#000000"
  outlineWidth: 4
  shadow: 0 4px 12px rgba(0,0,0,0.95)
  uppercase: true
  animation: pop
- id: sub-05
  sceneId: SC02_2
  speaker: inventor
  text: BIGGER SPARKS. EXCEPT THEY LEAK AWAY.
  startSec: 9.3
  endSec: 11.95
  position: bottom
  font: Be Vietnam Pro
  fontSize: 58
  color: "#FFFFFF"
  outlineColor: "#000000"
  outlineWidth: 4
  shadow: 0 4px 12px rgba(0,0,0,0.95)
  uppercase: true
  animation: pop
- id: sub-06
  sceneId: SC03
  speaker: inventor
  text: SO YOU CATCH THEM IN A JAR OF WATER.
  startSec: 12.05
  endSec: 14.45
  position: bottom
  font: Be Vietnam Pro
  fontSize: 58
  color: "#FFFFFF"
  outlineColor: "#000000"
  outlineWidth: 4
  shadow: 0 4px 12px rgba(0,0,0,0.95)
  uppercase: true
  animation: pop
- id: sub-07
  sceneId: SC04_1
  speaker: royal-guard
  text: IN 1746, ONE JAR MADE A HUNDRED AND EIGHTY ROYAL GUARDS JUMP AT ONCE.
  startSec: 14.55
  endSec: 19.9
  position: bottom
  font: Be Vietnam Pro
  fontSize: 58
  color: "#FFFFFF"
  outlineColor: "#000000"
  outlineWidth: 4
  shadow: 0 4px 12px rgba(0,0,0,0.95)
  uppercase: true
  animation: pop
- id: sub-08
  sceneId: SC05
  speaker: inventor
  text: BUT A JAR EMPTIES IN ONE SNAP.
  startSec: 20.05
  endSec: 22.45
  position: bottom
  font: Be Vietnam Pro
  fontSize: 58
  color: "#FFFFFF"
  outlineColor: "#000000"
  outlineWidth: 4
  shadow: 0 4px 12px rgba(0,0,0,0.95)
  uppercase: true
  animation: pop
- id: sub-09
  sceneId: SC06_1
  speaker: inventor
  text: SO YOU STACK COPPER AND ZINC DISCS WITH SALTY PAPER IN BETWEEN.
  startSec: 22.55
  endSec: 26.5
  position: bottom
  font: Be Vietnam Pro
  fontSize: 58
  color: "#FFFFFF"
  outlineColor: "#000000"
  outlineWidth: 4
  shadow: 0 4px 12px rgba(0,0,0,0.95)
  uppercase: true
  animation: pop
- id: sub-10
  sceneId: SC06_3
  speaker: inventor
  text: THIS IS A BATTERY. ITS TRICKLE MAKES A WIRE GLOW.
  startSec: 26.6
  endSec: 30.3
  position: bottom
  font: Be Vietnam Pro
  fontSize: 58
  color: "#FFFFFF"
  outlineColor: "#000000"
  outlineWidth: 4
  shadow: 0 4px 12px rgba(0,0,0,0.95)
  uppercase: true
  animation: pop
- id: sub-11
  sceneId: SC06_4
  speaker: inventor
  text: EXCEPT THE ZINC GETS EATEN, AND THE GLOW DIES.
  startSec: 30.4
  endSec: 32.95
  position: bottom
  font: Be Vietnam Pro
  fontSize: 58
  color: "#FFFFFF"
  outlineColor: "#000000"
  outlineWidth: 4
  shadow: 0 4px 12px rgba(0,0,0,0.95)
  uppercase: true
  animation: pop
- id: sub-12
  sceneId: SC07_2
  speaker: inventor
  text: SO YOU SPIN A MAGNET INSIDE A COIL OF WIRE. LIGHT, FOR AS LONG AS YOU TURN.
  startSec: 33.05
  endSec: 38.2
  position: bottom
  font: Be Vietnam Pro
  fontSize: 58
  color: "#FFFFFF"
  outlineColor: "#000000"
  outlineWidth: 4
  shadow: 0 4px 12px rgba(0,0,0,0.95)
  uppercase: true
  animation: pop
- id: sub-13
  sceneId: SC07_4
  speaker: inventor
  text: THIS IS A GENERATOR. BUT YOUR ARM GIVES OUT BEFORE THE NIGHT DOES.
  startSec: 38.3
  endSec: 42.45
  position: bottom
  font: Be Vietnam Pro
  fontSize: 58
  color: "#FFFFFF"
  outlineColor: "#000000"
  outlineWidth: 4
  shadow: 0 4px 12px rgba(0,0,0,0.95)
  uppercase: true
  animation: pop
- id: sub-14
  sceneId: SC08_2
  speaker: inventor
  text: SO A STEAM ENGINE TURNS IT FOR YOU. EXCEPT YOUR WIRES ONLY REACH A MILE. AFTER THAT, DARKNESS.
  startSec: 42.55
  endSec: 48.45
  position: bottom
  font: Be Vietnam Pro
  fontSize: 58
  color: "#FFFFFF"
  outlineColor: "#000000"
  outlineWidth: 4
  shadow: 0 4px 12px rgba(0,0,0,0.95)
  uppercase: true
  animation: pop
- id: sub-15
  sceneId: SC09_1
  speaker: spark-cat
  text: SO YOU MAKE THE CURRENT SWING BACK AND FORTH. A BOX ON THE POLE SENDS IT FOR MILES.
  startSec: 48.6
  endSec: 53.8
  position: bottom
  font: Be Vietnam Pro
  fontSize: 58
  color: "#FFFFFF"
  outlineColor: "#000000"
  outlineWidth: 4
  shadow: 0 4px 12px rgba(0,0,0,0.95)
  uppercase: true
  animation: pop
- id: sub-16
  sceneId: SC09_3
  speaker: spark-cat
  text: THAT HUM FROM THE POLE BOX ISN'T A FAULT. IT'S THE CURRENT TURNING, A HUNDRED TIMES A SECOND.
  startSec: 53.9
  endSec: 59.4
  position: bottom
  font: Be Vietnam Pro
  fontSize: 58
  color: "#FFFFFF"
  outlineColor: "#000000"
  outlineWidth: 4
  shadow: 0 4px 12px rgba(0,0,0,0.95)
  uppercase: true
  animation: pop
- id: sub-17
  sceneId: SC10_2
  speaker: president
  text: NOW IT RUNS A LAMP, A FRIDGE, AND A PRESIDENT SCARED OF LIGHT SWITCHES.
  startSec: 59.6
  endSec: 63.45
  position: bottom
  font: Be Vietnam Pro
  fontSize: 58
  color: "#FFFFFF"
  outlineColor: "#000000"
  outlineWidth: 4
  shadow: 0 4px 12px rgba(0,0,0,0.95)
  uppercase: true
  animation: pop
- id: sub-18
  sceneId: SC11_2
  speaker: spark-cat
  text: CONGRATULATIONS, YOU HAVE INVENTED ELECTRICITY. ELEKTRON. GREEK FOR AMBER.
  startSec: 63.6
  endSec: 69.43
  position: bottom
  font: Be Vietnam Pro
  fontSize: 58
  color: "#FFFFFF"
  outlineColor: "#000000"
  outlineWidth: 4
  shadow: 0 4px 12px rgba(0,0,0,0.95)
  uppercase: true
  animation: pop
```

## I. Rendering Configuration

```yaml blueprint:rendering
width: 1080
height: 1920
fps: 30
codec: libx264
bitrate: 4500k
format: mp4
audioCodec: aac
audioBitrate: 192k
preset: final-1080p
```

## J. Validation Rules

```yaml blueprint:validation_rules
requireAssetResolution: true
allowOverlapToleranceMs: 80
strictTimestamps: true
minFps: 12
maxFps: 60
```
