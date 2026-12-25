import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Layers,
  Monitor,
  Sparkles,
} from 'lucide-react';

export type AeVisualPanelId =
  | 'workspace'
  | 'timeline_switches'
  | 'graph_editor'
  | 'precomps_nulls_mattes'
  | 'safe_zones'
  | 'expressions_mogrts'
  | 'camera_3d'
  | 'export_pro';

interface CalloutPin {
  num: number;
  x: number;
  y: number;
  title: string;
  shortcut?: string;
  plainEnglish: string;
}

interface AePanelDef {
  id: AeVisualPanelId;
  shortLabel: string;
  title: string;
  subtitle: string;
  pins: CalloutPin[];
  freeEquivalentTitle: string;
  freeEquivalentLines: string[];
}

export const LESSON_TO_AE_PANEL: Record<string, AeVisualPanelId> = {
  'm-1-1': 'safe_zones',
  'm-1-2': 'precomps_nulls_mattes',
  'm-1-3': 'graph_editor',
  'm-2-1': 'safe_zones',
  'm-2-2': 'safe_zones',
  'm-2-3': 'timeline_switches',
  'm-3-1': 'expressions_mogrts',
  'm-3-2': 'camera_3d',
  'm-4-1': 'timeline_switches',
  'm-4-2': 'workspace',
  'm-5-1': 'export_pro',
  'm-5-2': 'workspace',
  'm-5-3': 'expressions_mogrts',
  'm-6-1': 'export_pro',
};

const AE_EXPRESSIONS = [
  {
    label: 'Seamless Loop',
    code: 'loopOut("cycle")',
    why: 'Repeats your keyframes forever with zero manual copy-paste.',
  },
  {
    label: 'Organic Drift / Shake',
    code: 'wiggle(2, 12)',
    why: 'Adds 2 gentle moves per second up to 12px so static shots breathe.',
  },
  {
    label: 'Overshoot Bounce',
    code: `n = 0;
if (numKeys > 0) {
  n = nearestKey(time).index;
  if (key(n).time > time) n--;
}
if (n == 0) t = 0; else t = time - key(n).time;
if (n > 0 && t < 1) {
  v = velocityAtTime(key(n).time - thisComp.frameDuration/10);
  amp = 0.05; freq = 3.0; decay = 6.0;
  value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);
} else value`,
    why: 'Gives snappy cards or logos a crisp springy settle after the last keyframe.',
  },
];

const TRANSFORM_SHORTCUTS = [
  { key: 'P', label: 'Position', desc: 'Move X / Y (and Z in 3D)' },
  { key: 'S', label: 'Scale', desc: 'Size %' },
  { key: 'R', label: 'Rotation', desc: 'Spin degrees' },
  { key: 'T', label: 'Opacity', desc: 'Transparency 0-100%' },
  { key: 'A', label: 'Anchor Point', desc: 'Pivot center' },
  { key: 'U', label: 'Show Keyframes', desc: 'Only animated rows' },
];

