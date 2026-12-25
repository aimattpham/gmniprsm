import { CurriculumPhase, PortfolioDeliverableBrief } from '../types/studio';

export const MOTION_PHASES: CurriculumPhase[] = [
  {
    id: 'm-phase-1',
    number: 1,
    title: 'Commercial Motion & Design Foundations',
    subtitle: 'Typography, Figma asset prep, After Effects architecture, and Graph Editor mastery.',
    badge: 'Foundation',
    lessons: [
      {
        id: 'm-1-1',
        phaseId: 'm-phase-1',
        title: 'Modern UI & Ad Typography + Mobile Safe Zones',
        durationMinutes: 18,
        summary: 'Design high-contrast, thumb-stopping type hierarchy that stays 100% legible on 6-inch mobile screens inside TikTok, Reels, and YouTube Shorts UI chrome.',
        coreConcepts: [
          'Two-level contrast: pair heavy display headlines (-0.03em tracking) with crisp medium subheads.',
          '9:16 Safe Zones: keep all text/CTAs clear of top 250px, bottom 420px, and right 140px platform overlays.',
          'Optical alignment over mathematical centering when mixing icons, badges, and uppercase labels.',
        ],
        specsOrPatterns: [
          { label: '9:16 Canvas', value: '1080 x 1920 @ 30fps / 60fps' },
          { label: 'Min Mobile Body', value: '38-44px at 1080w' },
          { label: 'Safe Margin', value: 'Top 250px · Bottom 420px · Right 140px' },
          { label: 'Contrast Floor', value: '7:1 headline / 4.5:1 subcopy' },
        ],
        microDrill: {
          title: 'Build a 3-Card Paid-Ad Type System in Figma',
          steps: [
            'Create a 1080x1920 frame and place semi-transparent Reels/TikTok safe-zone blocks.',
            'Design Hook Frame, Feature Callout Frame, and End-Card CTA using 1 display font and 2 colors.',
            'Export clean separated layers ready for After Effects import.',
          ],
          proofCheck: 'Squint at 25% zoom: can you read the value prop and CTA in under 1.5 seconds?',
        },
        pitfalls: [
          'Putting captions or CTA buttons behind the TikTok description or Like/Share rail.',
          'Using 4+ font weights or thin light weights over busy video backgrounds.',
        ],
        tutorSeedPrompt: 'How do I make mobile paid-ad headlines pop without looking cluttered?',
      },
      {
        id: 'm-1-2',
        phaseId: 'm-phase-1',
        title: 'After Effects Architecture: Precomps, Track Mattes & Expressions',
        durationMinutes: 22,
        summary: 'Set up clean agency-grade comps using nulls, shape-layer track mattes, and essential commercial expressions.',
        coreConcepts: [
          'Parenting chains + Null controllers let you animate global camera drift without touching local keyframes.',
          'Alpha/Inverted Track Mattes create razor-sharp typographic reveals without messy masks.',
          'Core 4 expressions: loopOut("cycle"), wiggle(2,6), valueAtTime(time - 0.08), and inertial bounce.',
        ],
        specsOrPatterns: [
          { label: 'Precompose', value: 'Cmd+Shift+C (Mac) / Ctrl+Shift+C (Win)' },
          { label: 'Reveal Keyframes', value: 'U (animated) · UU (all modified)' },
          { label: 'Center Anchor', value: 'Cmd+Opt+Home / Ctrl+Alt+Home' },
          { label: 'Color Depth', value: '16 bpc to prevent gradient banding' },
        ],
        codeSnippet: `// Inertial Overshoot Bounce Expression (After Effects)
amp = 0.06; freq = 2.4; decay = 5.5;
n = 0;
if (numKeys > 0) {
  n = nearestKey(time).index;
  if (key(n).time > time) n--;
}
if (n == 0) { t = 0; } else { t = time - key(n).time; }
if (n > 0 && t < 1) {
  v = velocityAtTime(key(n).time - thisComp.frameDuration / 10);
  value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);
} else { value; }`,
        microDrill: {
          title: 'Build a Reusable Masked Headline Reveal Rig',
          steps: [
            'Create a shape layer matte above your headline and set it as an Alpha Matte.',
            'Animate headline Y position up into frame over 14 frames and parent to a Master Null.',
            'Apply valueAtTime stagger to 3 subtitle lines so they cascade automatically.',
          ],
          proofCheck: 'Change the Master Null position once: does the entire locked reveal follow cleanly?',
        },
        pitfalls: [
          'Leaving 40 ungrouped layers named "Shape Layer 1" in one flat comp.',
          'Animating masks instead of reusable track mattes, making copy edits painful.',
        ],
        tutorSeedPrompt: 'When should I use a Null controller vs precomposing layers in After Effects?',
      },
      {
        id: 'm-1-3',
        phaseId: 'm-phase-1',
        title: 'The Graph Editor Bible: Speed vs. Value Curves',
        durationMinutes: 25,
        summary: 'Eliminate amateur floaty keyframes forever by mastering commercial speed-graph snapping, overshoot, and anticipation.',
        coreConcepts: [
          'Speed Graph controls velocity spikes (ideal for snappy commercial slides and UI entrances).',
          'Value Graph separates X/Y dimensions for organic arcs and custom overshoot settles.',
          'Golden Commercial Curve: fast 20-30% outgoing acceleration into an 80-88% incoming silk deceleration.',
        ],
        specsOrPatterns: [
          { label: 'Easy Ease', value: 'F9 (base) -> pull Speed Graph handles' },
          { label: 'Snap-In Curve', value: 'Out 25% · In 85% (10-14 frames)' },
          { label: 'Exit Curve', value: 'Out 78% · In 15% (6-9 frames)' },
          { label: 'Graph Toggle', value: 'Shift+F3' },
        ],
        microDrill: {
          title: 'The 3-Card Easing Calibration Drill',
          steps: [
            'Animate 3 identical cards sliding across screen: Card A linear, Card B default F9, Card C custom 85% incoming speed graph.',
            'Add a subtle 2-frame 102% scale overshoot to Card C on arrival.',
            'Loop all three side-by-side at 60fps to train your eye for agency weight.',
          ],
          proofCheck: 'Card C should feel crisp, intentional, and instantaneous compared to default F9.',
        },
        pitfalls: [
          'Stopping at default F9 Easy Ease, which still reads as slow/floaty to Creative Directors.',
          'Making every transition 30+ frames long instead of snappy 10-16 frame commercial beats.',
        ],
        tutorSeedPrompt: 'How do I fix floaty keyframes using the Speed Graph in After Effects?',
      },
    ],
  },
  {
    id: 'm-phase-2',
    number: 2,
    title: 'Performance Paid-Ad Mastery',
    subtitle: 'Fastest remote hiring lane: 3-second thumb-stop hooks, multi-format systems, UGC hybrids, and sound mixing.',
    badge: 'Fastest W-2 Lane',
    lessons: [
      {
        id: 'm-2-1',
        phaseId: 'm-phase-2',
        title: 'Direct-Response Psychology & The 3-Second Thumb-Stop Hook',
        durationMinutes: 20,
        summary: 'Structure paid ads using Hook -> Problem/Agitate -> Solution/Demo -> Social Proof -> CTA with zero wasted frames.',
        coreConcepts: [
          'Zero fade-ins: frame 1 must start mid-action with visual contrast and an instant curiosity gap.',
          'Pattern interrupts every 1.5-2.5 seconds (scale punch, angle shift, kinetic stat, or UI badge pop).',
          'Always deliver 1 core ad body + 3 swappable 3-second hooks for media-buyer A/B testing.',
        ],
        specsOrPatterns: [
          { label: 'Hook Window', value: '00:00 - 00:03 (must land by 0:01.2)' },
          { label: 'Cut Cadence', value: '1.5s - 2.5s visual beat' },
          { label: 'Core Length', value: '20s - 30s direct response' },
          { label: 'CTA Hold', value: '2.0s - 2.5s final packshot + offer' },
        ],
        microDrill: {
          title: 'Engineer 2 Alternate 3-Second Hooks',
          steps: [
            'Pick any DTC product you actually like (beverage, skincare, headphones, coffee).',
            'Hook A: Kinetic stat + macro product reveal in 2.5s.',
            'Hook B: Split-screen Problem vs Solution wipe in 2.5s.',
          ],
          proofCheck: 'Mute the audio: does the viewer immediately understand what the product does?',
        },
        pitfalls: [
          'Putting a 3-second brand logo intro before showing the product (instant scroll-away).',
          'Writing clever brand poetry instead of crystal-clear benefit headlines.',
        ],
        tutorSeedPrompt: 'Give me 3 high-converting 3-second visual hook formulas for a DTC product ad.',
      },
      {
        id: 'm-2-2',
        phaseId: 'm-phase-2',
        title: 'Multi-Format Systems (9:16, 4:5, 1:1) & UGC Motion Hybrids',
        durationMinutes: 20,
        summary: 'Design once and adapt cleanly across Reels, Feed, and YouTube while upgrading raw UGC footage with crisp motion graphics.',
        coreConcepts: [
          'Build Master 9:16 first with a centered 4:5 action-safe zone so resizing takes minutes, not hours.',
          'Upgrade talking-head UGC with animated keyword captions, floating review cards, and product callout pointers.',
          'Color-match motion badges to the footage lighting so overlays feel native rather than pasted on.',
        ],
        specsOrPatterns: [
          { label: 'Reels / TikTok', value: '1080 x 1920 (9:16)' },
          { label: 'Meta Feed', value: '1080 x 1350 (4:5)' },
          { label: 'Square / Display', value: '1080 x 1080 (1:1)' },
          { label: 'Caption Cadence', value: '2-4 words per beat, bold active highlight' },
        ],
        microDrill: {
          title: 'Adapt 1 Master 9:16 Scene to 4:5 Feed',
          steps: [
            'Duplicate your 9:16 comp to 1080x1350 and bind layout anchors to a Scale/Position Master Null.',
            'Add 1 floating 5-star review badge with a snappy 10-frame pop-in.',
            'Verify zero cropped text or clipped product edges in both ratios.',
          ],
          proofCheck: 'Both 9:16 and 4:5 exports feel purposefully composed rather than awkwardly cropped.',
        },
        pitfalls: [
          'Simply cropping 9:16 into 4:5 and chopping off top headlines or bottom CTAs.',
          'Over-animating captions with distracting rainbow bounce presets.',
        ],
        tutorSeedPrompt: 'How do agencies structure After Effects comps for fast 9:16 and 4:5 versioning?',
      },
      {
        id: 'm-2-3',
        phaseId: 'm-phase-2',
        title: 'Commercial Sound Design, Beat Sync & Loudness Mixing',
        durationMinutes: 16,
        summary: 'Transform good visuals into agency-grade deliverables with tactile SFX risers, whooshes, UI clicks, and clean ducking.',
        coreConcepts: [
          'Every major wipe, scale pop, or card click needs a subtle, pitch-matched SFX layer.',
          'Cut transitions 1-2 frames ahead of the musical transient so the visual feels locked to the beat.',
          'Target -14 LUFS integrated loudness with music ducked -6dB to -9dB under voiceover.',
        ],
        specsOrPatterns: [
          { label: 'Loudness Target', value: '-14 LUFS · -1.0 dBTP ceiling' },
          { label: 'Whoosh / Swish', value: '-12 dB to -16 dB' },
          { label: 'UI Micro-Clicks', value: '-10 dB to -14 dB (high-pass 180Hz)' },
          { label: 'Music Bed', value: '-18 dB under VO / -10 dB solo' },
        ],
        microDrill: {
          title: 'Sound-Design a 10-Second Motion Cut',
          steps: [
            'Take any silent 10s animation and place timeline markers on every visual accent.',
            'Layer 1 subtle riser before the hook reveal, 2 clean whooshes on transitions, and 2 UI clicks.',
            'Balance levels so SFX feel felt rather than loud or gimmicky.',
          ],
          proofCheck: 'Play the clip with eyes closed: can you hear the rhythm and pacing of the cuts?',
        },
        pitfalls: [
          'Using loud, stock-sounding laser/explosion SFX on clean minimalist UI.',
          'Clipping audio above 0 dB or burying voiceover under a loud music track.',
        ],
        tutorSeedPrompt: 'What SFX layers make a SaaS or DTC motion ad sound expensive?',
      },
    ],
  },
  {
    id: 'm-phase-3',
    number: 3,
    title: 'SaaS UI Motion & Product Launch Videos',
    subtitle: 'High-pay tech lane: Figma-to-AE pipelines, choreographed UI cursors, 2.5D cameras, and startup launch films.',
    badge: 'High-Pay Tech',
    lessons: [
      {
        id: 'm-3-1',
        phaseId: 'm-phase-3',
        title: 'Figma-to-After-Effects Production Pipeline',
        durationMinutes: 18,
        summary: 'Prep Figma frames cleanly and import razor-sharp vectors into AE for crisp 4K scaling and fast iteration.',
        coreConcepts: [
          'Flatten decorative shadows in Figma, but separate interactive cards, buttons, cursors, and text layers.',
          'Use Overlord (or clean SVG/PDF vector layers with Continuously Rasterize enabled) for infinite sharpness.',
          'Rebuild dynamic numbers and typing fields as native AE text layers for live animation.',
        ],
        specsOrPatterns: [
          { label: 'Master Comp', value: '1920x1080 or 3840x2160 @ 60fps' },
          { label: 'Vector Switch', value: 'Continuously Rasterize (Sun icon) ON' },
          { label: 'UI Frame Rate', value: '60fps for silk cursor & scroll feel' },
        ],
        microDrill: {
          title: 'Prep & Import a 4-Element Dashboard Card',
          steps: [
            'Separate card shell, metric counter, chart line, and action button in Figma.',
            'Import into a 60fps AE comp and enable Continuously Rasterize on all vector layers.',
            'Animate a 2-second staged reveal (shell -> chart trim path -> counter -> button highlight).',
          ],
          proofCheck: 'Zoom to 200% in AE: every icon edge and typography curve remains razor sharp.',
        },
        pitfalls: [
          'Importing flat raster PNG screenshots and scaling them up 180% (instant blurry amateur look).',
          'Animating all 12 UI elements at the exact same frame instead of 2-3 frame cascades.',
        ],
        tutorSeedPrompt: 'How do I animate crisp SaaS dashboards without them looking blurry when zooming in?',
      },
      {
        id: 'm-3-2',
        phaseId: 'm-phase-3',
        title: 'UI Choreography, 2.5D Camera Rigs & Startup Launch Storytelling',
        durationMinutes: 24,
        summary: 'Direct simulated cursors, smooth scroll inertia, and restrained 3D camera parallax modeled after flagship AI/SaaS launches.',
        coreConcepts: [
          'Parent a 35mm AE Camera to two Nulls (Position Null + Orbit/Rotation Null) for buttery cinema drifts.',
          'Cursor realism: curved spatial path -> slight anticipation pause -> 4-frame click scale dip (92%) -> UI response.',
          'Launch trailer arc: Hook Tension -> Product Reveal -> 3 Hero Workflows -> Momentum Montage -> Clean Logo Lockup.',
        ],
        specsOrPatterns: [
          { label: 'Camera Lens', value: '35mm or 50mm (low distortion)' },
          { label: 'Depth of Field', value: 'Subtle aperture 25-45px max' },
          { label: 'Cursor Click', value: 'Scale 100% -> 90% -> 100% (6 frames)' },
        ],
        microDrill: {
          title: 'Choreograph a 6-Second Hero UI Click Sequence',
          steps: [
            'Build a 2-Null 3D camera pushing gently (8% zoom) over a tilted 12-degree UI dashboard.',
            'Animate a custom cursor gliding along a bezier arc to click a primary CTA button.',
            'Trigger a crisp modal pop-up with subtle drop shadow depth on the exact click frame.',
          ],
          proofCheck: 'Does the camera drift enhance focus on the click without making viewers dizzy?',
        },
        pitfalls: [
          'Wild 60-degree 3D camera flips that make the actual product UI unreadable.',
          'Robotic straight-line cursor paths with zero click feedback.',
        ],
        tutorSeedPrompt: 'How do I rig a smooth 2-Null 3D camera over SaaS UI in After Effects?',
      },
    ],
  },
  {
    id: 'm-phase-4',
    number: 4,
    title: 'Interactive UI Motion (Rive & Lottie)',
    subtitle: 'Your no-code tech differentiator: lightweight Lottie JSONs and interactive Rive State Machines.',
    badge: 'Tech Differentiator',
    lessons: [
      {
        id: 'm-4-1',
        phaseId: 'm-phase-4',
        title: 'Lottie / Bodymovin Export Hygiene & Developer Handoff',
        durationMinutes: 18,
        summary: 'Ship tiny, bug-free Lottie JSON animations that frontend engineers love integrating.',
        coreConcepts: [
          'Stick to native AE shape layers, trim paths, transforms, and simple masks (avoid heavy raster effects).',
          'Keep production UI Lottie JSONs under 40-80 KB by simplifying bezier vertices and avoiding baked expressions.',
          'Deliver a clean handoff spec: trigger event, loop behavior, frame segments, and dark/light contrast check.',
        ],
        specsOrPatterns: [
          { label: 'Target Size', value: '< 60 KB JSON (or .lottie compressed)' },
          { label: 'Safe Features', value: 'Shapes, Trim Paths, Opacity, Transforms' },
          { label: 'Avoid', value: 'Glow, Blur, 3D layers, Track Matte bugs' },
        ],
        microDrill: {
          title: 'Build a Sub-30KB Animated Success Checkmark & Loader',
          steps: [
            'Create a 120x120 comp using only 2 shape layers + Trim Paths.',
            'Animate a 1.2s loopable loader that morphs into a snappy overshoot checkmark.',
            'Verify clean vector paths and check estimated JSON footprint.',
          ],
          proofCheck: 'Zero raster effects used, crisp on retina displays, ready for web/iOS/Android.',
        },
        pitfalls: [
          'Using Gaussian Blur or Saber effects that fail silently or bloat JSON to 2MB.',
        ],
        tutorSeedPrompt: 'What After Effects features break in Lottie and how do I keep JSONs tiny?',
      },
      {
        id: 'm-4-2',
        phaseId: 'm-phase-4',
        title: 'Rive Fundamentals & Interactive State Machines',
        durationMinutes: 22,
        summary: 'Build reactive UI assets (hover, press, toggle, progress inputs) that respond to real users inside live apps.',
        coreConcepts: [
          'State Machines turn linear animations into interactive logic using Boolean, Number, and Trigger inputs.',
          'Smooth blend durations (120-220ms) let users interrupt hover/click states mid-flight with zero snapping.',
          'Designers who ship interactive Rive embeds stand out immediately in SaaS and AI startup hiring pools.',
        ],
        specsOrPatterns: [
          { label: 'Input Types', value: 'Boolean (isHover), Trigger (onClick), Number (progress)' },
          { label: 'Blend Time', value: '150ms - 220ms state transitions' },
          { label: 'Runtime Size', value: 'Often 10x smaller than video/GIF' },
        ],
        microDrill: {
          title: 'Map a 3-State Interactive Button/Toggle State Machine',
          steps: [
            'Design Idle, Hover, and Active timelines for a branded icon or toggle switch.',
            'Wire Boolean `isHover` and `isActive` transitions with 180ms blends.',
            'Test rapid hover-on / hover-off interrupts to verify zero visual popping.',
          ],
          proofCheck: 'Can a recruiter click and hover your live embed on your portfolio site?',
        },
        pitfalls: [
          'Building a linear animation in Rive without wiring any interactive State Machine inputs.',
        ],
        tutorSeedPrompt: 'How do I structure a Rive State Machine for a reactive nav icon or toggle?',
      },
    ],
  },
  {
    id: 'm-phase-5',
    number: 5,
    title: 'Agency Speed, Templates & Production Hygiene',
    subtitle: 'Ship 10 ad variations fast with modular MOGRTs, clean folder hygiene, and crisp H.264/H.265 exports.',
    badge: 'Agency Speed',
    lessons: [
      {
        id: 'm-5-1',
        phaseId: 'm-phase-5',
        title: 'Modular Ad Templates, Essential Graphics & Project Hygiene',
        durationMinutes: 18,
        summary: 'Turn one winning ad into a reusable production machine that any team member can open and edit in 2 minutes.',
        coreConcepts: [
          'Expose Headline Text, Brand Accent Color, and Hook Visibility inside AE Essential Graphics.',
          'Standardized folder tree: `01_COMPS`, `02_PRECOMPS`, `03_ASSETS`, `04_AUDIO`, `99_ARCHIVE`.',
          'Export crisp H.264 MP4s (12-18 Mbps VBR 2-Pass, High Profile, Rec.709) under Meta/Slack/TikTok limits.',
        ],
        specsOrPatterns: [
          { label: 'Delivery Codec', value: 'H.264 MP4 · High Profile · 4.2' },
          { label: '1080p Bitrate', value: '12-16 Mbps VBR 2-Pass' },
          { label: 'Archive Command', value: 'File -> Dependencies -> Collect Files' },
        ],
        microDrill: {
          title: 'Templatize 1 Ad Comp for 5-Minute Hook Swaps',
          steps: [
            'Organize all project bins into the 5-folder agency structure.',
            'Link headline copy and accent fill to an Essential Graphics controller.',
            'Time yourself swapping hook text + product image and queueing a clean H.264 export.',
          ],
          proofCheck: 'Can you produce 3 distinct ad variations in under 10 minutes?',
        },
        pitfalls: [
          'Sending raw 4GB ProRes files in Slack or submitting washed-out color-shifted exports.',
        ],
        tutorSeedPrompt: 'What export settings prevent color banding and compression mush on Instagram and Meta Ads?',
      },
      {
        id: 'm-5-2',
        phaseId: 'm-phase-5',
        title: 'AI-Assisted Production Workflows (Speed Without AI-Slop)',
        durationMinutes: 16,
        summary: 'Use modern AI tools to generate clean scratch voiceovers, product background plates, and hook scripts 3x faster while keeping 100% human taste and motion polish.',
        coreConcepts: [
          'Use AI for rapid pre-production (scratch voiceover pacing, clean product backdrops, rotoscoping, upscaling) while never shipping raw AI video glitches.',
          'Always composite AI-generated plates with crisp Figma typography, real AE camera motion, and intentional sound design so it looks agency-made.',
          'Document your fast workflow: agencies love designers who ship 3 hook concepts in the time it used to take to ship 1.',
        ],
        specsOrPatterns: [
          { label: 'Scratch VO', value: 'ElevenLabs / built-in TTS for timing beats' },
          { label: 'Quality Rule', value: 'AI assists prep; human owns curves & type' },
          { label: 'Speed Target', value: '3 hook variations shipped in < 2 hours' },
        ],
        microDrill: {
          title: 'Build a Fast Hybrid Ad Concept in 15 Minutes',
          steps: [
            'Generate 3 punchy 5-word hook headlines for any product.',
            'Pair a clean static or generated product plate with a crisp Figma headline and 12-frame AE snap-in.',
            'Check every frame for artifacts so the final clip reads 100% commercial-grade.',
          ],
          proofCheck: 'Could a Creative Director tell this was sped up with AI, or does it simply look sharp and fast?',
        },
        pitfalls: [
          'Shipping warped AI text or uncanny morphing clips directly in a client ad.',
        ],
        tutorSeedPrompt: 'How do top motion designers use AI tools to work faster without making their work look cheap?',
      },
      {
        id: 'm-5-3',
        phaseId: 'm-phase-5',
        title: 'Kinetic Typography, Brand Logo Reveals & Seamless Loops',
        durationMinutes: 20,
        summary: 'Design an unmistakable 3-5 second logo reveal and seamless looping motion poster in Cavalry Free, DaVinci Resolve Fusion, or After Effects to prepare for Deliverable 5.',
        coreConcepts: [
          'Every brand has a motion personality: luxury glides slowly with 88% deceleration; tech snaps briskly with subtle 2% overshoot.',
          'Seamless loops start and end on the exact same visual state (frame 0 = final frame) so social motion posters play endlessly without a jump cut.',
          'Document your brand motion rules in 3 lines (Signature Curve, Grid Rhythm, Reveal Style) so agencies see you think in systems.',
        ],
        specsOrPatterns: [
          { label: 'Logo Duration', value: '3.0s - 4.5s (settles cleanly by 2.5s)' },
          { label: 'Poster Loop', value: '4:5 or 9:16 · 4-6s seamless cycle' },
          { label: 'Free Tools', value: 'Cavalry Free / DaVinci Fusion / Figma' },
        ],
        microDrill: {
          title: 'Animate a 4-Second Brand Logo Reveal + 1 Seamless Loop',
          steps: [
            'Pick any fictional brand or studio name and lay out the logo + tagline in Figma.',
            'Animate a crisp masked reveal (Track Matte) with a custom 85% incoming Speed Graph curve.',
            'Build a 4-second seamless background or badge loop where frame 0 matches the last frame cleanly.',
          ],
          proofCheck: 'Record a 5-second clip: does the logo settle with intentional weight and loop with zero jump?',
        },
        pitfalls: [
          'Using cheesy 3D spinning chrome presets instead of clean, restrained brand typography.',
        ],
        tutorSeedPrompt: 'How do I make a 4-second brand motion poster loop seamlessly with zero hitch?',
      },
    ],
  },
  {
    id: 'm-phase-6',
    number: 6,
    title: 'Remote & In-Person Hiring Readiness',
    subtitle: 'Cut a killer 45-60s showreel, build a fast portfolio site, and crush 24-48h agency test projects.',
    badge: 'Hiring Bar',
    lessons: [
      {
        id: 'm-6-1',
        phaseId: 'm-phase-6',
        title: 'The 45-60s Master Showreel & Agency Test-Project Playbook',
        durationMinutes: 20,
        summary: 'Package your work so Creative Directors say "book the interview" within the first 10 seconds.',
        coreConcepts: [
          'Lead with your #1 strongest 3-second shot — never an animated name card intro.',
          'Ruthlessly cut anything below 9/10; a tight 45s reel beats a padded 2-minute reel every time.',
          'On timed 24-48h creative tests: nail the brief first, deliver 2 hook options, and send a 60s Loom walkthrough explaining your easing and conversion logic.',
        ],
        specsOrPatterns: [
          { label: 'Reel Length', value: '45 - 60 seconds strictly' },
          { label: 'Opening Rule', value: '#1 shot at 00:00.00 (zero title intro)' },
          { label: 'Case Study', value: 'Auto-play muted loop + 3-line breakdown' },
        ],
        microDrill: {
          title: 'Sequence Your Showreel Beat Sheet',
          steps: [
            'Rank your 6 portfolio deliverables from strongest visual hook to supporting depth.',
            'Allocate 3-5 seconds per highlight shot synced to a crisp 115-128 BPM track.',
            'Add subtle lower-third role tags ("Motion + Design", "Paid Ad System", "Rive Interactive").',
          ],
          proofCheck: 'Does your reel prove you can ship Paid Ads, SaaS UI Motion, AND Brand Polish in under 60s?',
        },
        pitfalls: [
          'Opening with a 6-second logo animation while the recruiter has already closed the tab.',
          'Forgetting to state what you personally designed vs animated.',
        ],
        tutorSeedPrompt: 'How should I order shots in a 50-second showreel for remote Paid-Ad and SaaS motion roles?',
      },
      {
        id: 'm-6-2',
        phaseId: 'm-phase-6',
        title: 'Program Requirement: Building & Sequencing All 6 High-End Deliverables',
        durationMinutes: 20,
        summary: 'To graduate at the higher end of hiring standards, your portfolio requires all 6 flagship deliverables at 100/100: Master Showreel + 5 specialized agency-grade pieces hosted on a fast site.',
        coreConcepts: [
          'Why 6 flagship pieces beat 15 average ones: 1 Master Showreel (45-60s) + Paid-Ad Campaign Pack + SaaS/AI Launch Film + Interactive Rive/Lottie Kit + Brand-in-Motion Identity Kit + Before & After Conversion Upgrade.',
          'Host on a clean, fast site (Framer, Webflow, or custom site) with auto-playing muted loops above the fold and 3-line breakdowns under each piece.',
          'Every single deliverable must hit 100/100 in the AI Portfolio Grader before you unlock the Job & Outreach Command Center in Sequential Mode.',
        ],
        specsOrPatterns: [
          { label: 'Required Count', value: '6 High-End Deliverables (Showreel + 5 Projects)' },
          { label: 'Pass Standard', value: '100/100 on all 6 in AI Portfolio Grader' },
          { label: 'Portfolio Host', value: 'Framer (framer.com) / Webflow / Custom + Vimeo embeds' },
          { label: 'Load Speed', value: 'Muted MP4 loops < 5MB each so recruiters never wait' },
        ],
        microDrill: {
          title: 'Map Your 6 High-End Portfolio Projects & Brands',
          steps: [
            'Open the Portfolio Blueprint tab and pick a unique brand or concept for each of the 6 required deliverables.',
            'Draft your 3-line recruiter summary (Role, Pipeline, Commercial Result) for Deliverable 1 and Deliverable 2.',
            'Verify your portfolio homepage opens directly with your Showreel and clean project grid.',
          ],
          proofCheck: 'Do all 6 planned deliverables cover Paid Ads, SaaS UI, Interactive Rive/Lottie, Brand Identity, and Commercial Strategy?',
        },
        pitfalls: [
          'Stopping after only 2 or 3 basic projects instead of shipping the full 6-piece high-end portfolio.',
          'Making recruiters click 4 times or wait 10 seconds for unoptimized 200MB videos to buffer.',
        ],
        tutorSeedPrompt: 'How should I lay out all 6 high-end motion deliverables on my portfolio homepage?',
      },
      {
        id: 'm-6-3',
        phaseId: 'm-phase-6',
        title: 'Before & After Real-World Ad Audit & Conversion Upgrade',
        durationMinutes: 20,
        summary: 'Pick a bland live ad from Meta Ad Library, diagnose why viewers scroll past it, and animate a high-converting side-by-side upgrade to master Deliverable 6.',
        coreConcepts: [
          'Creative Directors love hiring designers who think about conversion results, not just pretty keyframes.',
          'Spot the 3 biggest static-ad weaknesses: weak visual hierarchy, buried benefit, and zero motion thumb-stop.',
          'Present your upgrade side-by-side (Before on left, After on right) with a 3-line breakdown explaining why your version wins clicks.',
        ],
        specsOrPatterns: [
          { label: 'Source Tool', value: 'Meta Ad Library (facebook.com/ads/library · Free)' },
          { label: 'Format', value: 'Side-by-side 16:9 or stacked 9:16 comparison' },
          { label: 'Breakdown', value: '3 lines: Problem -> Motion Fix -> Conversion Win' },
        ],
        microDrill: {
          title: 'Audit & Upgrade 1 Real Ad from Meta Ad Library',
          steps: [
            'Find 1 boring static product ad in Meta Ad Library and screenshot it as your "Before".',
            'Redesign the hook frame in Figma and animate a snappy 5-second upgraded opener in Resolve, Cavalry, or AE.',
            'Capture a snapshot or screen recording showing Before vs After side-by-side.',
          ],
          proofCheck: 'Does your After version communicate the product benefit twice as fast as the original static ad?',
        },
        pitfalls: [
          'Redesigning an ad purely to look artsy while making the product or offer harder to read.',
        ],
        tutorSeedPrompt: 'How do I pick a great real-world ad from Meta Ad Library to upgrade for Deliverable 6?',
      },
      {
        id: 'm-6-4',
        phaseId: 'm-phase-6',
        title: 'Turning an Older Animation Degree + Zero Experience Into a Remote-First Hire',
        durationMinutes: 22,
        summary: 'Package an older animation degree and zero prior agency titles into an unfair advantage across a disciplined Remote-First, Hybrid-Second, In-Person-Last junior job search.',
        coreConcepts: [
          'Resume framing for an older degree: list "B.F.A. / B.A. in Animation" cleanly at the bottom with NO graduation year, and place your Live Showreel + 6 Portfolio Projects at the very top where prior jobs normally go.',
          'Your animation degree is a commercial cheat code: 90% of self-taught template editors never studied spacing charts, arcs, silhouette, staging, or anticipation. Lead with that craft foundation.',
          'Run a 3-tier funnel: 70% effort on Remote-First DTC agencies and SaaS marketing teams (direct CD/Head of Growth outreach with a 10s spec hook), 20% on Hybrid-Second regional agencies, and 10% on In-Person-Last junior studio seats as your backup floor.',
        ],
        specsOrPatterns: [
          { label: 'Tier 1 (70%)', value: '1. Remote-First: DTC Performance Agencies & SaaS Teams' },
          { label: 'Tier 2 (20%)', value: '2. Hybrid-Second: Regional Brand & Marketing Agencies' },
          { label: 'Tier 3 (10%)', value: '3. In-Person-Last: Local Studios & Broadcast Houses' },
          { label: 'Resume Rule', value: 'Projects & Showreel Top · Animation Degree Bottom (No Year)' },
        ],
        microDrill: {
          title: 'Build Your Zero-Experience Remote-First Application Kit',
          steps: [
            'Rewrite your resume header: Name, "Motion & Paid-Ad Designer", clickable Portfolio URL, Showreel URL, Email — zero objective paragraph and no graduation year.',
            'List 3 of your 6 portfolio deliverables under "Selected Commercial Projects" with bullet points highlighting formats (9:16, 4:5), tools, and easing/hook strategy.',
            'Pick 3 Remote-First DTC brands from Meta Ad Library and send a 10-second spec hook + Loom link to their Head of Growth or Creative Director.',
          ],
          proofCheck: 'Read your resume for 10 seconds as a busy Creative Director: do you look like a ready-to-ship junior pro rather than a student apologizing for no job titles?',
        },
        pitfalls: [
          'Apologizing in cover letters ("I know I do not have agency experience yet, but I am eager to learn"). Never apologize — let your showreel and spec hook prove readiness.',
          'Listing a graduation year from years ago or filling the page with unrelated retail/food-service jobs instead of your 6 commercial portfolio builds.',
        ],
        tutorSeedPrompt: 'How do I answer "Why do you have no prior industry experience since your animation degree?" in a junior remote interview?',
      },
    ],
  },
];

export const MOTION_DELIVERABLES: PortfolioDeliverableBrief[] = [
  {
    id: 'motion-d1',
    number: 1,
    title: 'The 45-60s Master Showreel',
    archetype: 'Flagship Recruiter Hook',
    summary: 'Paced to music, opens immediately with your #1 strongest 3-second visual hook, showcasing paid ads, SaaS UI motion, and brand polish with zero filler. Neutralizes zero prior job titles in 10 seconds flat.',
    creativeFreedomHint: 'Pick any music genre and visual aesthetic that reflects your taste while proving commercial versatility. Zero-Experience Edge: Creative Directors hire the reel, not the resume date.',
    technicalRequirements: [
      '45-60 seconds total runtime with zero title-card intro delay',
      'Opens with strongest 3-second commercial/UI hook at frame 1',
      'Includes Paid-Ad, SaaS UI Motion, and Brand/Interactive highlights',
      'Beat-synced editing with cohesive sound design and -14 LUFS mix',
      'Clean role credits / subtle lower-thirds + crisp 1080p/4K H.264 embed',
    ],
    deliverableFormats: ['16:9 Master MP4 (45-60s)', 'Vimeo / Portfolio Autoplay Embed'],
    targetScore: 100,
  },
  {
    id: 'motion-d2',
    number: 2,
    title: 'Performance Paid-Ad Campaign Pack',
    archetype: 'Direct-Response DTC System',
    summary: 'Ship 1 core 20-30s direct-response ad + 2 alternate 3-second hooks, delivered cleanly in both 9:16 and 4:5 with full sound design. Proves you can do a remote agency junior job on Day 1.',
    creativeFreedomHint: 'Pick ANY DTC brand or original concept you genuinely care about (skincare, functional beverage, audio gear, apparel, fitness). Zero-Experience Edge: Delivering 3 hooks + 2 aspect ratios signals agency-trained workflow immediately.',
    technicalRequirements: [
      '1 core 20-30s conversion ad (Hook -> Problem -> Demo -> Proof -> CTA)',
      '2 alternate 3-second thumb-stop hooks for media-buyer A/B testing',
      'Delivered in both 9:16 (Reels/TikTok) and 4:5 (Meta Feed) with safe-zone compliance',
      'Snappy commercial graph-editor curves and 1.5-2.5s visual pacing beats',
      'Full SFX layer (whooshes, risers, clicks) + clean music ducking',
    ],
    deliverableFormats: ['9:16 MP4 + 2 Hooks', '4:5 Feed MP4', 'Safe-Zone Proof Frame'],
    targetScore: 100,
  },
  {
    id: 'motion-d3',
    number: 3,
    title: 'SaaS / AI Product Launch Video',
    archetype: 'Tech Startup Launch Film',
    summary: 'Build a 30-45s animated launch film combining crisp Figma UI screens, kinetic typography, smooth 2.5D camera choreography, and audio. Unlocks remote SaaS & AI tech marketing roles.',
    creativeFreedomHint: 'Choose any real startup, AI tool, music plugin, or concept app you would love to work on. Zero-Experience Edge: Apply your classical animation staging and timing principles to make UI feel alive.',
    technicalRequirements: [
      '30-45s launch narrative (Problem -> Hero UI Reveal -> 2-3 Workflows -> Logo Lockup)',
      'Vector-sharp Figma-to-AE UI screens with simulated cursor & scroll inertia',
      'Restrained 2-Null 2.5D/3D camera drift and subtle depth of field',
      'Kinetic typography paced cleanly to a modern tech soundtrack + UI clicks',
      '60fps crisp export with zero banding or unreadable microscopic UI',
    ],
    deliverableFormats: ['16:9 60fps Launch MP4', '3-Line Pipeline Breakdown'],
    targetScore: 100,
  },
  {
    id: 'motion-d4',
    number: 4,
    title: 'Interactive UI Motion Kit (Rive or Lottie)',
    archetype: 'Live Reactive Product Assets',
    summary: 'Build 4 reactive UI assets (animated nav icon set, interactive toggle/button, branded loader, and micro-celebration) embedded live so recruiters can click and hover them. Rare skill that skips junior queues.',
    creativeFreedomHint: 'Design for any product domain (fintech, music DAW, AI assistant, wellness app) in your own visual style. Zero-Experience Edge: Most senior video editors cannot build a Rive State Machine — this puts you in a tiny high-demand tier.',
    technicalRequirements: [
      '4 cohesive interactive UI assets sharing one visual & motion language',
      'Built in Rive (wired State Machine inputs) or Lottie (<60KB clean JSON)',
      'Live clickable/hoverable embed on portfolio site (not just a static video)',
      'Smooth interruptible state transitions (150-220ms) with crisp micro-easing',
      'Developer handoff spec documenting triggers, sizes, and loop rules',
    ],
    deliverableFormats: ['Live Rive / Lottie Embed', 'Handoff Spec Card'],
    targetScore: 100,
  },
  {
    id: 'motion-d5',
    number: 5,
    title: 'Brand-in-Motion Identity Kit',
    archetype: 'Visual Identity & Motion System',
    summary: 'Animate a flagship logo reveal, define repeatable typography motion rules, and produce 2 seamless looping social/web motion posters. Proves you think in scalable design systems.',
    creativeFreedomHint: 'Create a fictional luxury studio, streetwear label, coffee roaster, or music collective. Zero-Experience Edge: Documenting your easing curve and grid rules proves you can work autonomously on a remote brand team.',
    technicalRequirements: [
      'Signature 3-5s logo reveal with custom easing and zero preset templates',
      'Documented motion rules (signature easing curve, grid rhythm, reveal behavior)',
      '2 seamless looping motion posters (4:5 or 9:16) with high visual taste',
      'Consistent color discipline, kerning, and editorial layout balance',
      'Clean auto-playing portfolio presentation with 3-line concept notes',
    ],
    deliverableFormats: ['Logo Reveal MP4', '2 Looping Motion Posters', 'Motion Rules Card'],
    targetScore: 100,
  },
  {
    id: 'motion-d6',
    number: 6,
    title: 'The "Before & After" Real-World Upgrade',
    archetype: 'Commercial Problem-Solving Proof',
    summary: 'Find a bland real-world static ad or clunky app flow, redesign and animate it into an agency-grade piece, and show a side-by-side breakdown explaining the conversion logic. Doubles as your #1 cold outreach weapon.',
    creativeFreedomHint: 'Pick a real ad from Meta Ad Library or an app you use daily that deserves a 10x upgrade. Zero-Experience Edge: Send this exact clip to the brand or a competing DTC agency to book remote interviews directly.',
    technicalRequirements: [
      'Clear side-by-side Before (static/clunky) vs After (upgraded motion) presentation',
      'Identifies exact commercial/UX weakness in the original piece',
      'Demonstrates measurable clarity, pacing, hierarchy, and polish jump',
      'Includes custom easing, safe zones, and cohesive sound design',
      'Concise 3-line case study proving you think like a strategist, not just a button-pusher',
    ],
    deliverableFormats: ['Side-by-Side Comparison MP4', 'Conversion Logic Breakdown'],
    targetScore: 100,
  },
];