export const AE_PANELS: AePanelDef[] = [
  {
    id: 'workspace',
    shortLabel: '1. Workspace',
    title: 'After Effects Workspace Map',
    subtitle: 'Six panels run 95% of every real motion job. Know where your eyes should go on Day 1.',
    pins: [
      {
        num: 1,
        x: 92,
        y: 80,
        title: 'Project Panel (Your Filing Cabinet)',
        shortcut: 'Cmd/Ctrl + 0',
        plainEnglish: 'Holds all imported videos, Figma PNGs, audio, and Compositions. Organize in 5 numbered bins (01_COMPS to 05_EXPORTS).',
      },
      {
        num: 2,
        x: 420,
        y: 86,
        title: 'Composition Viewer (The Stage)',
        shortcut: 'Space = Play',
        plainEnglish: 'Your live video canvas. Drag elements, check Safe Zones, and change resolution dropdown (Full / Half / Quarter) when playback lags.',
      },
      {
        num: 3,
        x: 735,
        y: 82,
        title: 'Preview Panel',
        shortcut: 'Numpad 0',
        plainEnglish: 'Controls real-time RAM preview playback, Loop toggle, and Frame Rate. Wait for the green bar above the timeline to cache.',
      },
      {
        num: 4,
        x: 735,
        y: 162,
        title: 'Effects & Presets',
        shortcut: 'Cmd/Ctrl + 5',
        plainEnglish: 'Search bar for every blur, glow, curve, and color effect. Drag an effect directly onto a timeline layer.',
      },
      {
        num: 5,
        x: 735,
        y: 230,
        title: 'Properties / Character Panel',
        shortcut: 'Cmd/Ctrl + 6',
        plainEnglish: 'Fast text styling (font, size, tracking) plus live shape fill, stroke, and quick transform controls.',
      },
      {
        num: 6,
        x: 420,
        y: 300,
        title: 'Timeline & Layer Stack',
        shortcut: 'Shift + / = Fit',
        plainEnglish: 'Top layers sit in front of bottom layers. Left side has layer switches & keyframes; right side has colored duration bars.',
      },
    ],
    freeEquivalentTitle: 'No AE? Exact Equivalent in DaVinci Resolve / Cavalry / Rive',
    freeEquivalentLines: [
      'Project Panel -> DaVinci Resolve Media Pool / Cavalry Assets Panel.',
      'Composition Viewer -> Resolve Fusion Viewer / Rive Artboard Stage.',
      'Effects & Presets -> Resolve Effects Library (Shift+Space node search in Fusion).',
      'Timeline & Layer Stack -> Resolve Edit Tracks (or Node Graph in Fusion) / Cavalry Scene Window.',
    ],
  },
  {
    id: 'timeline_switches',
    shortLabel: '2. Switches',
    title: 'Timeline & Layer Switches',
    subtitle: 'These tiny icons unlock 80% of speed in After Effects. Toggle Switches/Modes with F4 if hidden.',
    pins: [
      {
        num: 1,
        x: 68,
        y: 120,
        title: 'Eyeball / Solo / Lock',
        shortcut: 'F4 toggles Modes',
        plainEnglish: 'Eye hides a layer, Solo (dot) isolates one layer so you can focus, and Lock stops accidental drags on background plates.',
      },
      {
        num: 2,
        x: 205,
        y: 120,
        title: 'Shy Guy Icon',
        shortcut: 'Click Master Shy',
        plainEnglish: 'Marks finished helper layers to hide cleanly from view without deleting them — keeps 50-layer projects tidy.',
      },
      {
        num: 3,
        x: 274,
        y: 120,
        title: 'Continuously Rasterize (Sun Icon)',
        plainEnglish: 'MUST click on every vector/SVG/AI or Precomp layer so zooming in stays razor-sharp instead of pixelated.',
      },
      {
        num: 4,
        x: 344,
        y: 120,
        title: 'Motion Blur Switch',
        plainEnglish: 'Adds realistic filmic smear to fast moving layers. Turn on BOTH the layer icon AND the master timeline switch.',
      },
      {
        num: 5,
        x: 416,
        y: 120,
        title: '3D Layer Cube Switch',
        plainEnglish: 'Flips a flat 2D layer into 3D space (unlocking X/Y/Z rotation and responding to 3D Cameras and Lights).',
      },
      {
        num: 6,
        x: 562,
        y: 120,
        title: 'Track Matte & Pick Whip Spiral',
        plainEnglish: 'Track Matte turns any layer into a clipping window; drag the spiral Pick Whip onto a Null Object so children move with the parent.',
      },
    ],
    freeEquivalentTitle: 'No AE? Exact Equivalent in DaVinci Resolve / Cavalry / Rive',
    freeEquivalentLines: [
      'Eyeball / Solo / Lock -> Track V1-V4 visibility/lock icons in Resolve Edit; eye/lock in Cavalry & Rive.',
      'Continuously Rasterize (Sun) -> Rive & Cavalry are 100% vector-native automatically; export 3x PNG/SVG in Figma for Resolve.',
      'Track Matte -> Blue Mask triangle input on any Fusion node (Rectangle/Text+); Clipping Mask in Cavalry/Rive.',
      'Pick Whip Parent -> Connecting a Merge/Transform3D node in Fusion, or dragging a layer onto a Null/Group in Cavalry & Rive.',
    ],
  },
  {
    id: 'graph_editor',
    shortLabel: '3. Graph Editor',
    title: 'Keyframes & Graph Editor (Speed vs. Value)',
    subtitle: 'Default F9 Easy Ease is still mushy. Pull the Speed Graph handle to 85% incoming for commercial snap.',
    pins: [
      {
        num: 1,
        x: 68,
        y: 88,
        title: 'Diamond Keyframe (Linear)',
        plainEnglish: 'Default robotic constant speed from Frame A to Frame B. Avoid for commercial motion.',
      },
      {
        num: 2,
        x: 230,
        y: 88,
        title: 'Hourglass Keyframe (Easy Ease)',
        shortcut: 'F9',
        plainEnglish: 'Select keyframes and press F9 to soften starts and stops. Baseline step before pulling curves.',
      },
      {
        num: 3,
        x: 618,
        y: 92,
        title: 'Graph Editor Button',
        shortcut: 'Shift + F3',
        plainEnglish: 'Switches the timeline into the visual curve view where you sculpt real motion weight.',
      },
      {
        num: 4,
        x: 132,
        y: 230,
        title: 'Speed Graph (85% Incoming Curve)',
        plainEnglish: 'Tall spike early = fast explosive launch. Long flat tail right = silky magnetic settle. Best for 90% of UI & ad moves.',
      },
      {
        num: 5,
        x: 620,
        y: 266,
        title: 'Value Graph & Separate Dimensions',
        plainEnglish: 'Right-click Position -> Separate Dimensions (X / Y) to draw smooth overshoot arcs and spring bounces.',
      },
    ],
    freeEquivalentTitle: 'No AE? Exact Equivalent in DaVinci Resolve / Cavalry / Rive',
    freeEquivalentLines: [
      'Speed/Value Graph -> DaVinci Resolve Fusion "Spline" panel (top-right) -> Ctrl+A -> S (Smooth) -> drag Bezier handle far left.',
      'Cavalry Free -> Graph Editor tab -> Right-click keyframes -> Magic Easing -> "Out Expo" / "Out Quart".',
      'Rive Free -> Cubic Bezier Inspector -> type 0.22, 1, 0.36, 1 (same golden 85% snap curve!).',
    ],
  },
  {
    id: 'precomps_nulls_mattes',
    shortLabel: '4. Precomps & Mattes',
    title: 'Precomps, Null Objects & Track Mattes',
    subtitle: 'The 3 architectural building blocks that make complex 40-layer agency timelines easy to edit.',
    pins: [
      {
        num: 1,
        x: 38,
        y: 96,
        title: 'Precomp Container',
        shortcut: 'Cmd/Ctrl + Shift + C',
        plainEnglish: 'Bundles a headline, icon, and pill card into ONE clean nested comp so you move or swap the whole card in one click.',
      },
      {
        num: 2,
        x: 315,
        y: 96,
        title: 'Matte Layer Above Text',
        plainEnglish: 'In AE 2023+, any layer can be picked as a Track Matte. Keep your clean Rectangle Shape named "MATTE_Headline" right above the text.',
      },
      {
        num: 3,
        x: 315,
        y: 162,
        title: 'Text Layer Masked via Alpha Matte',
        plainEnglish: 'Set the Text layer Track Matte dropdown to Alpha Matte pointing at the Rectangle. Slide Text Y upward for an invisible floor reveal.',
      },
      {
        num: 4,
        x: 598,
        y: 92,
        title: 'Master Null Object (Invisible Handle)',
        shortcut: 'Cmd/Ctrl + Alt + Shift + Y',
        plainEnglish: 'An invisible box that never renders. Animate Position/Scale on the Null to drift 3+ connected layers smoothly together.',
      },
      {
        num: 5,
        x: 598,
        y: 256,
        title: '3 Child Layers Linked via Pick Whip',
        plainEnglish: 'Select Card, Text, and Badge -> Drag their Pick Whip spirals onto "NULL_Master". Zero messy duplicate keyframes.',
      },
    ],
    freeEquivalentTitle: 'No AE? Exact Equivalent in DaVinci Resolve / Cavalry / Rive',
    freeEquivalentLines: [
      'Precomp -> Resolve Edit "New Compound Clip" / Cavalry Group (Cmd/Ctrl+G).',
      'Track Matte -> Resolve Fusion Rectangle Mask plugged into the blue Mask triangle input of Text+.',
      'Null Object + Pick Whip -> Resolve Fusion single Transform node after a Merge / Cavalry Null Object parent.',
    ],
  },
  {
    id: 'safe_zones',
    shortLabel: '5. Safe Zones',
    title: 'Paid-Ad Safe Zones & Aspect Ratios',
    subtitle: 'Design inside the 4:5 inner frame so one master project adapts cleanly to 9:16 TikTok/Reels AND 4:5 Meta Feed.',
    pins: [
      {
        num: 1,
        x: 122,
        y: 66,
        title: 'Top 250px UI Danger Zone',
        plainEnglish: 'Covered by phone status bars, profile icons, and "Sponsored" headers. Leave empty except background imagery.',
      },
      {
        num: 2,
        x: 306,
        y: 140,
        title: 'Right 140px Button Rail',
        plainEnglish: 'TikTok, Reels, and Shorts stack Like, Comment, Share, and Audio icons here. Keep words left of this bar.',
      },
      {
        num: 3,
        x: 122,
        y: 368,
        title: 'Bottom 420px Caption & CTA Bar',
        plainEnglish: 'Username, 2-line caption, sound ticker, and platform CTA sit here. Putting text here ruins click-through rate.',
      },
      {
        num: 4,
        x: 136,
        y: 126,
        title: 'Golden Center Safe Zone (Readable!)',
        plainEnglish: 'Every bold hook headline, product hero, and custom badge lives inside this high-contrast center window.',
      },
      {
        num: 5,
        x: 720,
        y: 96,
        title: '4:5 Meta Feed Frame (1080x1350)',
        plainEnglish: 'Matches the middle 1350px of your 9:16 master (leaving 285px top and bottom). Right-click AE overlay -> Guide Layer so it never exports.',
      },
    ],
    freeEquivalentTitle: 'No AE? Exact Equivalent in DaVinci Resolve / Cavalry / Rive',
    freeEquivalentLines: [
      'Guide Layer -> In Figma, lock 3 red 25% opacity rectangles (Top 250, Bottom 420, Right 140) and hide the eyeball before PNG export.',
      '4:5 Adaptation -> In Resolve, Duplicate Timeline -> Timeline Settings -> Custom 1080x1350 -> check top/bottom breathing room.',
      'Test live inside GMNI PRSM -> Tools & Live Apps -> Motion Lab ("Safe Zones" toggle).',
    ],
  },
  {
    id: 'expressions_mogrts',
    shortLabel: '6. Expressions & MOGRTs',
    title: 'Expressions & Essential Graphics (MOGRTs)',
    subtitle: 'One line of expression replaces 50 keyframes. Essential Graphics lets marketers swap ad hooks in 5 seconds.',
    pins: [
      {
        num: 1,
        x: 38,
        y: 118,
        title: 'Alt / Option + Click Stopwatch',
        shortcut: 'Alt/Opt + Click',
        plainEnglish: 'Opens the expression code box next to any property (Position, Scale, Rotation) so math drives your motion.',
      },
      {
        num: 2,
        x: 438,
        y: 162,
        title: 'Expression Editor Box',
        plainEnglish: 'Paste loopOut("cycle"), wiggle(2,12), or the overshoot bounce snippet below. Red bar = typo; click the warning icon to see the line.',
      },
      {
        num: 3,
        x: 808,
        y: 66,
        title: 'Essential Graphics Panel',
        shortcut: 'Window -> Essential Graphics',
        plainEnglish: 'Drag Source Text, Color, and Image slots in here to turn your ad into a reusable 1-click template.',
      },
      {
        num: 4,
        x: 802,
        y: 296,
        title: 'Export Motion Graphics Template',
        plainEnglish: 'Click "Export Motion Graphics Template" (.mogrt) so video editors can swap headlines inside Premiere Pro without opening AE.',
      },
    ],
    freeEquivalentTitle: 'No AE? Exact Equivalent in DaVinci Resolve / Cavalry / Rive',
    freeEquivalentLines: [
      'loopOut("cycle") -> Resolve Fusion Spline Editor -> select keyframes -> "Set Loop" button.',
      'wiggle(2, 12) -> Resolve Fusion right-click property -> Modify With -> Perturb; Cavalry "Noise" behavior.',
      'Essential Graphics / MOGRTs -> Resolve Fusion Macro (.setting file) saved to Edit -> Templates, or Cavalry Control Centre.',
    ],
  },
  {
    id: 'camera_3d',
    shortLabel: '7. 3D Camera',
    title: '3D Camera, Null Rig & Motion Blur',
    subtitle: 'Never animate a 3D Camera directly — parent it to a 3D Null Object for smooth Apple-style SaaS UI glides.',
    pins: [
      {
        num: 1,
        x: 66,
        y: 128,
        title: '3D Null Controller',
        plainEnglish: 'Turn ON the 3D Cube switch on a Null Object. Parent your Camera to this Null so pan/zoom/orbit stay buttery smooth.',
      },
      {
        num: 2,
        x: 340,
        y: 112,
        title: '35mm One-Node Camera',
        shortcut: 'Cmd/Ctrl + Alt + Shift + C',
        plainEnglish: '35mm feels sleek and modern for SaaS UI launches (50mm is flatter/editorial; 24mm exaggerates depth).',
      },
      {
        num: 3,
        x: 606,
        y: 280,
        title: 'Z-Depth Staggered Layers',
        plainEnglish: 'Push Background to Z=+400, UI Card to Z=0, Floating Pill Badge to Z=-180 for natural cinematic parallax.',
      },
      {
        num: 4,
        x: 798,
        y: 326,
        title: 'Restrained 8-12° Tilt + Push-In',
        plainEnglish: 'Avoid wild 360° spins. Subtle Y Rotation (-10°) + slow Z push (100% -> 108%) keeps every word crisp and legible.',
      },
    ],
    freeEquivalentTitle: 'No AE? Exact Equivalent in DaVinci Resolve / Cavalry / Rive',
    freeEquivalentLines: [
      '3D Camera + Null -> DaVinci Resolve Fusion: add ImagePlane3D nodes -> Merge3D -> Camera3D (connected to Transform3D rig) -> Renderer3D.',
      'Fast 2.5D UI Tilt -> Resolve Fusion single DVE node (X/Y Rotation -10°, Z Scale 1.00 -> 1.08) — renders 5x faster!',
      'Full 3D Hero Renders -> Free Blender (export transparent PNG sequence or WebGL .glb for Creative Dev).',
    ],
  },
  {
    id: 'export_pro',
    shortLabel: '8. Export Pro',
    title: 'Exporting Like a Pro (Render Queue vs. Media Encoder)',
    subtitle: 'Use AE Render Queue for transparent masters (ProRes 4444), and Media Encoder for crisp paid-ad MP4s.',
    pins: [
      {
        num: 1,
        x: 368,
        y: 98,
        title: 'AE Render Queue (Master Archive)',
        shortcut: 'Cmd/Ctrl + M',
        plainEnglish: 'Export Apple ProRes 4444 with RGB + Alpha when you need a razor-sharp transparent overlay or master archive file.',
      },
      {
        num: 2,
        x: 800,
        y: 98,
        title: 'Adobe Media Encoder (Delivery)',
        shortcut: 'Cmd/Ctrl + Alt + M',
        plainEnglish: 'Always use Media Encoder for client H.264 MP4 files — crisp text, tiny file sizes, and keeps AE unlocked while rendering.',
      },
      {
        num: 3,
        x: 800,
        y: 176,
        title: 'H.264 · VBR 2-Pass · 12-16 Mbps',
        plainEnglish: 'The paid-ad & portfolio sweet spot: 1080p MP4 with zero text mushiness and fast loading (<15MB for a 45s reel).',
      },
      {
        num: 4,
        x: 800,
        y: 254,
        title: 'Audio: AAC 48kHz · -14 LUFS',
        plainEnglish: 'Enable Loudness Normalization inside Media Encoder Effects tab targeting -14 LUFS so TikTok, Meta, and YouTube match volume.',
      },
    ],
    freeEquivalentTitle: 'No AE? Exact Equivalent in DaVinci Resolve / Cavalry / Rive',
    freeEquivalentLines: [
      'Deliver Page in Resolve -> Format: MP4, Codec: H.264, Restrict Bitrate: 14,000 Kb/s, Audio: AAC 48kHz + Normalize to -14 LUFS.',
      'Transparent Master -> Resolve Deliver -> Format: QuickTime, Codec: Apple ProRes 4444 (or DNxHR HQX on Windows) + check Export Alpha.',
      'Web / UI Icons -> Export tiny .lottie (<40KB) or .riv (<100KB) instead of MP4.',
    ],
  },
];

function AePin({
  pin,
  active,
  onSelect,
}: {
  pin: CalloutPin;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <g
      onClick={onSelect}
      onMouseEnter={onSelect}
      style={{ cursor: 'pointer' }}
      role="button"
      aria-label={`Pin ${pin.num}: ${pin.title}`}
    >
      {active && (
        <circle
          cx={pin.x}
          cy={pin.y}
          r={18}
          fill="rgba(139, 92, 246, 0.30)"
          stroke="#E8C87E"
          strokeWidth={1.5}
        />
      )}
      <circle
        cx={pin.x}
        cy={pin.y}
        r={12}
        fill={active ? '#8B5CF6' : '#E8C87E'}
        stroke="#140B24"
        strokeWidth={2}
      />
      <text
        x={pin.x}
        y={pin.y + 4}
        textAnchor="middle"
        fontSize="11"
        fontWeight="800"
        fontFamily="ui-monospace, SFMono-Regular, monospace"
        fill={active ? '#FFFFFF' : '#140B24'}
      >
        {pin.num}
      </text>
    </g>
  );
}

function renderPanelSvg(
  id: AeVisualPanelId,
  pins: CalloutPin[],
  activePin: number,
  setActivePin: (n: number) => void
) {
  const chrome = (
    <>
      <rect x="0" y="0" width="840" height="400" rx="14" fill="#17171B" stroke="#3F3F46" strokeWidth="1.5" />
      <rect x="0" y="0" width="840" height="28" rx="14" fill="#232329" />
      <rect x="0" y="16" width="840" height="12" fill="#232329" />
      <circle cx="18" cy="14" r="4.5" fill="#EF4444" />
      <circle cx="33" cy="14" r="4.5" fill="#F59E0B" />
      <circle cx="48" cy="14" r="4.5" fill="#22C55E" />
      <text x="68" y="18" fontSize="11" fontWeight="700" fill="#A78BFA" fontFamily="ui-sans-serif, system-ui, sans-serif">
        Ae · Adobe After Effects — Visual UI Map (100% Offline)
      </text>
    </>
  );

  if (id === 'workspace') {
    return (
      <svg viewBox="0 0 840 400" className="w-full h-auto rounded-xl border-2 border-[#E8C87E]/75 bg-[#17171B]">
        {chrome}
        {/* Project Panel */}
        <rect x="12" y="38" width="180" height="202" rx="6" fill="#202026" stroke="#3B82F6" strokeWidth="1.2" />
        <text x="22" y="56" fontSize="10" fontWeight="700" fill="#E4E4E7" fontFamily="ui-monospace, monospace">PROJECT PANEL</text>
        {['01_COMPS', '02_FIGMA_ASSETS', '03_FOOTAGE', '04_AUDIO_SFX', '05_EXPORTS'].map((b, i) => (
          <g key={b}>
            <rect x="22" y={68 + i * 24} width="156" height="18" rx="3" fill={i === 0 ? '#2D2744' : '#2A2A32'} />
            <text x="30" y={80 + i * 24} fontSize="9.5" fill={i === 0 ? '#C4B5FD' : '#A1A1AA'} fontFamily="ui-monospace, monospace">
              📁 {b}
            </text>
          </g>
        ))}
        {/* Composition Viewer */}
        <rect x="202" y="38" width="424" height="202" rx="6" fill="#121216" stroke="#52525B" strokeWidth="1.2" />
        <text x="214" y="56" fontSize="10" fontWeight="700" fill="#E4E4E7" fontFamily="ui-monospace, monospace">COMPOSITION: 01_Main_Ad (1080×1920 · 30fps)</text>
        <rect x="345" y="68" width="138" height="156" rx="4" fill="#2A1745" stroke="#8B5CF6" strokeWidth="1.5" />
        <text x="414" y="138" textAnchor="middle" fontSize="14" fontWeight="800" fill="#FFFFFF" fontFamily="ui-sans-serif, system-ui, sans-serif">STOP THE</text>
        <text x="414" y="156" textAnchor="middle" fontSize="14" fontWeight="800" fill="#E8C87E" fontFamily="ui-sans-serif, system-ui, sans-serif">SCROLL.</text>
        <rect x="372" y="170" width="84" height="20" rx="10" fill="#8B5CF6" />
        <text x="414" y="183" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FFFFFF" fontFamily="ui-monospace, monospace">TRY NOW</text>
        {/* Right Sidebar Panels */}
        <rect x="636" y="38" width="192" height="68" rx="6" fill="#202026" stroke="#52525B" strokeWidth="1" />
        <text x="646" y="56" fontSize="10" fontWeight="700" fill="#E4E4E7" fontFamily="ui-monospace, monospace">PREVIEW</text>
        <text x="646" y="76" fontSize="9.5" fill="#A1A1AA" fontFamily="ui-monospace, monospace">⏮ ▶ ⏭  Loop: ON · 30fps</text>
        <rect x="636" y="114" width="192" height="62" rx="6" fill="#202026" stroke="#52525B" strokeWidth="1" />
        <text x="646" y="132" fontSize="10" fontWeight="700" fill="#E4E4E7" fontFamily="ui-monospace, monospace">EFFECTS &amp; PRESETS</text>
        <rect x="646" y="140" width="170" height="18" rx="3" fill="#141418" stroke="#3F3F46" />
        <text x="654" y="153" fontSize="9" fill="#71717A" fontFamily="ui-monospace, monospace">Search: Gaussian, Glow...</text>
        <rect x="636" y="184" width="192" height="56" rx="6" fill="#202026" stroke="#52525B" strokeWidth="1" />
        <text x="646" y="202" fontSize="10" fontWeight="700" fill="#E4E4E7" fontFamily="ui-monospace, monospace">PROPERTIES / CHARACTER</text>
        <text x="646" y="220" fontSize="9.5" fill="#A1A1AA" fontFamily="ui-monospace, monospace">Font: Inter Bold · 96px · -30</text>
        {/* Timeline */}
        <rect x="12" y="250" width="816" height="138" rx="6" fill="#202026" stroke="#52525B" strokeWidth="1.2" />
        <text x="22" y="268" fontSize="10" fontWeight="700" fill="#E4E4E7" fontFamily="ui-monospace, monospace">TIMELINE (Top Layer = Front · Bottom Layer = Back)</text>
        <rect x="22" y="278" width="80" height="18" fill="#2C2C34" />
        <text x="30" y="290" fontSize="9" fill="#C4B5FD" fontFamily="ui-monospace, monospace">1. Headline</text>
        <rect x="180" y="278" width="520" height="18" rx="3" fill="#6D28D9" />
        <rect x="22" y="302" width="80" height="18" fill="#2C2C34" />
        <text x="30" y="314" fontSize="9" fill="#E8C87E" fontFamily="ui-monospace, monospace">2. CTA Pill</text>
        <rect x="240" y="302" width="460" height="18" rx="3" fill="#0F766E" />
        <rect x="22" y="326" width="80" height="18" fill="#2C2C34" />
        <text x="30" y="338" fontSize="9" fill="#E4E4E7" fontFamily="ui-monospace, monospace">3. Product</text>
        <rect x="150" y="326" width="600" height="18" rx="3" fill="#1D4ED8" />
        <rect x="22" y="350" width="80" height="18" fill="#2C2C34" />
        <text x="30" y="362" fontSize="9" fill="#A1A1AA" fontFamily="ui-monospace, monospace">4. BG Plate</text>
        <rect x="120" y="350" width="660" height="18" rx="3" fill="#3F3F46" />
        <line x1="290" y1="274" x2="290" y2="376" stroke="#3B82F6" strokeWidth="2" />
        {pins.map((p) => (
          <AePin key={p.num} pin={p} active={activePin === p.num} onSelect={() => setActivePin(p.num)} />
        ))}
      </svg>
    );
  }

  if (id === 'timeline_switches') {
    return (
      <svg viewBox="0 0 840 400" className="w-full h-auto rounded-xl border-2 border-[#E8C87E]/75 bg-[#17171B]">
        {chrome}
        <text x="24" y="58" fontSize="11" fontWeight="700" fill="#E4E4E7" fontFamily="ui-monospace, monospace">
          LAYER SWITCHES &amp; MODES (Press F4 in After Effects to toggle between them)
        </text>
        {/* Header Bar */}
        <rect x="20" y="72" width="800" height="32" rx="5" fill="#2A2A32" stroke="#3F3F46" />
        {[
          { x: 38, t: 'EYE  SOLO  LOCK' },
          { x: 185, t: 'SHY' },
          { x: 254, t: 'SUN (VEC)' },
          { x: 325, t: 'BLUR' },
          { x: 400, t: '3D' },
          { x: 468, t: 'TRACK MATTE' },
          { x: 600, t: 'PARENT / PICK WHIP' },
        ].map((h) => (
          <text key={h.t} x={h.x} y="92" fontSize="9.5" fontWeight="700" fill="#C4B5FD" fontFamily="ui-monospace, monospace">
            {h.t}
          </text>
        ))}
        {/* Sample Rows */}
        {[
          { y: 112, name: 'MATTE_Box', color: '#4B5563', matte: 'None', parent: '—' },
          { y: 162, name: 'Headline_Text', color: '#6D28D9', matte: 'Alpha: MATTE_Box', parent: '@ NULL_Master' },
          { y: 212, name: 'Vector_Logo.svg', color: '#0F766E', matte: 'None', parent: '@ NULL_Master' },
          { y: 262, name: 'NULL_Master', color: '#B91C1C', matte: 'None', parent: 'None' },
        ].map((row, idx) => (
          <g key={row.name}>
            <rect x="20" y={row.y} width="800" height="40" rx="4" fill={idx % 2 === 0 ? '#202026' : '#1D1D22'} stroke="#32323A" />
            <text x="34" y={row.y + 24} fontSize="11" fill="#E4E4E7" fontFamily="ui-monospace, monospace">👁   ◉   🔒</text>
            <text x="195" y={row.y + 24} fontSize="12" fill={idx === 0 ? '#A78BFA' : '#71717A'} fontFamily="ui-monospace, monospace">👻</text>
            <text x="266" y={row.y + 24} fontSize="13" fill={idx === 2 ? '#FBBF24' : '#71717A'} fontFamily="ui-monospace, monospace">☀</text>
            <text x="336" y={row.y + 24} fontSize="12" fill={idx === 1 ? '#38BDF8' : '#71717A'} fontFamily="ui-monospace, monospace">●●</text>
            <text x="404" y={row.y + 24} fontSize="12" fill={idx === 1 ? '#34D399' : '#71717A'} fontFamily="ui-monospace, monospace">⬡</text>
            <rect x="466" y={row.y + 9} width="122" height="22" rx="4" fill="#141418" stroke="#52525B" />
            <text x="474" y={row.y + 24} fontSize="9.5" fill="#E4E4E7" fontFamily="ui-monospace, monospace">{row.matte}</text>
            <text x="602" y={row.y + 24} fontSize="10" fill="#E8C87E" fontFamily="ui-monospace, monospace">{row.parent}</text>
            <rect x="708" y={row.y + 10} width="96" height="20" rx="3" fill={row.color} />
            <text x="716" y={row.y + 24} fontSize="9" fontWeight="700" fill="#FFFFFF" fontFamily="ui-monospace, monospace">{row.name}</text>
          </g>
        ))}
        {/* Keyboard Shortcuts Legend Bar */}
        <rect x="20" y="320" width="800" height="62" rx="8" fill="#231B36" stroke="#8B5CF6" strokeWidth="1.2" />
        <text x="36" y="342" fontSize="10" fontWeight="700" fill="#E8C87E" fontFamily="ui-monospace, monospace">
          ESSENTIAL LAYER SHORTCUTS (HOLD SHIFT TO STACK MULTIPLE):
        </text>
        <text x="36" y="365" fontSize="11" fontWeight="700" fill="#FFFFFF" fontFamily="ui-monospace, monospace">
          P = Position   ·   S = Scale   ·   R = Rotation   ·   T = Opacity   ·   A = Anchor Point   ·   U = Show Keyframes
        </text>
        {pins.map((p) => (
          <AePin key={p.num} pin={p} active={activePin === p.num} onSelect={() => setActivePin(p.num)} />
        ))}
      </svg>
    );
  }

  if (id === 'graph_editor') {
    return (
      <svg viewBox="0 0 840 400" className="w-full h-auto rounded-xl border-2 border-[#E8C87E]/75 bg-[#17171B]">
        {chrome}
        {/* Keyframe Strip */}
        <rect x="20" y="42" width="800" height="82" rx="8" fill="#202026" stroke="#3F3F46" />
        <text x="36" y="64" fontSize="10" fontWeight="700" fill="#E4E4E7" fontFamily="ui-monospace, monospace">KEYFRAME TYPES ON TIMELINE</text>
        <polygon points="100,82 110,92 100,102 90,92" fill="#A1A1AA" />
        <text x="155" y="96" fontSize="10" fill="#D4D4D8" fontFamily="ui-monospace, monospace">Linear (Robotic)</text>
        <path d="M250 82 L262 82 L256 92 L262 102 L250 102 L256 92 Z" fill="#E8C87E" />
        <text x="310" y="96" fontSize="10" fill="#E8C87E" fontFamily="ui-monospace, monospace">Easy Ease (F9)</text>
        <rect x="462" y="76" width="144" height="32" rx="6" fill="#2E2247" stroke="#8B5CF6" strokeWidth="1.5" />
        <text x="534" y="96" textAnchor="middle" fontSize="10" fontWeight="700" fill="#C4B5FD" fontFamily="ui-monospace, monospace">📈 Graph Editor (Shift+F3)</text>
        {/* Left: Speed Graph */}
        <rect x="20" y="138" width="392" height="242" rx="8" fill="#121216" stroke="#8B5CF6" strokeWidth="1.5" />
        <text x="36" y="160" fontSize="10.5" fontWeight="700" fill="#C4B5FD" fontFamily="ui-monospace, monospace">SPEED GRAPH — 85% INCOMING (COMMERCIAL SNAP)</text>
        <line x1="48" y1="330" x2="386" y2="330" stroke="#3F3F46" strokeWidth="1" />
        <line x1="48" y1="184" x2="48" y2="330" stroke="#3F3F46" strokeWidth="1" />
        {/* Linear dashed baseline */}
        <line x1="56" y1="265" x2="376" y2="265" stroke="#52525B" strokeDasharray="5 5" strokeWidth="1.5" />
        {/* Golden 85% speed curve */}
        <path d="M56 328 C82 182, 130 185, 376 328" fill="none" stroke="#A78BFA" strokeWidth="3.5" />
        {/* Handles */}
        <line x1="56" y1="328" x2="120" y2="328" stroke="#E8C87E" strokeWidth="2" />
        <circle cx="120" cy="328" r="4.5" fill="#E8C87E" />
        <line x1="376" y1="328" x2="185" y2="328" stroke="#E8C87E" strokeWidth="2" />
        <circle cx="185" cy="328" r="4.5" fill="#E8C87E" />
        <text x="64" y="354" fontSize="9.5" fill="#A1A1AA" fontFamily="ui-monospace, monospace">Out ~20%</text>
        <text x="275" y="354" fontSize="9.5" fill="#E8C87E" fontFamily="ui-monospace, monospace">← Pull LEFT to 85%</text>
        {/* Right: Value Graph */}
        <rect x="428" y="138" width="392" height="242" rx="8" fill="#121216" stroke="#52525B" strokeWidth="1.2" />
        <text x="444" y="160" fontSize="10.5" fontWeight="700" fill="#34D399" fontFamily="ui-monospace, monospace">VALUE GRAPH — SEPARATE X / Y (OVERSHOOT)</text>
        <line x1="456" y1="330" x2="794" y2="330" stroke="#3F3F46" strokeWidth="1" />
        <line x1="456" y1="184" x2="456" y2="330" stroke="#3F3F46" strokeWidth="1" />
        {/* Target settle line */}
        <line x1="464" y1="228" x2="784" y2="228" stroke="#52525B" strokeDasharray="4 4" strokeWidth="1" />
        {/* Red X & Green Y curves */}
        <path d="M464 322 C530 198, 560 196, 615 215 C665 232, 720 228, 784 228" fill="none" stroke="#34D399" strokeWidth="3.5" />
        <text x="470" y="216" fontSize="9.5" fill="#34D399" fontFamily="ui-monospace, monospace">Y Position (slight bounce past target)</text>
        <text x="470" y="354" fontSize="9.5" fill="#A1A1AA" fontFamily="ui-monospace, monospace">Right-click Position → Separate Dimensions</text>
        {pins.map((p) => (
          <AePin key={p.num} pin={p} active={activePin === p.num} onSelect={() => setActivePin(p.num)} />
        ))}
      </svg>
    );
  }

  if (id === 'precomps_nulls_mattes') {
    return (
      <svg viewBox="0 0 840 400" className="w-full h-auto rounded-xl border-2 border-[#E8C87E]/75 bg-[#17171B]">
        {chrome}
        {/* Column 1: Precomp */}
        <rect x="20" y="48" width="250" height="328" rx="10" fill="#202026" stroke="#8B5CF6" strokeWidth="1.5" />
        <text x="36" y="72" fontSize="10.5" fontWeight="700" fill="#C4B5FD" fontFamily="ui-monospace, monospace">A. PRECOMP (Cmd/Ctrl+Shift+C)</text>
        <rect x="38" y="96" width="214" height="54" rx="6" fill="#3B2A63" stroke="#E8C87E" strokeWidth="1.5" />
        <text x="145" y="128" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF" fontFamily="ui-monospace, monospace">📦 01_HeroCard_PRECOMP</text>
        <text x="145" y="176" textAnchor="middle" fontSize="10" fill="#A1A1AA" fontFamily="ui-monospace, monospace">Inside this single folder:</text>
        {['Headline Text Layer', 'Star Rating Pill', 'Product Icon SVG', 'Card Background Shape'].map((item, i) => (
          <rect key={item} x="52" y={192 + i * 38} width="186" height="28" rx="5" fill="#17171B" stroke="#3F3F46" />
        ))}
        {['Headline Text Layer', 'Star Rating Pill', 'Product Icon SVG', 'Card Background Shape'].map((item, i) => (
          <text key={item} x="145" y={210 + i * 38} textAnchor="middle" fontSize="9.5" fill="#D4D4D8" fontFamily="ui-monospace, monospace">
            {item}
          </text>
        ))}

        {/* Column 2: Track Matte */}
        <rect x="295" y="48" width="250" height="328" rx="10" fill="#202026" stroke="#52525B" strokeWidth="1.2" />
        <text x="311" y="72" fontSize="10.5" fontWeight="700" fill="#E8C87E" fontFamily="ui-monospace, monospace">B. TRACK MATTE REVEAL</text>
        <rect x="315" y="96" width="210" height="44" rx="6" fill="#27272A" stroke="#E8C87E" strokeDasharray="5 3" strokeWidth="1.5" />
        <text x="420" y="122" textAnchor="middle" fontSize="10" fontWeight="700" fill="#E8C87E" fontFamily="ui-monospace, monospace">Layer 1: MATTE_Box (Window)</text>
        <rect x="315" y="160" width="210" height="48" rx="6" fill="#4C1D95" stroke="#A78BFA" strokeWidth="1.5" />
        <text x="420" y="189" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF" fontFamily="ui-monospace, monospace">Layer 2: Headline (Alpha Matte)</text>
        {/* Visual Preview of sliding reveal */}
        <rect x="335" y="236" width="170" height="90" rx="6" fill="#121216" stroke="#3F3F46" />
        <rect x="355" y="252" width="130" height="42" rx="3" fill="none" stroke="#E8C87E" strokeDasharray="4 2" />
        <text x="420" y="279" textAnchor="middle" fontSize="13" fontWeight="800" fill="#FFFFFF" fontFamily="ui-sans-serif, system-ui, sans-serif">LAUNCH</text>
        <text x="420" y="314" textAnchor="middle" fontSize="9.5" fill="#A78BFA" fontFamily="ui-monospace, monospace">↑ Slides up into window</text>

        {/* Column 3: Null + Pick Whip */}
        <rect x="570" y="48" width="250" height="328" rx="10" fill="#202026" stroke="#52525B" strokeWidth="1.2" />
        <text x="586" y="72" fontSize="10.5" fontWeight="700" fill="#F87171" fontFamily="ui-monospace, monospace">C. NULL + PICK WHIP RIG</text>
        <rect x="598" y="92" width="194" height="44" rx="6" fill="#7F1D1D" stroke="#F87171" strokeWidth="1.5" />
        <text x="695" y="118" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#FFFFFF" fontFamily="ui-monospace, monospace">▢ NULL_Master (Animate This!)</text>
        {/* Parent lines */}
        <path d="M695 136 L695 162 M615 162 L775 162" stroke="#E8C87E" strokeWidth="1.8" />
        <path d="M615 162 L615 188 M695 162 L695 238 M775 162 L775 288" stroke="#E8C87E" strokeWidth="1.8" strokeDasharray="4 3" />
        {[
          { y: 188, label: 'Child 1: Card Shell  @ Pick Whip' },
          { y: 238, label: 'Child 2: Headline    @ Pick Whip' },
          { y: 288, label: 'Child 3: CTA Badge   @ Pick Whip' },
        ].map((c) => (
          <g key={c.label}>
            <rect x="598" y={c.y} width="194" height="36" rx="5" fill="#17171B" stroke="#3B82F6" />
            <text x="695" y={c.y + 22} textAnchor="middle" fontSize="9.5" fill="#D4D4D8" fontFamily="ui-monospace, monospace">
              {c.label}
            </text>
          </g>
        ))}
        {pins.map((p) => (
          <AePin key={p.num} pin={p} active={activePin === p.num} onSelect={() => setActivePin(p.num)} />
        ))}
      </svg>
    );
  }

  if (id === 'safe_zones') {
    return (
      <svg viewBox="0 0 840 400" className="w-full h-auto rounded-xl border-2 border-[#E8C87E]/75 bg-[#17171B]">
        {chrome}
        {/* Left: 9:16 Vertical Phone */}
        <text x="205" y="50" textAnchor="middle" fontSize="11" fontWeight="700" fill="#E4E4E7" fontFamily="ui-monospace, monospace">
          9:16 VERTICAL (1080 × 1920)
        </text>
        <rect x="115" y="60" width="180" height="320" rx="14" fill="#2A1745" stroke="#A78BFA" strokeWidth="2" />
        {/* Top danger */}
        <rect x="115" y="60" width="180" height="42" rx="10" fill="rgba(239,68,68,0.38)" />
        <text x="205" y="84" textAnchor="middle" fontSize="9" fontWeight="700" fill="#FECACA" fontFamily="ui-monospace, monospace">TOP 250px UI</text>
        {/* Bottom danger */}
        <rect x="115" y="310" width="180" height="70" rx="10" fill="rgba(239,68,68,0.38)" />
        <text x="205" y="346" textAnchor="middle" fontSize="9" fontWeight="700" fill="#FECACA" fontFamily="ui-monospace, monospace">BOTTOM 420px CAPTION/CTA</text>
        {/* Right danger */}
        <rect x="270" y="102" width="25" height="208" fill="rgba(239,68,68,0.38)" />
        <text x="282" y="210" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FECACA" transform="rotate(-90 282 210)" fontFamily="ui-monospace, monospace">RIGHT 140px</text>
        {/* Safe inner box */}
        <rect x="128" y="114" width="132" height="184" rx="8" fill="rgba(16,185,129,0.16)" stroke="#34D399" strokeDasharray="5 3" strokeWidth="1.5" />
        <text x="194" y="182" textAnchor="middle" fontSize="13" fontWeight="800" fill="#FFFFFF" fontFamily="ui-sans-serif, system-ui, sans-serif">CLEAR</text>
        <text x="194" y="200" textAnchor="middle" fontSize="13" fontWeight="800" fill="#34D399" fontFamily="ui-sans-serif, system-ui, sans-serif">SAFE</text>
        <text x="194" y="218" textAnchor="middle" fontSize="13" fontWeight="800" fill="#FFFFFF" fontFamily="ui-sans-serif, system-ui, sans-serif">ZONE</text>

        {/* Right: 4:5 Feed */}
        <text x="615" y="50" textAnchor="middle" fontSize="11" fontWeight="700" fill="#E8C87E" fontFamily="ui-monospace, monospace">
          4:5 META / IG FEED (1080 × 1350)
        </text>
        <rect x="505" y="88" width="220" height="260" rx="10" fill="#2A1745" stroke="#E8C87E" strokeWidth="2" />
        <rect x="525" y="112" width="180" height="212" rx="8" fill="rgba(16,185,129,0.14)" stroke="#34D399" strokeDasharray="5 3" strokeWidth="1.5" />
        <text x="615" y="206" textAnchor="middle" fontSize="13" fontWeight="800" fill="#FFFFFF" fontFamily="ui-sans-serif, system-ui, sans-serif">INNER 1350px</text>
        <text x="615" y="226" textAnchor="middle" fontSize="10" fill="#E8C87E" fontFamily="ui-monospace, monospace">Y = 285px to Y = 1635px</text>
        <text x="615" y="250" textAnchor="middle" fontSize="9.5" fill="#A1A1AA" fontFamily="ui-monospace, monospace">Right-click guide → Guide Layer</text>
        {/* Arrow */}
        <line x1="322" y1="210" x2="480" y2="210" stroke="#E8C87E" strokeWidth="2" strokeDasharray="6 4" />
        <polygon points="480,204 494,210 480,216" fill="#E8C87E" />
        <text x="406" y="198" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#E8C87E" fontFamily="ui-monospace, monospace">Cmd/Ctrl + K</text>
        {pins.map((p) => (
          <AePin key={p.num} pin={p} active={activePin === p.num} onSelect={() => setActivePin(p.num)} />
        ))}
      </svg>
    );
  }

  if (id === 'expressions_mogrts') {
    return (
      <svg viewBox="0 0 840 400" className="w-full h-auto rounded-xl border-2 border-[#E8C87E]/75 bg-[#17171B]">
        {chrome}
        {/* Left: Expressions */}
        <rect x="20" y="48" width="440" height="328" rx="10" fill="#202026" stroke="#8B5CF6" strokeWidth="1.5" />
        <text x="36" y="72" fontSize="10.5" fontWeight="700" fill="#C4B5FD" fontFamily="ui-monospace, monospace">EXPRESSION WORKFLOW (ALT/OPT + CLICK STOPWATCH)</text>
        <rect x="36" y="96" width="408" height="44" rx="6" fill="#2C2C34" stroke="#52525B" />
        <text x="52" y="122" fontSize="12" fontWeight="700" fill="#F87171" fontFamily="ui-monospace, monospace">⏱  Position</text>
        <text x="195" y="122" fontSize="11" fill="#38BDF8" fontFamily="ui-monospace, monospace">540.0,  960.0  (Red = Driven by Expression)</text>
        <rect x="36" y="158" width="408" height="196" rx="6" fill="#111115" stroke="#8B5CF6" />
        <text x="52" y="184" fontSize="10" fontWeight="700" fill="#E8C87E" fontFamily="ui-monospace, monospace">// Paste directly into the expression editor box:</text>
        <text x="52" y="216" fontSize="12" fontWeight="700" fill="#34D399" fontFamily="ui-monospace, monospace">loopOut("cycle")</text>
        <text x="200" y="216" fontSize="9.5" fill="#A1A1AA" fontFamily="ui-monospace, monospace">// infinite seamless loop</text>
        <text x="52" y="250" fontSize="12" fontWeight="700" fill="#38BDF8" fontFamily="ui-monospace, monospace">wiggle(2, 12)</text>
        <text x="200" y="250" fontSize="9.5" fill="#A1A1AA" fontFamily="ui-monospace, monospace">// organic drift (2/s, 12px)</text>
        <text x="52" y="286" fontSize="12" fontWeight="700" fill="#C4B5FD" fontFamily="ui-monospace, monospace">Overshoot Bounce</text>
        <text x="200" y="286" fontSize="9.5" fill="#A1A1AA" fontFamily="ui-monospace, monospace">// copy full snippet below ↓</text>
        <text x="52" y="330" fontSize="9.5" fill="#71717A" fontFamily="ui-monospace, monospace">Tip: Red banner at bottom = syntax typo. Click warning icon.</text>

        {/* Right: Essential Graphics */}
        <rect x="480" y="48" width="340" height="328" rx="10" fill="#202026" stroke="#E8C87E" strokeWidth="1.5" />
        <text x="496" y="72" fontSize="10.5" fontWeight="700" fill="#E8C87E" fontFamily="ui-monospace, monospace">ESSENTIAL GRAPHICS (MOGRT)</text>
        {[
          { y: 96, label: 'Hook Headline Text', val: 'STOP SCROLLING.' },
          { y: 150, label: 'Primary Accent Color', val: '■ #8B5CF6 (Editable)' },
          { y: 204, label: 'Badge CTA Text', val: '50% OFF TODAY' },
        ].map((f) => (
          <g key={f.label}>
            <rect x="498" y={f.y} width="304" height="44" rx="6" fill="#17171B" stroke="#3F3F46" />
            <text x="512" y={f.y + 16} fontSize="8.5" fill="#A1A1AA" fontFamily="ui-monospace, monospace">{f.label}</text>
            <text x="512" y={f.y + 34} fontSize="11" fontWeight="700" fill="#FFFFFF" fontFamily="ui-monospace, monospace">{f.val}</text>
          </g>
        ))}
        <rect x="498" y="276" width="304" height="40" rx="8" fill="#8B5CF6" />
        <text x="650" y="300" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#FFFFFF" fontFamily="ui-monospace, monospace">Export Motion Graphics Template (.mogrt)</text>
        <text x="650" y="344" textAnchor="middle" fontSize="9.5" fill="#A1A1AA" fontFamily="ui-monospace, monospace">Drop into Premiere Pro → swap 10 hooks in 2 mins</text>
        {pins.map((p) => (
          <AePin key={p.num} pin={p} active={activePin === p.num} onSelect={() => setActivePin(p.num)} />
        ))}
      </svg>
    );
  }

  if (id === 'camera_3d') {
    return (
      <svg viewBox="0 0 840 400" className="w-full h-auto rounded-xl border-2 border-[#E8C87E]/75 bg-[#17171B]">
        {chrome}
        <text x="24" y="54" fontSize="10.5" fontWeight="700" fill="#C4B5FD" fontFamily="ui-monospace, monospace">
          TOP-DOWN 3D CAMERA RIG (PARENT CAMERA TO A 3D NULL FOR SILKY GLIDES)
        </text>
        {/* Perspective Cone */}
        <polygon points="335,148 560,72 560,330" fill="rgba(139,92,246,0.12)" stroke="#8B5CF6" strokeDasharray="6 4" strokeWidth="1.2" />
        {/* 3D Null */}
        <rect x="65" y="128" width="160" height="58" rx="8" fill="#7F1D1D" stroke="#F87171" strokeWidth="1.8" />
        <text x="145" y="154" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF" fontFamily="ui-monospace, monospace">⬡ NULL_CameraRig</text>
        <text x="145" y="172" textAnchor="middle" fontSize="9" fill="#FECACA" fontFamily="ui-monospace, monospace">Animate Z &amp; Y Rot here</text>
        {/* Parent Arrow */}
        <line x1="225" y1="156" x2="278" y2="156" stroke="#E8C87E" strokeWidth="2" />
        <polygon points="278,150 292,156 278,162" fill="#E8C87E" />
        {/* Camera */}
        <rect x="292" y="130" width="96" height="52" rx="8" fill="#1E3A8A" stroke="#60A5FA" strokeWidth="1.8" />
        <text x="340" y="154" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF" fontFamily="ui-monospace, monospace">🎥 35mm</text>
        <text x="340" y="170" textAnchor="middle" fontSize="9" fill="#BFDBFE" fontFamily="ui-monospace, monospace">1-Node Cam</text>
        {/* Z-Depth Planes */}
        <rect x="520" y="126" width="16" height="168" rx="3" fill="#E8C87E" />
        <text x="528" y="114" textAnchor="middle" fontSize="9" fontWeight="700" fill="#E8C87E" fontFamily="ui-monospace, monospace">Z: -180 Pill</text>
        <rect x="595" y="102" width="22" height="216" rx="4" fill="#8B5CF6" />
        <text x="606" y="90" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#C4B5FD" fontFamily="ui-monospace, monospace">Z: 0 UI Card</text>
        <rect x="690" y="84" width="26" height="252" rx="4" fill="#3F3F46" />
        <text x="703" y="72" textAnchor="middle" fontSize="9" fontWeight="700" fill="#A1A1AA" fontFamily="ui-monospace, monospace">Z: +400 BG</text>
        {/* Bottom tip strip */}
        <rect x="24" y="324" width="792" height="54" rx="8" fill="#231B36" stroke="#8B5CF6" />
        <text x="420" y="355" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#FFFFFF" fontFamily="ui-monospace, monospace">
          PRO RULE: Keep tilt restrained (8°–12° Y rotation) + gentle 8% Z push-in so every UI headline stays 100% readable.
        </text>
        {pins.map((p) => (
          <AePin key={p.num} pin={p} active={activePin === p.num} onSelect={() => setActivePin(p.num)} />
        ))}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 840 400" className="w-full h-auto rounded-xl border-2 border-[#E8C87E]/75 bg-[#17171B]">
      {chrome}
      {/* Left: Render Queue */}
      <rect x="20" y="48" width="365" height="328" rx="10" fill="#202026" stroke="#52525B" strokeWidth="1.5" />
      <text x="36" y="72" fontSize="11" fontWeight="700" fill="#E8C87E" fontFamily="ui-monospace, monospace">AE RENDER QUEUE (Cmd/Ctrl + M)</text>
      <rect x="36" y="96" width="333" height="84" rx="8" fill="#17171B" stroke="#E8C87E" />
      <text x="52" y="122" fontSize="11" fontWeight="700" fill="#FFFFFF" fontFamily="ui-monospace, monospace">Apple ProRes 4444 (MASTER)</text>
      <text x="52" y="144" fontSize="10" fill="#E8C87E" fontFamily="ui-monospace, monospace">Channels: RGB + Alpha (Transparent!)</text>
      <text x="52" y="164" fontSize="9.5" fill="#A1A1AA" fontFamily="ui-monospace, monospace">Best for: Overlays, logo stings, handoff</text>
      <rect x="36" y="200" width="333" height="90" rx="8" fill="#17171B" stroke="#3F3F46" />
      <text x="52" y="226" fontSize="10.5" fontWeight="700" fill="#D4D4D8" fontFamily="ui-monospace, monospace">Why NOT export MP4 from AE directly?</text>
      <text x="52" y="248" fontSize="9.5" fill="#A1A1AA" fontFamily="ui-monospace, monospace">• Larger files / weaker compression</text>
      <text x="52" y="268" fontSize="9.5" fill="#A1A1AA" fontFamily="ui-monospace, monospace">• Locks After Effects while rendering</text>
      <text x="202" y="344" textAnchor="middle" fontSize="10" fontWeight="700" fill="#A1A1AA" fontFamily="ui-monospace, monospace">Export Master Here → Compress on Right →</text>

      {/* Right: Media Encoder */}
      <rect x="405" y="48" width="415" height="328" rx="10" fill="#202026" stroke="#8B5CF6" strokeWidth="1.5" />
      <text x="421" y="72" fontSize="11" fontWeight="700" fill="#C4B5FD" fontFamily="ui-monospace, monospace">ADOBE MEDIA ENCODER (Cmd/Ctrl + Alt + M)</text>
      {[
        { y: 96, title: 'Format & Codec', spec: 'H.264 (.mp4) · Match Source High Bitrate', color: '#8B5CF6' },
        { y: 174, title: 'Bitrate Sweet Spot', spec: 'VBR 2-Pass · Target 12–16 Mbps (Max 20)', color: '#34D399' },
        { y: 252, title: 'Audio Loudness Check', spec: 'AAC 48kHz · 320 kbps · Normalize -14 LUFS', color: '#E8C87E' },
      ].map((card) => (
        <g key={card.title}>
          <rect x="421" y={card.y} width="383" height="64" rx="8" fill="#17171B" stroke={card.color} strokeWidth="1.5" />
          <text x="437" y={card.y + 24} fontSize="10.5" fontWeight="700" fill={card.color} fontFamily="ui-monospace, monospace">
            {card.title}
          </text>
          <text x="437" y={card.y + 46} fontSize="11" fontWeight="700" fill="#FFFFFF" fontFamily="ui-monospace, monospace">
            {card.spec}
          </text>
        </g>
      ))}
      <text x="612" y="352" textAnchor="middle" fontSize="10" fontWeight="700" fill="#34D399" fontFamily="ui-monospace, monospace">
        ✓ Ready for TikTok, Meta Ads, YouTube &amp; Portfolio (&lt;15MB)
      </text>
      {pins.map((p) => (
        <AePin key={p.num} pin={p} active={activePin === p.num} onSelect={() => setActivePin(p.num)} />
      ))}
    </svg>
  );
}

interface AfterEffectsInlineDiagramProps {
  panelId: AeVisualPanelId;
  hasAfterEffects: boolean;
  onOpenFullGuide?: () => void;
}

export const AfterEffectsInlineDiagram: React.FC<AfterEffectsInlineDiagramProps> = ({
  panelId,
  hasAfterEffects,
  onOpenFullGuide,
}) => {
  const panel = AE_PANELS.find((p) => p.id === panelId) || AE_PANELS[0];
  const [activePin, setActivePin] = useState<number>(1);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const selectedPinObj = panel.pins.find((p) => p.num === activePin) || panel.pins[0];

  const handleCopy = (idx: number, code: string) => {
    void navigator.clipboard.writeText(code);
    setCopiedIdx(idx);
    window.setTimeout(() => setCopiedIdx(null), 1500);
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-[#2E2247] border-2 border-[#8B5CF6]/65 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
            <Monitor className="w-3.5 h-3.5" />
            <span>
              Annotated After Effects Visual UI Guide ·{' '}
              {hasAfterEffects ? 'AE Mode' : 'Learn AE Visually (No Adobe Needed)'}
            </span>
          </div>
          <h4 className="text-[1rem] font-bold text-ink">{panel.title}</h4>
          <p className="text-[0.8125rem] text-ink-secondary">{panel.subtitle}</p>
        </div>

        {onOpenFullGuide && (
          <button
            type="button"
            onClick={onOpenFullGuide}
            className="tactile-spring inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 text-[0.75rem] font-semibold text-[#F0D49A] hover:border-[#E8C87E] shrink-0"
          >
            <span>All 8 AE Visual Panels</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Offline Annotated Vector UI Diagram */}
      <div className="w-full overflow-x-auto">
        {renderPanelSvg(panel.id, panel.pins, activePin, setActivePin)}
      </div>

      {/* Active Pin Focus Strip */}
      <div
        data-autoread="true"
        data-autoread-text={`Pin ${selectedPinObj.num}: ${selectedPinObj.title}. ${selectedPinObj.plainEnglish}`}
        className="p-3.5 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 flex items-start gap-3"
      >
        <span className="w-7 h-7 rounded-full bg-[#8B5CF6] text-white font-mono text-[0.78125rem] font-bold flex items-center justify-center shrink-0 mt-0.5">
          {selectedPinObj.num}
        </span>
        <div className="space-y-0.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[0.875rem] font-bold text-ink">{selectedPinObj.title}</span>
            {selectedPinObj.shortcut && (
              <span className="font-mono text-[0.6875rem] font-semibold px-2 py-0.5 rounded-md bg-[#2E2247] border border-[#E8C87E]/85 text-[#F0D49A]">
                {selectedPinObj.shortcut}
              </span>
            )}
          </div>
          <p className="text-[0.8125rem] text-ink-secondary leading-relaxed">
            {selectedPinObj.plainEnglish}
          </p>
        </div>
      </div>

      {/* Numbered Callout Legend Grid (All Hover/Click Auto-Readable) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {panel.pins.map((p) => {
          const isAct = p.num === activePin;
          return (
            <button
              key={p.num}
              type="button"
              data-autoread="true"
              data-autoread-text={`${p.num}. ${p.title}. ${p.plainEnglish}`}
              onClick={() => setActivePin(p.num)}
              onMouseEnter={() => setActivePin(p.num)}
              className={`text-left p-3 rounded-xl border-2 transition-colors flex items-start gap-2.5 ${
                isAct
                  ? 'bg-[#8B5CF6]/20 border-[#E8C87E] text-ink'
                  : 'bg-[#42315E] border-[#E8C87E]/55 text-ink-secondary hover:border-[#E8C87E]/90'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full font-mono text-[0.6875rem] font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                  isAct ? 'bg-[#8B5CF6] text-white' : 'bg-[#E8C87E] text-[#140B24]'
                }`}
              >
                {p.num}
              </span>
              <div className="min-w-0">
                <div className="text-[0.8125rem] font-bold text-ink leading-snug">{p.title}</div>
                <p className="text-[0.75rem] text-ink-secondary leading-snug mt-0.5">
                  {p.plainEnglish}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bonus Transform Shortcut Chips on Panel 2 */}
      {panel.id === 'timeline_switches' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {TRANSFORM_SHORTCUTS.map((sc) => (
            <div
              key={sc.key}
              data-autoread="true"
              data-autoread-text={`Shortcut ${sc.key}: ${sc.label}. ${sc.desc}`}
              className="p-2.5 rounded-xl bg-[#42315E] border-2 border-[#E8C87E]/75 text-center space-y-0.5"
            >
              <div className="font-mono text-[0.9375rem] font-extrabold text-[#E8C87E]">
                {sc.key}
              </div>
              <div className="text-[0.75rem] font-bold text-ink">{sc.label}</div>
              <div className="text-[0.6875rem] text-ink-muted">{sc.desc}</div>
            </div>
          ))}
        </div>
      )}

      {/* Copy-Paste Expressions on Panel 6 */}
      {panel.id === 'expressions_mogrts' && (
        <div className="space-y-2.5">
          <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
            Ready-to-Paste After Effects Expressions
          </div>
          <div className="grid grid-cols-1 gap-2.5">
            {AE_EXPRESSIONS.map((ex, idx) => (
              <div
                key={ex.label}
                className="p-3 rounded-xl bg-[#42315E] border-2 border-[#E8C87E]/75 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[0.8125rem] font-bold text-ink">{ex.label}</span>
                    <span className="text-[0.75rem] text-ink-muted ml-2">{ex.why}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(idx, ex.code)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2E2247] border border-[#E8C87E]/85 text-[0.71875rem] font-semibold text-ink shrink-0"
                  >
                    {copiedIdx === idx ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-300" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-2.5 rounded-lg bg-[#17171B] border border-[#3F3F46] font-mono text-[0.71875rem] text-[#EDE9FE] overflow-x-auto leading-relaxed">
                  <code>{ex.code}</code>
                </pre>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Side-by-Side Free Stack Equivalent Box (Always Shown!) */}
      <div
        data-autoread="true"
        data-autoread-text={`${panel.freeEquivalentTitle}. ${panel.freeEquivalentLines.join('. ')}`}
        className="p-4 rounded-xl bg-[#1F4A3A] border-2 border-emerald-500/45 space-y-2"
      >
        <div className="flex items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-wider text-emerald-300 font-bold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{panel.freeEquivalentTitle}</span>
        </div>
        <ul className="space-y-1.5">
          {panel.freeEquivalentLines.map((line, i) => (
            <li key={i} className="text-[0.8125rem] text-ink leading-relaxed flex items-start gap-2">
              <span className="text-emerald-300 font-bold shrink-0">•</span>
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

interface AfterEffectsVisualGuideProps {
  hasAfterEffects: boolean;
  initialPanelId?: AeVisualPanelId;
}

export const AfterEffectsVisualGuide: React.FC<AfterEffectsVisualGuideProps> = ({
  hasAfterEffects,
  initialPanelId = 'workspace',
}) => {
  const [selectedId, setSelectedId] = useState<AeVisualPanelId>(initialPanelId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 font-mono text-[0.6875rem] uppercase tracking-wider text-champagne font-semibold">
            <Layers className="w-3.5 h-3.5" />
            <span>8 Interactive Offline UI Panels · Works With or Without Adobe</span>
          </div>
          <p className="text-[0.8125rem] text-ink-secondary">
            Click or hover any numbered pin on the After Effects diagrams to see exact shortcuts, plain-English tips, and the 1-to-1 free equivalent in DaVinci Resolve, Cavalry, and Rive.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-alabaster-well border-2 border-[#E8C87E]/85">
        {AE_PANELS.map((p) => {
          const active = p.id === selectedId;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              aria-pressed={active}
              className={`tactile-spring px-3 py-1.5 rounded-lg text-[0.75rem] font-semibold border-2 ${
                active
                  ? 'bg-[#8B5CF6]/20 text-[#F0D49A] border-[#E8C87E]/90'
                  : 'text-ink-secondary hover:text-ink border-transparent'
              }`}
            >
              {p.shortLabel}
            </button>
          );
        })}
      </div>

      <AfterEffectsInlineDiagram
        key={selectedId}
        panelId={selectedId}
        hasAfterEffects={hasAfterEffects}
      />
    </div>
  );
};
