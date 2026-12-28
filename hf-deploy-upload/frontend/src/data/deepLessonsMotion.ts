export interface DeepDiveChapter {
  heading: string;
  body: string;
  keyTakeaway: string;
}

export interface SoftwareClickItem {
  tool: string;
  action: string;
  shortcut: string;
}

export interface LessonJargonItem {
  term: string;
  plainEnglish: string;
}

export interface DeepLessonTextbook {
  estimatedReadMinutes: number;
  whyThisGetsYouHired: string;
  chapters: DeepDiveChapter[];
  softwareClickMap: SoftwareClickItem[];
  jargonDecoder: LessonJargonItem[];
  workedExample: {
    title: string;
    scenario: string;
    stepByStepBreakdown: string[];
  };
}

export const DEEP_LESSONS_MOTION: Record<string, DeepLessonTextbook> = {
  'm-1-1': {
    estimatedReadMinutes: 12,
    whyThisGetsYouHired:
      'Every paid social agency judges a junior motion designer within 2 seconds by typography and safe-zone discipline. If your words are readable on a cracked iPhone screen while someone scrolls fast, you immediately beat 80% of applicants.',
    chapters: [
      {
        heading: '1. Why Design & Layout Come Before Animation',
        body: 'Beginners think motion design starts by opening a video editor and moving things around. Professionals know a brutal truth: bad layout in motion is just moving ugliness. If a paused frame of your video does not look like a crisp magazine ad or Apple product card, no amount of fancy easing will save it. That is why pros always build static styleframes in Figma first, lock the typography, contrast, and spacing, and only then animate.',
        keyTakeaway: 'Pause your video at any second: if that single frame does not look like a clean poster, fix the layout before touching keyframes.',
      },
      {
        heading: '2. The Exact Pixel Math of 9:16 Phone Safe Zones',
        body: 'A vertical phone video is 1080 pixels wide by 1920 pixels tall. However, TikTok, Instagram Reels, and YouTube Shorts plaster buttons directly on top of your video. The top 250px holds the Following/For You header and phone status bar. The bottom 420px holds the username, 2 lines of caption text, audio ticker, and Shop Now CTA bar. The right 140px holds the profile bubble, Like heart, Comment bubble, Bookmark, and Share arrow. That leaves a clean central rectangle from Y=250 to Y=1500 and X=60 to X=940. Every headline, product label, and logo MUST live inside that box.',
        keyTakeaway: 'Never place readable text in the top 250px, bottom 420px, or right 140px of a 1080x1920 frame.',
      },
      {
        heading: '3. Typography Rules That Make Text Instantly Expensive',
        body: 'Limit every paid ad to ONE modern geometric or neo-grotesque font family (Inter, Plus Jakarta Sans, Space Grotesk, or Satoshi) in two weights: Bold (700/800) for headlines and Medium (500) for short sub-labels. Keep headlines under 6 words, set size between 84px and 112px at 1080px width, tighten letter-spacing (tracking) to -2% to -4%, and tighten line-height (leading) to 95% to 105%. Whenever text sits over bright or busy video footage, place a soft dark linear gradient scrim (0% to 65% black opacity) behind the text so contrast stays razor-sharp without looking like a harsh black rectangle.',
        keyTakeaway: 'Big tight display headlines (84-112px, -3% tracking, 100% line-height) + soft gradient scrims beat outlined or drop-shadow text every time.',
      },
    ],
    softwareClickMap: [
      { tool: 'Figma', action: 'Create 1080x1920 Vertical Frame', shortcut: 'Press F -> Right panel W: 1080, H: 1920' },
      { tool: 'Figma', action: 'Draw Safe-Zone Guide Boxes', shortcut: 'Press R -> Set Fill Red 20% -> Lock with Ctrl+Shift+L (Win) / Cmd+Shift+L (Mac)' },
      { tool: 'Figma', action: 'Export Crisp Transparent Layers', shortcut: 'Select Layer -> Right panel Export -> PNG 2x or SVG' },
      { tool: 'DaVinci Resolve', action: 'Set 9:16 Vertical Timeline', shortcut: 'File -> Project Settings -> Master Settings -> Check "Use vertical resolution" (1080x1920)' },
    ],
    jargonDecoder: [
      { term: 'Styleframe', plainEnglish: 'A single finished still image showing exactly how a key moment of your animation will look before you animate it.' },
      { term: 'Safe Zone', plainEnglish: 'The middle area of a phone video that never gets covered by TikTok, Instagram, or YouTube UI buttons.' },
      { term: 'Tracking / Letter-Spacing', plainEnglish: 'The horizontal space between letters. Tightening it slightly (-2% to -4%) makes big headlines look bold and modern.' },
      { term: 'Gradient Scrim', plainEnglish: 'An invisible-to-dark soft shadow layer placed behind white text so words stay readable over moving footage.' },
    ],
    workedExample: {
      title: 'Cold-Brew Paid Ad Opening Styleframe (1080x1920)',
      scenario: 'You need a 3-second opening frame for a $4 canned cold brew aimed at remote workers.',
      stepByStepBreakdown: [
        'Create a 1080x1920 frame in Figma and lock red danger rectangles over top 250px, bottom 420px, and right 140px.',
        'Place the cold-brew can slightly below dead-center at 55% frame height so it commands attention.',
        'Put a 2-line headline above the can inside the safe zone: "ZERO CRASH." / "PURE FOCUS." in Inter ExtraBold 96px, -3% tracking, 98% line-height.',
        'Add a soft radial dark glow behind the text and a small pill badge ("200MG CLEAN CAFFEINE") 32px above the headline.',
        'Zoom out to 25% scale: if you can read every word in 1 second without squinting, export the layers cleanly at 2x PNG.',
      ],
    },
  },

  'm-1-2': {
    estimatedReadMinutes: 11,
    whyThisGetsYouHired:
      'Agencies share project files between teammates. A clean timeline built with grouped containers, single master controllers, and crisp masked reveals lets you execute client revisions in 2 minutes instead of rebuilding from scratch.',
    chapters: [
      {
        heading: '1. Containers: Precomps (After Effects) & Compound Clips (Resolve)',
        body: 'Imagine you built a 5-star customer review badge made of a white pill background, 5 gold star icons, a customer quote, and a verified checkmark. That is 8 separate layers. If you animate all 8 individually, shifting the badge 100px up later becomes a nightmare. Grouping them into a Precomp (After Effects) or Compound Clip / Group (DaVinci Resolve & Cavalry) turns all 8 layers into ONE neat box that you can scale, slide, or duplicate effortlessly.',
        keyTakeaway: 'Group related UI elements into named containers (`01_HookCard`, `02_ReviewPill`, `03_CTA_Lockup`) before animating.',
      },
      {
        heading: '2. Track Mattes & Masks: How Pro Text Rises Out of Thin Air',
        body: 'Beginners fade text in from 0% to 100% opacity. That immediately screams beginner PowerPoint. Pros use a Track Matte (or Rectangle Mask): you draw an invisible rectangular window right where the headline will rest, link the text layer to that window, and start the text 120px below the window. Because the text is outside the window, it is completely invisible. As it slides upward into the window over 12 frames, it cleanly slices into view as if rising from behind an invisible razor blade.',
        keyTakeaway: 'Masked Y-slide reveals look 10x sharper and more editorial than basic opacity fades.',
      },
      {
        heading: '3. Null Objects & Parenting: Moving 10 Layers With 1 Handle',
        body: 'In real ads, you often want the product, headline, and background badge to drift upward together by 5% for subtle camera life. Never keyframe all 3 separately. Create a Null Object (an invisible empty handle in After Effects/Cavalry) or a downstream Transform node (in DaVinci Resolve Fusion), parent all 3 layers to it, and animate only the single controller. Change one curve and the entire scene responds in sync.',
        keyTakeaway: 'Parent child layers to a single Null/Transform controller whenever multiple items share a camera move or exit.',
      },
    ],
    softwareClickMap: [
      { tool: 'DaVinci Resolve', action: 'Group layers into Compound Clip', shortcut: 'Select clips -> Right-click -> New Compound Clip' },
      { tool: 'DaVinci Resolve Fusion', action: 'Add Rectangle Mask to Text+', shortcut: 'Click Rectangle icon -> Drag output into blue Mask input on Text+ node' },
      { tool: 'After Effects', action: 'Precompose selected layers', shortcut: 'Ctrl+Shift+C (Win) / Cmd+Shift+C (Mac)' },
      { tool: 'After Effects', action: 'Create Null Object & Parent', shortcut: 'Layer -> New -> Null Object -> Drag layer Pick Whip onto Null' },
    ],
    jargonDecoder: [
      { term: 'Precomp / Compound Clip', plainEnglish: 'A folder-layer that bundles multiple layers into one clean movable unit.' },
      { term: 'Track Matte / Alpha Mask', plainEnglish: 'An invisible stencil shape that decides which part of another layer is visible.' },
      { term: 'Null Object', plainEnglish: 'An invisible control handle that never renders in the final video; used to move parented layers together.' },
      { term: 'Parenting', plainEnglish: 'Linking one or more layers to a master layer so whenever the master moves, scales, or rotates, the children follow.' },
    ],
    workedExample: {
      title: 'Editorial 2-Line Masked Headline Reveal',
      scenario: 'Reveal "DESIGNED FOR" / "ALL-DAY FOCUS" cleanly without opacity fade.',
      stepByStepBreakdown: [
        'Place Line 1 and Line 2 as separate text layers stacked vertically.',
        'Draw a Rectangle Mask tightly framing the final resting position of Line 1 and another for Line 2.',
        'At Frame 0, move both text layers straight down 110px so they sit hidden just outside their masks.',
        'At Frame 12 (Line 1) and Frame 16 (Line 2), move them back to Y=0 inside the masks.',
        'Parent both layers to a single Master Null and give the Null a subtle 100% -> 104% slow scale drift over 3 seconds.',
      ],
    },
  },

  'm-1-3': {
    estimatedReadMinutes: 14,
    whyThisGetsYouHired:
      'Easing curves are literally the entire difference between a $15/hr freelancer and a $95,000/yr agency Motion Designer. Your classical animation degree already taught you slow-in and slow-out; this lesson translates that instinct directly into commercial Speed/Spline Graphs.',
    chapters: [
      {
        heading: '1. Why Linear Motion & Default F9 Look Amateur',
        body: 'When you drop two keyframes in any software, the computer calculates Linear interpolation: identical distance every single frame. That looks like a robot arm. Pressing F9 (Easy Ease) improves it slightly to a symmetric bell curve (33% out, 33% in), which still feels sluggish and mushy in modern paid ads. Commercial motion is asymmetric: explosive acceleration at launch, followed by a long, silky magnetic settle into place.',
        keyTakeaway: 'Never leave keyframes Linear or default symmetric F9. Always sculpt your Speed/Spline graph.',
      },
      {
        heading: '2. The 3 Commercial Easing Recipes You Will Use 90% of the Time',
        body: 'Recipe A (The Snap-In Entrance): 10 to 14 frames long. Outgoing influence 20%, Incoming influence 85%. Use for headlines, product reveals, and UI cards entering the screen. Recipe B (The Whip Exit): 8 to 10 frames long. Outgoing influence 85%, Incoming influence 15%. Starts gently and accelerates violently off-screen. Recipe C (The Tactile Overshoot): 14 frames total; hits 103% of target at frame 9, then glides back smoothly to 100% by frame 14. Use sparingly on badges, buttons, and playful DTC products.',
        keyTakeaway: 'Snap-In (20% out / 85% in) for entrances, Whip-Out (85% out / 15% in) for exits, 3% Overshoot for tactile pops.',
      },
      {
        heading: '3. Speed Graph vs. Value Graph (Know Both Cold)',
        body: 'After Effects has two graph modes, and hiring managers ask about the difference. The Speed Graph is your speedometer (pixels per second): tall spike = fast, zero = stopped. Use it to sculpt asymmetric snap-in curves on spatial Position moves without bending the path. The Value Graph is your literal map (actual X/Y pixels, Scale %, or Rotation degrees over time): flat line = stopped, steep slope = fast. Switch to the Value Graph (and Right-click Position -> Separate Dimensions) whenever you want clean overshoots (like 0% -> 106% -> 100% scale) or exact cubic-bezier curves to hand off to web developers.',
        keyTakeaway: 'Use Speed Graph for fast velocity shaping on paths; use Value Graph (with Separated Dimensions) for precise overshoots and CSS cubic-bezier handoff.',
      },
      {
        heading: '4. Frame Budgets at 30fps vs 60fps',
        body: 'Beginners make animations take 1.5 to 2.0 seconds, which feels painfully slow on TikTok or product launches. Memorize these pro durations: Micro UI hover or button click = 0.15s to 0.22s (5 to 7 frames at 30fps). Headline or card entrance = 0.35s to 0.50s (11 to 15 frames at 30fps). Full scene transition wipe = 0.25s to 0.40s (8 to 12 frames at 30fps). Stagger delay between consecutive items = 2 to 4 frames.',
        keyTakeaway: 'If an animation feels sluggish, cut its duration in half first before tweaking anything else.',
      },
    ],
    softwareClickMap: [
      { tool: 'DaVinci Resolve Fusion', action: 'Open Spline Curve Editor', shortcut: 'Click "Spline" top-right -> Check property -> Ctrl+A -> Press S -> Drag handles' },
      { tool: 'After Effects', action: 'Switch Speed Graph vs Value Graph', shortcut: 'Select keyframes -> F9 -> Shift+F3 -> Right-click graph -> Edit Speed Graph or Edit Value Graph' },
      { tool: 'After Effects', action: 'Separate X/Y Position for Value Graph', shortcut: 'Right-click Position -> Separate Dimensions' },
      { tool: 'GMNI PRSM Lab', action: 'Practice curves live in-app', shortcut: 'Open Tools & Live Apps -> Speed Graph Sandbox' },
    ],
    jargonDecoder: [
      { term: 'Keyframe', plainEnglish: 'A timestamped bookmark telling software where an object starts or ends (Position, Scale, Rotation, Opacity).' },
      { term: 'Speed Graph', plainEnglish: 'A speedometer chart showing how fast an object moves over time. A tall spike on the left sloping down to flat on the right means fast snap-in and silky settle.' },
      { term: 'Value Graph', plainEnglish: 'A literal position/scale/rotation chart over time. Steep slope = fast, flat line = stopped. Essential for sculpting clean bounce overshoots and matching web cubic-bezier curves.' },
      { term: 'Cubic-Bezier', plainEnglish: 'The 4-number math formula (e.g., cubic-bezier(0.22, 1, 0.36, 1)) that translates your After Effects easing curve directly into website and app code.' },
      { term: 'Influence %', plainEnglish: 'How strongly a Bezier handle pulls the speed curve. 80-85% incoming influence creates the luxury commercial glide.' },
      { term: 'Stagger', plainEnglish: 'Offsetting identical animations by 2 to 4 frames each so elements cascade cleanly instead of popping in as one clunky block.' },
    ],
    workedExample: {
      title: 'Snappy 3-Card Feature Cascade (30fps)',
      scenario: 'Animate 3 feature badges sliding up cleanly in under 0.8 seconds total.',
      stepByStepBreakdown: [
        'Place Card 1, Card 2, and Card 3 in their final positions at Frame 12, Frame 15, and Frame 18.',
        'At Frame 0, Frame 3, and Frame 6, shift each card 180px downward and set Opacity to 0% (fading to 100% by frame 4 of each move).',
        'Open the Speed/Spline Graph, select all ending Position keyframes, and pull their incoming handles left to ~85% influence.',
        'Play back at real speed: the 3 cards should snap upward like a deck of cards being dealt smoothly onto a table.',
      ],
    },
  },

  'm-2-1': {
    estimatedReadMinutes: 13,
    whyThisGetsYouHired:
      'Performance marketing agencies do not pay for pretty art; they pay for Thumb-Stop Rate (3-second view rate) and Click-Through Rate. Knowing the 5-beat direct-response formula turns you from a decorator into a revenue generator.',
    chapters: [
      {
        heading: '1. The 3-Second Thumb-Stop Law',
        body: 'On Meta, TikTok, and YouTube Shorts, media buyers track "Hook Rate" (the percentage of viewers who watch past 3 seconds). Anything under 25% fails; 35%+ prints money. To hit 35%+, Frame 1 (00:00.00) must NEVER be black, blurred, or a slow logo fade. Frame 1 must open mid-action with high visual contrast, a curiosity or pain-point headline (max 5 words), and an immediate pattern interrupt within the first 0.8 seconds.',
        keyTakeaway: 'Start mid-motion on Frame 1. Save the brand logo for the final 2.5 seconds.',
      },
      {
        heading: '2. The 5-Beat Direct-Response Ad Blueprint (20 to 30 Seconds)',
        body: 'Beat 1 (0:00-0:03 Hook): Call out the exact pain or bold visual payoff. Beat 2 (0:03-0:07 Agitate/Context): Show the frustrating "old way" briefly. Beat 3 (0:07-0:17 Product Hero Demo): Show 2 to 3 concrete features with visual callouts (one visual change every 2 seconds). Beat 4 (0:17-0:22 Social Proof): Pop in a 5-star review badge, customer count, or quick Before/After metric. Beat 5 (0:22-0:26 Offer & CTA): Hold cleanly on the product + offer ("20% Off First Order") + clear button ("Shop Now").',
        keyTakeaway: 'Change the visual energy every 1.8 to 2.5 seconds so the viewer never gets bored.',
      },
      {
        heading: '3. Modular Hook Swapping, Test Weeks vs. Scale Weeks',
        body: 'Real remote DTC paid-ad teams run at two distinct speeds. In Test Weeks, speed and hypothesis volume win: you ship 3 to 4 concepts per week, each with 4 to 6 quick modular variants (3 different 0:00-0:03 hooks, 2 CTA swaps, and 9:16 + 4:5 exports) so media buyers can discover what converts. In Scale Weeks, once a winning angle emerges, you invest high craft: tighter curves, cleaner sound design, localized cuts, and fresh visual hooks to fight Creative Fatigue (when an audience gets bored of seeing the same ad and costs spike).',
        keyTakeaway: 'Build every timeline with a swappable 0:00-0:03 intro block and a swappable CTA outro so you can ship 4 to 6 variants in 20 minutes.',
      },
      {
        heading: '4. The 5 Paid-Ad Metrics That Decide Your Paycheck',
        body: 'Remote paid-ad hiring managers expect you to read performance data and know which exact edit fixes which drop-off: (1) Hook Rate (3-second views / impressions, target 30%+): if low, rebuild seconds 0:00-0:03 with sharper contrast and mid-action motion. (2) Hold Rate (15-second views / ThruPlay, target 10-15%+): if Hook Rate is high but Hold Rate crashes, your middle body (0:03-0:15) is too slow; tighten jump cuts and add visual callouts every 2 seconds. (3) CTR (Click-Through Rate, target 1%+): if people watch but do not click, sharpen the offer clarity and final CTA card. (4) CPA / CAC (Cost Per Acquisition): how much ad spend it costs to win one buyer. (5) ROAS (Return on Ad Spend): revenue earned per $1 of ad spend (e.g., 3.0x ROAS = $3 back per $1 spent).',
        keyTakeaway: 'Low Hook Rate = fix 0-3s. Low Hold Rate = tighten 3-15s pacing. Low CTR = fix the offer & CTA. Speaking this language wins remote paid-ad offers.',
      },
    ],
    softwareClickMap: [
      { tool: 'DaVinci Resolve', action: 'Drop Pacing Beat Markers every 2s', shortcut: 'Press M at 0:00, 0:02, 0:04, 0:06...' },
      { tool: 'DaVinci Resolve', action: 'Duplicate Timeline for Hook B & C', shortcut: 'Right-click Timeline in Media Pool -> Duplicate Timeline' },
      { tool: 'Meta Ad Library', action: 'Study real active winning ads', shortcut: 'Open Tools & Live Apps -> Live Web Apps -> Meta Ad Library' },
    ],
    jargonDecoder: [
      { term: 'Thumb-Stop / Hook Rate', plainEnglish: 'Percentage of scrollers who stop and watch at least the first 3 seconds of a paid ad (strong benchmark: 30%+).' },
      { term: 'Hold Rate (ThruPlay)', plainEnglish: 'Percentage of viewers who keep watching through 15 seconds (or the end). Low Hold Rate means your middle pacing is dragging.' },
      { term: 'CTR (Click-Through Rate)', plainEnglish: 'Percentage of viewers who actually tap your ad link. Low CTR with high Hold Rate means your final offer or CTA is unclear.' },
      { term: 'CPA / CAC & ROAS', plainEnglish: 'CPA/CAC = how many ad dollars it costs to get one customer. ROAS = Return on Ad Spend (e.g., 3x ROAS means $3 in sales for every $1 spent on ads).' },
      { term: 'Creative Fatigue', plainEnglish: 'When the same audience sees an ad too many times, stops clicking, and ad costs rise—fixed by swapping fresh 3-second hooks.' },
      { term: 'Pattern Interrupt', plainEnglish: 'A sudden visual shift (scale snap, split wipe, bold color pop, or unexpected motion) that breaks automatic scrolling.' },
      { term: 'Direct-Response Ad', plainEnglish: 'An ad engineered to trigger an immediate measurable action (click, sign-up, purchase) rather than vague brand awareness.' },
      { term: 'CTA (Call To Action)', plainEnglish: 'The final explicit instruction telling the viewer what to do next ("Shop Now", "Try Free", "Get 20% Off").' },
    ],
    workedExample: {
      title: '24-Second Wireless Ergonomic Mouse Paid Ad',
      scenario: 'Build a modular 3-hook ad pack for a $79 ergonomic mouse.',
      stepByStepBreakdown: [
        'Hook A (0:00-0:03): Split screen showing cramped wrist pain vs. sleek floating mouse with bold text "YOUR WRIST HATES YOUR MOUSE."',
        'Hook B (0:00-0:03): Extreme fast zoom-out from the glowing scroll wheel with text "54 GRAMS. ZERO WRIST PAIN."',
        'Body (0:03-0:18): Cut every 2 seconds across 3 animated callouts (54g feather weight, 90-hour battery bar filling up, silent click waveform).',
        'Proof (0:18-0:21): Snappy 4.9-star review pill popping in with 12-frame 85% curve.',
        'CTA (0:21-0:24): Clean product lockup + "Try Risk-Free 30 Days" + high-contrast button inside the 9:16 safe zone.',
      ],
    },
  },

  'm-2-2': {
    estimatedReadMinutes: 10,
    whyThisGetsYouHired:
      'Every paid media buyer launches ads simultaneously in 9:16 (Reels/TikTok/Shorts) and 4:5 (Instagram/Facebook Feed). Delivering clean multi-aspect ratios plus crisp UGC motion overlays proves you are production-ready on Day 1.',
    chapters: [
      {
        heading: '1. The Inner 4:5 Framing Trick',
        body: 'A 9:16 vertical video is 1080x1920. A 4:5 feed video is 1080x1350. Notice they share the exact same 1080px width, and 1920 minus 1350 equals 570px (285px top + 285px bottom). If you place two horizontal guide lines at Y=285 and Y=1635 while designing your 9:16 master, and keep your main subject and hero headline inside that center box, converting to 4:5 takes 3 minutes instead of re-animating every shot.',
        keyTakeaway: 'Design 9:16 with a centered 1080x1350 inner safe frame so 4:5 adaptation is fast and lossless.',
      },
      {
        heading: '2. Turning Raw Phone UGC Into Agency-Grade Paid Ads',
        body: 'Brands send raw iPhone clips of creators talking to camera (User-Generated Content / UGC). Raw talking heads lose viewers fast. Your job is to tighten every breath/pause (jump-cut every 1.5-2.5s), add high-contrast 2-to-4-word active captions in the safe zone, and animate clean Figma graphic overlays (review cards, comparison ticks, arrow callouts, product cutouts) right when the speaker mentions a benefit.',
        keyTakeaway: 'Tight jump cuts + crisp active captions + timed graphic proof pills turn a $100 phone clip into a top-performing ad.',
      },
    ],
    softwareClickMap: [
      { tool: 'DaVinci Resolve', action: 'Change duplicated timeline to 4:5', shortcut: 'Right-click Timeline -> Timelines -> Timeline Settings -> Custom 1080x1350' },
      { tool: 'DaVinci Resolve', action: 'Tighten pauses fast', shortcut: 'Press B (Blade) or Ctrl+B (Split) -> Shift+Backspace (Ripple Delete)' },
      { tool: 'Figma', action: 'Design UGC overlay badges', shortcut: 'Create 900x220 rounded pill cards -> Export PNG 2x with transparent background' },
    ],
    jargonDecoder: [
      { term: '4:5 Aspect Ratio', plainEnglish: '1080x1350 tall rectangle format that occupies the maximum screen height allowed in Instagram and Facebook feeds.' },
      { term: 'UGC (User-Generated Content)', plainEnglish: 'Authentic phone-shot videos of real people demonstrating or reviewing a product.' },
      { term: 'Ripple Delete', plainEnglish: 'Deleting a dead pause on a video timeline while automatically sliding all following clips left to close the gap.' },
    ],
    workedExample: {
      title: '9:16 to 4:5 UGC Skincare Ad Upgrade',
      scenario: 'Adapt a 20s creator clip into both Reels (9:16) and Meta Feed (4:5).',
      stepByStepBreakdown: [
        'Cut every "um" and dead breath from the raw clip so pacing stays brisk.',
        'Drop clean 3-word active captions centered at Y=1320 (safe in both 9:16 and 4:5).',
        'Pop in a Figma 5-star badge at 0:04 and a "30-Day Glow Guarantee" pill at 0:15.',
        'Duplicate timeline -> set to 1080x1350 -> nudge any top logo 40px inward -> export both versions cleanly.',
      ],
    },
  },

  'm-2-3': {
    estimatedReadMinutes: 11,
    whyThisGetsYouHired:
      'Most junior reels are either dead silent or ruined by harsh, poorly mixed audio. Clean sound design and -14 LUFS loudness immediately make your animations feel tactile, rhythmic, and twice as expensive.',
    chapters: [
      {
        heading: '1. The 3-Layer Audio Stack',
        body: 'Professional commercial audio always separates into 3 clean tracks: Track 1 is Voiceover (the boss, peaking between -6dB and -3dB so every syllable is crystal clear). Track 2 is Sound Effects / SFX (soft whooshes, tactile UI clicks, subtle sub-hits sitting between -12dB and -16dB to give motion physical weight). Track 3 is Music Bed (sitting at -18dB to -22dB under speech, rising slightly to -10dB during music-only beats).',
        keyTakeaway: 'Never let music fight the voiceover. Keep VO at -6dB, SFX at -14dB, and music ducked to -18dB under speech.',
      },
      {
        heading: '2. Anticipating the Beat by 1 to 2 Frames',
        body: 'Human ears process sound slightly faster than eyes process motion. When you place a visual wipe or text snap 1 to 2 frames BEFORE the musical kick/snare hit, your brain perceives them as locking together with maximum punch. Also match sound texture to visual size: tiny UI buttons get crisp quiet clicks; big full-screen wipes get soft airy whooshes.',
        keyTakeaway: 'Snap visual hits 1 to 2 frames ahead of audio peaks, and keep SFX subtle enough that you feel them more than hear them.',
      },
      {
        heading: '3. Loudness Normalization (-14 LUFS)',
        body: 'If you export too quiet, viewers scroll past; if you export clipping red above 0dB, speakers distort harshly. Always normalize your master export to -14 LUFS with a True Peak ceiling of -1.0 dBTP. That is the exact standard for YouTube, Instagram, TikTok, and Vimeo.',
        keyTakeaway: 'Set Deliver -> Audio -> Normalize to -14 LUFS (YouTube/Web standard) on every single export.',
      },
    ],
    softwareClickMap: [
      { tool: 'DaVinci Resolve Fairlight', action: 'Balance 3 audio tracks', shortcut: 'Click Music Note tab -> Adjust Track Faders (A1 VO, A2 SFX, A3 Music)' },
      { tool: 'DaVinci Resolve Deliver', action: 'Auto-normalize to -14 LUFS', shortcut: 'Deliver tab -> Audio -> Check "Normalize Audio" -> YouTube (-14 LUFS)' },
      { tool: 'Free SFX Library', action: 'Download royalty-free whooshes & clicks', shortcut: 'pixabay.com/sound-effects -> Search "soft whoosh", "ui click", "riser"' },
    ],
    jargonDecoder: [
      { term: 'LUFS', plainEnglish: 'Loudness Units Full Scale: how humans actually perceive overall volume. -14 LUFS is the universal social/web target.' },
      { term: 'Audio Ducking', plainEnglish: 'Automatically lowering background music volume whenever a voiceover speaks so words stay crystal clear.' },
      { term: 'Clipping', plainEnglish: 'Ugly crackling distortion that happens when audio meters hit red above 0dB.' },
    ],
    workedExample: {
      title: '15-Second SaaS Ad Audio Pass',
      scenario: 'Bring a silent UI motion ad to life in 10 minutes.',
      stepByStepBreakdown: [
        'Drop a clean 120 BPM electronic bed on Track A3 and mark every strong downbeat with M.',
        'Place your Cloud Neural Voiceover (from AI Copilots -> Commercial Voiceover Studio) on Track A1 at -6dB and duck Track A3 to -19dB under speech.',
        'Add a soft whoosh (-14dB) on the opening card slide, a crisp tactile click (-12dB) on the cursor tap, and a gentle riser (-15dB) into the final CTA.',
        'Export with Normalize Audio set to -14 LUFS and listen once on phone speakers to verify clarity.',
      ],
    },
  },

  'm-3-1': {
    estimatedReadMinutes: 12,
    whyThisGetsYouHired:
      'Tech, AI, and SaaS startups pay $85k to $130k+ for remote Motion Designers who can make software interfaces look clean, futuristic, and effortless in launch videos.',
    chapters: [
      {
        heading: '1. Why Raw Screen Recordings Ruin Tech Launch Videos',
        body: 'Recording a messy browser window with 20 tiny tabs, blurry text, and choppy 30fps mouse movement immediately looks cheap. Instead, pros recreate ONLY the hero UI card cleanly in Figma at 2x/3x scale, strip away 70% of clutter (keep only 1 bold metric, 1 clean chart, and 1 CTA), and animate the separated pieces at 60fps.',
        keyTakeaway: 'Simplify the UI by 70% in Figma so viewers read the product value in 2 seconds instead of squinting at tiny spreadsheets.',
      },
      {
        heading: '2. The 60fps UI Choreography Formula',
        body: 'Real screens run at 60-120fps, so always set SaaS UI timelines to 60fps. Animate in a logical user-flow cascade: (1) Container shell scales up from 94% -> 100% with opacity 0% -> 100%, (2) 3 frames later, headline and KPI numbers glide up out of masks, (3) 4 frames later, chart bars/lines draw smoothly left-to-right, (4) CTA button catches a subtle light glint.',
        keyTakeaway: 'Animate UI in 60fps using logical 2-to-4-frame staggered cascades that mirror how the eye reads top-to-bottom.',
      },
    ],
    softwareClickMap: [
      { tool: 'Figma', action: 'Split UI into animatable layers', shortcut: 'Separate Background Card, Header, Chart, Button -> Export 3x PNG or SVG' },
      { tool: 'DaVinci Resolve', action: 'Set 60fps Timeline', shortcut: 'Project Settings -> Timeline Frame Rate -> 60 fps' },
      { tool: 'After Effects', action: 'Keep SVG vectors razor-sharp on zoom', shortcut: 'Toggle the Sun icon (Continuously Rasterize) on every vector layer' },
    ],
    jargonDecoder: [
      { term: '60fps', plainEnglish: '60 frames per second: double standard video smoothness, matching real computer/phone screens for crisp UI motion.' },
      { term: 'Continuously Rasterize', plainEnglish: 'An After Effects switch (sun icon) that redraws vector art sharply even when zoomed in 400%.' },
      { term: 'UI Simplification', plainEnglish: 'Removing tiny distracting dashboard text when recreating an app screen for video so the main message pops.' },
    ],
    workedExample: {
      title: 'AI Analytics Card 6-Second Reveal',
      scenario: 'Animate a startup KPI dashboard card for a Product Hunt launch trailer.',
      stepByStepBreakdown: [
        'Rebuild just the hero revenue card in Figma with huge numbers ("$142.8K", "+38%"), 5 clean bar columns, and a glowing violet CTA.',
        'Export each part separately at 3x PNG and import into a 1920x1080 60fps timeline.',
        'Cascade entrance: Card shell (f0) -> Headline (f4) -> 5 bars growing upward staggered 2 frames apart (f8-f16) -> Subtle number counter roll-up.',
      ],
    },
  },

  'm-3-2': {
    estimatedReadMinutes: 11,
    whyThisGetsYouHired:
      'Linear, Stripe, Vercel, and Apple popularized the tilted 3D glass UI camera glide. Mastering subtle 3D depth and realistic cursor clicks puts your portfolio straight into the top tier of SaaS launch reels.',
    chapters: [
      {
        heading: '1. Restraint Is Everything in 3D UI Cameras',
        body: 'Beginners rotate UI cards 60 degrees sideways so the text becomes unreadable. Pros stay between 6 and 14 degrees of Y/X tilt, add a soft ambient drop shadow and subtle parallax layer floating 40px in front of the main card, and push the camera slowly forward by 5% to 10%. That slight parallax creates immediate Apple-commercial depth without sacrificing legibility.',
        keyTakeaway: 'Keep 3D UI tilt between 6 and 14 degrees and float 1 callout pill slightly forward in Z-space for instant depth.',
      },
      {
        heading: '2. Anatomy of a Believable Simulated Cursor',
        body: 'Never slide a cursor in a straight line. Give its path a gentle human arc, decelerate smoothly onto the button (85% incoming curve), hold still for 4 frames (the human pause), dip Scale from 100% -> 86% -> 100% over 6 frames (the physical click), and trigger the button glow + modal pop on the exact bottom frame of the dip.',
        keyTakeaway: 'Curved arc + 4-frame hover pause + 86% click dip + instant UI reaction + crisp click SFX = senior UI craft.',
      },
    ],
    softwareClickMap: [
      { tool: 'DaVinci Resolve Fusion', action: 'Tilt UI cleanly in 3D', shortcut: 'Shift+Space -> Add "DVE" node -> Set Y Rotation -10, animate Z slightly' },
      { tool: 'After Effects', action: 'Build 3D Camera Rig', shortcut: 'Enable 3D cube on layers -> Add 35mm Camera -> Parent Camera to 3D Null' },
    ],
    jargonDecoder: [
      { term: 'Parallax Depth', plainEnglish: 'Placing foreground badges closer to the camera than the background card so they shift at slightly different speeds when the camera moves.' },
      { term: 'DVE Node', plainEnglish: 'Digital Video Effects node in DaVinci Resolve Fusion that lets you tilt, rotate, and push 2D UI layers cleanly in 3D space.' },
    ],
    workedExample: {
      title: 'Tilted Glass Modal Trigger Shot (4 Seconds)',
      scenario: 'Show a user clicking "Generate Report" on a tilted dark-mode SaaS app.',
      stepByStepBreakdown: [
        'Tilt the main dashboard UI -9 degrees on Y using DVE (Resolve) or 3D Camera (AE) with a slow 6% push-in.',
        'Animate a crisp vector cursor gliding in a soft arc to the violet CTA button.',
        'At 0:01.15, dip cursor scale to 86% for 3 frames, fire a -12dB click SFX, and pop the result modal 30px forward in Z-space.',
      ],
    },
  },

  'm-4-1': {
    estimatedReadMinutes: 10,
    whyThisGetsYouHired:
      'Product design teams at tech companies hire Motion Designers specifically to ship lightweight Lottie JSON animations directly into React and iOS/Android apps. Knowing Lottie bridges you straight into high-paying product teams.',
    chapters: [
      {
        heading: '1. Why Apps Use Lottie Instead of Video or GIF',
        body: 'A 3-second transparent video can weigh 8MB and look blurry on Retina displays. A Lottie `.json` file is pure vector math (coordinates + Bezier curves), usually weighing 10KB to 50KB, scaling infinitely sharp on any 4K monitor or iPhone, and letting engineers play, pause, scrub, or reverse it in 2 lines of code.',
        keyTakeaway: 'Lottie turns your motion design into lightweight, infinitely sharp production app code (<50KB).',
      },
      {
        heading: '2. What Works (and What Breaks) in Lottie + Modern dotLottie (.lottie)',
        body: 'SAFE & FAST: Vector Shape Paths, Trim Paths (line drawing), Position, Scale, Rotation, Opacity, simple Masks, solid fills/strokes. AVOID: Raster effects (Gaussian Blur, Drop Shadow, Glow), 3D layers, heavy expressions, and embedded PNG photos (they bloat file size and break on mobile). Modern 2026 teams also ship dotLottie (.lottie) files: a zipped container that bundles JSON + assets up to 80% smaller, uses the shared ThorVG renderer for identical playback on Web/iOS/Android, supports Lottie Slots for live light/dark theme color swapping, and now includes basic State Machines.',
        keyTakeaway: 'Stick strictly to vector shapes, transforms, and Trim Paths, target under 50KB, and export .lottie (dotLottie) when engineers want smaller bundles and theming.',
      },
    ],
    softwareClickMap: [
      { tool: 'Lottie Creator (Free Web)', action: 'Create & export .json or .lottie in-app', shortcut: 'Open Tools & Live Apps -> Live Web Apps -> Lottie Creator' },
      { tool: 'After Effects', action: 'Export via LottieFiles Plugin', shortcut: 'Window -> Extensions -> LottieFiles -> Render -> Download .lottie or JSON' },
    ],
    jargonDecoder: [
      { term: 'Lottie JSON', plainEnglish: 'A tiny text file describing vector animation math so websites and mobile apps render it live at 60fps.' },
      { term: 'dotLottie (.lottie)', plainEnglish: 'The modern zipped Lottie container format: much smaller than raw JSON, renders identically across platforms via ThorVG, and supports theme slots and state machines.' },
      { term: 'Trim Paths', plainEnglish: 'An animator that reveals or erases a vector stroke from 0% to 100%, perfect for checkmarks and loaders.' },
    ],
    workedExample: {
      title: 'Sub-25KB Success Checkmark Lottie',
      scenario: 'Build a crisp payment-confirmed icon for an app developer.',
      stepByStepBreakdown: [
        'Create a 120x120 artboard in Lottie Creator (embedded right inside GMNI PRSM).',
        'Draw a circle stroke and animate Trim End from 0% to 100% over 14 frames with 85% ease-out.',
        'At frame 10, draw the checkmark path with Trim End 0% -> 100% and a subtle 104% -> 100% scale settle.',
        'Export JSON, confirm file size <25KB, and write a 3-line handoff note (trigger: onSuccess, loop: false, 60fps).',
      ],
    },
  },

  'm-4-2': {
    estimatedReadMinutes: 12,
    whyThisGetsYouHired:
      'Rive is exploding across Duolingo, Spotify, and AI startups because it lets motion designers build real interactive State Machines (hover, click, drag, loading) without waiting on engineers to code every transition.',
    chapters: [
      {
        heading: '1. Timelines vs. State Machines',
        body: 'In normal video software, animation is a straight line from start to finish. In Rive, you build small reusable animation states (like `Idle`, `Hover`, `Pressed`, `Success`) and wire them together in a visual flowchart called a State Machine. When a user moves their mouse over your icon, the State Machine smoothly blends from `Idle` into `Hover` in real time, even mid-animation.',
        keyTakeaway: 'A Rive State Machine turns your animation into a living interactive component that reacts to real user input.',
      },
      {
        heading: '2. The 3 State Machine Inputs Every Pro Uses',
        body: 'Boolean (`isHover`, `isActive`): true/false switches for hover and toggle states. Trigger (`onClick`, `onSuccess`): one-shot fireworks that fire an animation once and return cleanly. Number (`progress`, `level`): drives continuous motion like a 0-100 loading ring or rating slider. Always add a 150ms to 200ms Blend Duration on transition arrows so rapid mouse hovering never snaps abruptly.',
        keyTakeaway: 'Use Boolean for hover/toggle, Trigger for clicks, Number for progress, and always set 150-200ms transition blending.',
      },
      {
        heading: '3. Rive Data Binding & Responsive Layouts (The 2026 Product Edge)',
        body: 'What separates Rive from older animation formats is Data Binding: engineers can connect live app data (real user names, live dollar amounts, progress numbers, theme colors, and images) directly into your Rive file at runtime without you ever re-exporting a new animation. Combined with Rive Responsive Layouts and binary .riv files (often 10x to 15x smaller than equivalent JSON, e.g. 16KB vs 240KB), product teams treat Rive as live UX infrastructure rather than decoration.',
        keyTakeaway: 'Mentioning Rive Data Binding and binary .riv performance in product interviews immediately signals senior-level awareness.',
      },
    ],
    softwareClickMap: [
      { tool: 'Rive (Free Web)', action: 'Open Rive directly inside GMNI PRSM', shortcut: 'Tools & Live Apps -> Live Web Apps -> Rive' },
      { tool: 'Rive', action: 'Add State Machine Input', shortcut: 'Animate mode -> State Machine -> Click "+" next to Inputs (Boolean / Trigger / Number)' },
      { tool: 'Rive', action: 'Bind Live App Data', shortcut: 'Data Panel -> Create View Model -> Bind Text/Number/Color property to artboard layer' },
      { tool: 'Rive', action: 'Share Live Interactive Portfolio Link', shortcut: 'Export -> Share Link (embeds live interactive canvas)' },
    ],
    jargonDecoder: [
      { term: 'State Machine', plainEnglish: 'A visual wiring diagram connecting multiple short animation clips so they smoothly switch based on user clicks or hovers.' },
      { term: 'Rive Data Binding', plainEnglish: 'Connecting live app data (text, prices, colors, images, numbers) directly to your Rive animation at runtime so engineers never have to ask for re-exports.' },
      { term: 'Blend Duration', plainEnglish: 'The short cross-fade time (e.g., 180ms) Rive uses to smoothly morph from one animation state into another without snapping.' },
    ],
    workedExample: {
      title: 'Interactive Toggle & Hover Pill in Rive',
      scenario: 'Build a live playable widget recruiters can actually click on your portfolio.',
      stepByStepBreakdown: [
        'Open Rive inside Tools & Live Apps and create a 300x160 artboard.',
        'Design a sleek toggle button and create 3 timelines: `Idle`, `Hover` (subtle violet glow + 104% scale), and `Active` (knob slides right + checkmark draws).',
        'Add Boolean `isHover` and Boolean `isActive` inputs, connect Idle <-> Hover <-> Active with 180ms blend duration, and test live.',
      ],
    },
  },

  'm-5-1': {
    estimatedReadMinutes: 10,
    whyThisGetsYouHired:
      'Remote teams cannot walk over to your desk to find a missing font or file. Clean folder discipline and fast, sharp H.264 exports make you the easiest, most reliable teammate to work with.',
    chapters: [
      {
        heading: '1. The 5-Folder Agency Project Structure',
        body: 'Never dump assets into Downloads or Desktop. For every single client or portfolio project, clone this exact folder tree: `01_PROJECT` (Resolve/AE/Cavalry files), `02_DESIGN_FIGMA` (exported PNGs/SVGs/fonts), `03_FOOTAGE` (raw clips/UGC), `04_AUDIO` (VO, SFX, music), `05_EXPORTS` (dated MP4s named `Brand_AdName_9x16_v01.mp4`).',
        keyTakeaway: 'Consistent version naming (`Brand_Project_9x16_v01.mp4`) prevents ever sending the wrong file to a client.',
      },
      {
        heading: '2. Master Codecs (ProRes 4444) vs. Delivery Codecs (H.264)',
        body: 'Never confuse a Master/Intermediate file with a Delivery file. When handing transparent lower-thirds, logo overlays, or high-end shots to another editor or colorist, export Apple ProRes 422 HQ (opaque master) or ProRes 4444 with RGB+Alpha (transparent background). ProRes is huge (~1.6 GB/min) so never drop it into Slack for client review. For client reviews, Meta/TikTok ad uploads, and portfolios, always render a crisp Delivery file: MP4 container, H.264 codec, 12 to 16 Mbps bitrate, AAC 320kbps at 48kHz, Rec.709 color.',
        keyTakeaway: 'ProRes 422 HQ / ProRes 4444 (Alpha) for editor handoff & transparent overlays; H.264 MP4 at 14 Mbps for client review and ad platforms.',
      },
      {
        heading: '3. Studio 3D Pipeline Literacy (C4D MoGraph, Blender & Multi-Pass EXR)',
        body: 'You do not need to be a 3D specialist to land your first remote 2D/Paid-Ad Motion job, but you must recognize studio 3D vocabulary. Commercial agencies rely on Cinema 4D + Redshift (famous for MoGraph Cloners and Effectors) or Blender (free Cycles/Eevee). When 3D artists hand shots to 2D motion designers in After Effects, they export Multi-Pass EXR sequences (separate Beauty, Shadow, Depth, and Cryptomatte passes) plus 3D camera data so you can tweak glow, depth of field, or screen replacements in seconds without re-rendering 3D.',
        keyTakeaway: 'Knowing what ProRes 4444, C4D MoGraph, and Multi-Pass EXR mean keeps you sharp in studio team calls even as a 2D/UI specialist.',
      },
    ],
    softwareClickMap: [
      { tool: 'DaVinci Resolve', action: 'Save reusable H.264 14Mbps preset', shortcut: 'Deliver -> MP4 -> H.264 -> Restrict to 14000 Kb/s -> Save As New Preset' },
      { tool: 'After Effects', action: 'Export Transparent ProRes 4444 Master', shortcut: 'Render Queue -> Output Module -> QuickTime -> Apple ProRes 4444 -> Channels: RGB + Alpha' },
      { tool: 'After Effects', action: 'Queue crisp H.264 via Media Encoder', shortcut: 'Composition -> Add to Adobe Media Encoder Queue -> H.264 VBR 2-Pass 14 Mbps' },
    ],
    jargonDecoder: [
      { term: 'Bitrate (Mbps)', plainEnglish: 'How much data per second is stored in the video. 12-16 Mbps keeps 1080p motion graphics razor-sharp without bloated file sizes.' },
      { term: 'H.264 MP4', plainEnglish: 'The universal delivery video format playable on every phone, browser, Slack channel, and ad platform on earth.' },
      { term: 'ProRes 4444 (Alpha Channel)', plainEnglish: 'A high-quality studio master video codec that preserves transparent backgrounds (RGB+Alpha) so editors can drop your motion overlays straight onto footage.' },
      { term: 'Multi-Pass EXR / C4D MoGraph', plainEnglish: 'MoGraph is Cinema 4D procedural motion tooling; Multi-Pass EXR splits a 3D render into separate shadow, lighting, and depth layers for fast compositing in AE.' },
    ],
    workedExample: {
      title: 'Clean Client Delivery Pack',
      scenario: 'Package 3 hook variations in both 9:16 and 4:5 cleanly for a remote marketing manager.',
      stepByStepBreakdown: [
        'Export 6 cleanly named files into `05_EXPORTS`: `Aura_HookA_9x16_v01.mp4` through `Aura_HookC_4x5_v01.mp4`.',
        'Verify each file is under 25MB, plays smoothly on phone, and has zero cut-off audio at the tail.',
      ],
    },
  },

  'm-5-2': {
    estimatedReadMinutes: 13,
    whyThisGetsYouHired:
      'Remote DTC brands and paid-social agencies now explicitly ask for portfolios showing AI-assisted ads alongside your exact role and tools. Combining 2026 generative video/voice tools with razor-sharp human typography, pacing, and curves makes you 3x faster without ever shipping cheap AI slop.',
    chapters: [
      {
        heading: '1. The Real 2026 AI Paid-Ad Production Stack',
        body: 'Remote performance creative teams do not expect AI to replace motion designers; they expect you to direct AI tools inside a hybrid pipeline. Know the active late-2026 lineup: Google Veo 3.1, Kling, Runway Gen-4.5, and Higgsfield for stylized B-roll and visual hook plates (note: OpenAI retired Sora in 2026); ElevenLabs for natural commercial voiceovers; HeyGen or Arcads for fast UGC-style spokesperson tests; and Adobe Firefly for commercially safe static product backdrops inside Creative Cloud.',
        keyTakeaway: 'Know the active 2026 AI ad stack (Veo 3.1, Kling, Runway Gen-4.5, ElevenLabs, Firefly) and treat generated clips as raw B-roll plates, never finished ads.',
      },
      {
        heading: '2. Where AI Supercharges You vs. Where It Ruins Your Work',
        body: 'USE AI FOR: Brainstorming 10 hook angles in 30 seconds, generating clean scratch or final voiceovers so you can cut to real speech pacing immediately, generating 2-second visual pattern-interrupt B-roll plates, and creating clean studio texture backdrops. NEVER USE AI FOR: Final typography (AI mangles letters), final easing curves, logo animations, or unedited 10-second clips with melting hands. Always cut AI B-roll into tight 1.5-to-2.5-second beats and composite crisp native Figma text, real product cutouts, and custom 85% curves on top.',
        keyTakeaway: 'Keep AI video clips under 2.5 seconds per cut and put 100% human-controlled Figma typography, curves, and sound design on top.',
      },
      {
        heading: '3. How to Present AI-Assisted Ads on Your Portfolio (Honest Disclosure)',
        body: 'Modern paid-social job posts often ask to see AI-generated or AI-assisted ads in your portfolio, AND they want to know your exact role. Label them transparently right under the video: e.g., "Role: Concept, AI B-Roll Direction (Veo 3.1 + ElevenLabs), Figma Typography, Motion Compositing & Sound Design (Resolve/AE)." That proves you can direct modern tools responsibly while owning the commercial craft.',
        keyTakeaway: 'Always disclose which AI tools generated B-roll/VO vs. what you designed, composited, and animated by hand.',
      },
    ],
    softwareClickMap: [
      { tool: 'GMNI PRSM AI Copilots', action: 'Generate 3 Ad Hooks + Storyboard Frames', shortcut: 'AI Copilots -> Paid-Ad Hook, Script & Storyboard Generator' },
      { tool: 'GMNI PRSM AI Copilots', action: 'Generate Neural Voiceover + SFX Table', shortcut: 'AI Copilots -> Commercial Voiceover & SFX Studio' },
      { tool: 'DaVinci Resolve / AE', action: 'Composite Native Type Over AI B-Roll', shortcut: 'Place AI B-roll on V1 (trim to 2s) -> Add dark gradient scrim on V2 -> Crisp Figma headline on V3' },
    ],
    jargonDecoder: [
      { term: 'Scratch VO', plainEnglish: 'A quick placeholder voiceover track dropped onto the timeline early so you can time every visual cut to real speech pacing.' },
      { term: 'AI Ad Hybrid', plainEnglish: 'A paid social ad combining short AI-generated B-roll or voiceover with human-directed Figma typography, product cutouts, custom easing, and sound design.' },
      { term: 'B-Roll Plate', plainEnglish: 'Supporting background or cutaway footage (2 seconds max per beat) layered behind your main headline and product callouts.' },
      { term: 'Compositing', plainEnglish: 'Layering crisp vector text, product cutouts, shadows, and lighting cleanly on top of a background plate.' },
    ],
    workedExample: {
      title: '30-Minute AI-Assisted DTC Spec Ad Sprint',
      scenario: 'Go from blank page to a polished 18-second AI-hybrid paid ad with honest role credits.',
      stepByStepBreakdown: [
        'Generate 3 ad hooks and an 18-second voiceover script inside GMNI PRSM AI Copilots.',
        'Generate a clean Neural Voiceover (or ElevenLabs VO) and drop it on Track 1 in DaVinci Resolve to lock pacing.',
        'Drop 2-second AI B-roll hook plates on Track V1, add a soft 45% dark gradient scrim, and animate crisp Figma headlines + product hero cutouts on top with 85% snap-in curves.',
        'Label your portfolio card cleanly: "Spec AI-Hybrid Ad | Direction, Figma Type, Compositing & Sound".',
      ],
    },
  },

  'm-5-3': {
    estimatedReadMinutes: 10,
    whyThisGetsYouHired:
      'Every brand launch, website hero, and agency pitch deck needs a signature 3-to-4-second logo reveal and seamless looping motion posters. Mastering brand-matched physics proves creative direction range beyond just ads.',
    chapters: [
      {
        heading: '1. Matching Easing Curves to Brand Identity',
        body: 'Motion has personality. A luxury watch or fashion house moves slowly and deliberately (20 to 26 frames, zero overshoot, 92% smooth settle). A modern SaaS or tech brand feels crisp and precise (12 to 15 frames, 82% snap-in). A playful snack or gaming brand feels energetic (10 to 12 frames with a subtle 3-4% elastic overshoot). Always match your timing to the brand voice.',
        keyTakeaway: 'Before setting keyframes, ask: does this brand move like a Ferrari, a Swiss watch, or a trampoline?',
      },
      {
        heading: '2. Engineering a 100% Seamless Loop',
        body: 'A seamless loop plays endlessly on Instagram or a portfolio grid without any visible jump when it restarts. The math is simple: Frame 0 and the exact frame AFTER your final frame must be identical. If your loop is 120 frames (4 seconds at 30fps), place your matching end keyframe at Frame 120, and export Frames 0 through 119 so Frame 120 is not played twice.',
        keyTakeaway: 'Export 1 frame before the identical loop keyframe (0 to 119 on a 120-frame loop) to avoid a 1-frame stutter.',
      },
    ],
    softwareClickMap: [
      { tool: 'DaVinci Resolve / AE', action: 'Preview Seamless Loop', shortcut: 'Enable Loop Playback icon -> Watch seam between end and 0:00' },
      { tool: 'Cavalry Free', action: 'Build Procedural Repeating Poster Strips', shortcut: 'Add Duplicator -> Animate Offset by exact 100% tile width' },
    ],
    jargonDecoder: [
      { term: 'Seamless Loop', plainEnglish: 'A short animation where the end connects invisibly back to the beginning so it plays forever with zero jump cut.' },
      { term: 'Logomark vs. Wordmark', plainEnglish: 'Logomark is the icon/symbol; wordmark is the brand name text. Animating the mark 4 frames before the wordmark creates natural staging.' },
    ],
    workedExample: {
      title: '4-Second Obsidian Tech Logo Reveal & Loop',
      scenario: 'Create a portfolio brand identity piece.',
      stepByStepBreakdown: [
        'Separate the SVG icon mark from the brand wordmark.',
        'Reveal the icon via Trim Path (12 frames, 85% snap) followed 4 frames later by the wordmark rising out of a horizontal mask.',
        'Add a subtle light sweep across the logo at 0:02.0 and reverse/reset cleanly by frame 120 for a seamless portfolio card loop.',
      ],
    },
  },

  'm-6-1': {
    estimatedReadMinutes: 12,
    whyThisGetsYouHired:
      'Your showreel is the single asset that gets you interviews. Creative Directors decide in 5 to 10 seconds whether to keep watching or close the tab. Cutting ruthlessly turns good work into an unforgettable reel.',
    chapters: [
      {
        heading: '1. The 45-Second Showreel Blueprint',
        body: 'Never make a 2-minute showreel as a junior. Aim for 40 to 55 seconds of pure highlight shots. Seconds 0:00 to 0:03: Your absolute #1 strongest commercial shot (zero slow "Alex Pham Showreel" intro screen!). Seconds 0:03 to 0:42: Rapid 2-to-4-second cuts rotating between Paid Social Ads, SaaS UI Motion, Interactive Rive/Lottie, and Brand Reveals so the recruiter sees full versatility. Final 3 seconds: Crisp end slate with your name, role ("Motion & Paid-Ad Designer"), portfolio URL, and email.',
        keyTakeaway: 'Open on Frame 1 with your strongest shot, cut every weak second, and finish cleanly at 45-55 seconds.',
      },
      {
        heading: '2. Winning Remote Agency Test Projects + Spotting Unpaid Red Flags',
        body: 'Remote agencies often give finalists a short test brief. First, know healthy boundaries: a legitimate unpaid test takes 1 to 4 hours max, uses provided assets, produces a short generic clip (<=10s), and is NEVER used as a live client ad. If a company asks for an unpaid full-day/weekend build or a ready-to-run 60-second campaign for a real client, politely ask upfront: "How long should this take, how will it be used, and is there a test stipend?" Once a test is fair, beat 95% of finalists by submitting: (1) the exact requested format + 1 bonus alternate 3-second hook, (2) clean 9:16 and 4:5 exports, and (3) a crisp 60-second Loom video explaining your hook logic, safe zones, and easing curves.',
        keyTakeaway: '1 to 4 hours unpaid max on generic prompts; anything larger should be paid. Attach a 60-second Loom walkthrough to win the offer.',
      },
    ],
    softwareClickMap: [
      { tool: 'GMNI PRSM AI Copilots', action: 'Sequence your clips & music beats', shortcut: 'AI Copilots -> Showreel Cut & Music Sync Planner' },
      { tool: 'Loom (Free)', action: 'Record 60s test walkthrough', shortcut: 'loom.com -> Screen + Camera bubble -> Keep under 60 seconds' },
    ],
    jargonDecoder: [
      { term: 'End Slate', plainEnglish: 'The final 3-second contact card at the end of a showreel showing your name, title, portfolio link, and email.' },
      { term: 'Shot Breakdown / Role Tag', plainEnglish: 'A subtle tiny corner label (e.g. "Design · Motion · Sound") so hiring managers know what you personally created.' },
      { term: 'Unpaid Test Red Flag', plainEnglish: 'An interview assignment demanding 8+ unpaid hours or live client-ready deliverables instead of a scoped 1-4 hour skill check.' },
    ],
    workedExample: {
      title: '48-Second Junior Motion & Paid-Ad Showreel',
      scenario: 'Assemble your 6 certified GMNI PRSM deliverables into a cohesive reel.',
      stepByStepBreakdown: [
        'Pick a crisp 122 BPM instrumental track with a strong beat drop at 0:02.5.',
        'Drop your #1 paid-ad product reveal right at 0:00.00 and watch the first 5 seconds MUTED on your phone to confirm instant clarity.',
        'Alternate every 2.5 to 3.5 seconds across SaaS UI, Rive interactive widget, Before/After ad upgrade, and brand loop.',
        'Close with a 3-second high-contrast end slate and export at 1080p H.264 15 Mbps.',
      ],
    },
  },

  'm-6-2': {
    estimatedReadMinutes: 12,
    whyThisGetsYouHired:
      'Over 60% of hiring managers open your portfolio on their phone first, muted, and decide in under 3 seconds whether to keep scrolling. A fast, mobile-first 1-page showcase with honest project tags converts clicks into remote interviews.',
    chapters: [
      {
        heading: '1. The 3-Second Mobile-First, Muted-First Portfolio Standard',
        body: 'The instant someone opens your custom domain on a phone or laptop, they must see 3 things above the fold without waiting on a loader: (1) Clear headline: "Alex Pham | Motion & Paid-Ad Designer (Remote-Ready)", (2) Your 45-second Showreel embedded cleanly with a crisp poster image and 1-click play, and (3) Plain-text Email + LinkedIn links. Never require sound to understand your work, lazy-load videos below the fold, and test your live link on cellular data.',
        keyTakeaway: 'Test your portfolio muted on a phone over cellular data: if the reel and top 2 projects do not load cleanly in 3 seconds, compress them.',
      },
      {
        heading: '2. Honest Project Labels (Paid / Spec / Personal) & 3-Line Case Breakdowns',
        body: 'Hiring managers do not read 10-paragraph essays, and they WILL ask in interviews which pieces were paid vs. spec. Label every single project honestly (Spec, Personal, or Paid) and write 3 crisp commercial lines below it: (1) Role & Scope ("Concept, Figma Type, Motion & Sound"), (2) Pipeline ("Figma · Resolve/AE · Rive"), and (3) Decisions & Goal ("Engineered a 3-second thumb-stop hook + 9:16/4:5 modular pack targeting 35%+ Hook Rate and clean safe-zone legibility"). Refresh your portfolio every 3 months and cut anything older than 2 years.',
        keyTakeaway: 'Explicitly tag every piece as Paid, Spec, or Personal and explain the commercial decision behind it in 3 crisp lines.',
      },
    ],
    softwareClickMap: [
      { tool: 'GMNI PRSM AI Copilots', action: 'Export a ready-to-deploy HTML Case Study', shortcut: 'AI Copilots -> 1-Click Portfolio Case Study HTML Exporter' },
      { tool: 'Framer / Vercel (Free)', action: 'Publish live portfolio URL', shortcut: 'Drag exported HTML onto Vercel or embed Vimeo links in Framer Free' },
    ],
    jargonDecoder: [
      { term: 'Above the Fold', plainEnglish: 'Everything visible on the screen immediately when a webpage loads before the visitor scrolls down.' },
      { term: 'Poster Frame & Lazy-Load', plainEnglish: 'A lightweight static preview image shown instantly before a video downloads, so your portfolio opens fast on phones.' },
      { term: 'Spec / Personal / Paid Tag', plainEnglish: 'An honest 1-word label telling hiring managers whether a piece was a self-initiated commercial spec build or a paid client project.' },
    ],
    workedExample: {
      title: 'High-Converting 1-Page Motion Portfolio Layout',
      scenario: 'Organize all 6 certified deliverables for maximum remote callback rate.',
      stepByStepBreakdown: [
        'Top Hero: Name + "Motion & Paid-Ad Designer" + 45s Showreel player (with crisp poster frame) + plain-text Email/LinkedIn.',
        'Grid Row 1: 9:16 + 4:5 Paid Social Ad Pack (Spec) + SaaS 60fps UI Product Launch (Spec).',
        'Grid Row 2: Live Interactive Rive/dotLottie Widget (Personal) + Real-World Before & After Ad Upgrade (Spec).',
        'Grid Row 3: Brand Logo Reveal & Seamless Loop + 1-click Craft-First Resume PDF download.',
      ],
    },
  },

  'm-6-3': {
    estimatedReadMinutes: 12,
    whyThisGetsYouHired:
      'Anyone can animate abstract shapes. Auditing a real weak ad from Meta Ad Library and fixing its Hook Rate, Hold Rate, and CTR bottlenecks side-by-side proves to remote founders and Creative Directors that you can drive real ROAS on Day 1.',
    chapters: [
      {
        heading: '1. Diagnosing a Weak Real-World Ad Like a Performance Strategist',
        body: 'Open Meta Ad Library (embedded right inside Tools & Live Apps) and search DTC brands (coffee, skincare, headphones, fitness gear). Look for static or slow video ads suffering from Creative Fatigue, tiny unreadable text, buried benefits, or weak hooks. Screenshot one as your "Before" baseline and write 3 concrete conversion fixes tied to real metrics: (1) Hook Fix (0-3s visual pattern interrupt for Hook Rate), (2) Pacing Fix (benefit callout + 5-star proof for Hold Rate), and (3) Offer Fix (high-contrast safe-zone CTA for CTR).',
        keyTakeaway: 'Tying your 3 fixes directly to Hook Rate, Hold Rate, and CTR makes a first-timer sound like a seasoned performance creative.',
      },
      {
        heading: '2. Presenting the Side-by-Side Before & After + 3-Bullet Teardown',
        body: 'Place the original static ad on the left half of a 1920x1080 canvas labeled "ORIGINAL STATIC AD" and your crisp 9:16 animated upgrade on the right half labeled "MOTION UPGRADE (SPEC)" plus a standalone 9:16 full-screen cut. Directly beneath the video on your portfolio, list your 3-bullet conversion diagnosis so hiring managers see your strategic brain, not just your keyframes.',
        keyTakeaway: 'Side-by-side Before & After video + 3-bullet conversion diagnosis is the single highest-converting portfolio piece for remote paid-ad roles.',
      },
    ],
    softwareClickMap: [
      { tool: 'Meta Ad Library (In-App)', action: 'Find real weak ads to upgrade', shortcut: 'Tools & Live Apps -> Live Web Apps -> Meta Ad Library' },
      { tool: 'GMNI PRSM AI Copilots', action: 'Reverse-engineer winning ads', shortcut: 'AI Copilots -> Competitor Ad Spy & Reverse-Engineer' },
    ],
    jargonDecoder: [
      { term: 'Spec Work', plainEnglish: 'Self-initiated commercial projects built for real or realistic brands to prove your exact commercial skill before getting hired.' },
      { term: 'Conversion Teardown', plainEnglish: 'A short 3-bullet audit explaining exactly why an ad loses scrollers (Hook, Hold, or CTR) and how your redesign fixes it.' },
    ],
    workedExample: {
      title: 'Before & After DTC Headphones Ad Upgrade',
      scenario: 'Turn a cluttered static headphone ad into a 10-second scroll-stopper.',
      stepByStepBreakdown: [
        'Screenshot a flat white-background static ad with 4 tiny bullet points.',
        'Redesign in Figma: dark studio backdrop, bold 3-word hook ("SILENCE THE WORLD."), crisp cutout headphones, and clear 40-hour battery badge.',
        'Animate a snappy 10-second reveal with sound design and export both the standalone 9:16 and a 16:9 side-by-side Before/After comparison.',
      ],
    },
  },

  'm-6-4': {
    estimatedReadMinutes: 13,
    whyThisGetsYouHired:
      'Having zero prior agency titles and an older animation degree is a huge hidden advantage once you frame it correctly: you have real classical timing & staging instincts plus modern commercial proof, without bad agency habits.',
    chapters: [
      {
        heading: '1. The Zero-Experience Craft-First Resume Formula',
        body: 'Standard chronological resumes hurt career-switchers. Instead, use a Craft-First 1-page layout: Header with clickable Showreel + Portfolio URLs. Section 1: "Selected Commercial Motion Projects" listing your 6 flagship builds with exact specs (9:16/4:5, 60fps UI, Rive, -14 LUFS). Section 2: Production Stack (Figma, DaVinci Resolve, After Effects/Cavalry, Rive, Lottie). Section 3 (bottom): "B.F.A. / B.A. in Animation" with NO graduation year so you never trigger date bias while keeping your real credential.',
        keyTakeaway: 'Lead with your Showreel and 6 commercial builds; list your Animation degree cleanly at the bottom with no graduation year.',
      },
      {
        heading: '2. The 70 / 20 / 10 Priority Funnel (Remote-First -> Hybrid -> In-Person)',
        body: 'Allocate 70% of weekly applications to Remote-First US DTC agencies, performance creative studios, and SaaS marketing teams. Allocate 20% to Hybrid-Second regional agencies within commuting range. Allocate 10% to In-Person-Last junior studio seats as your backup floor. Never rely solely on LinkedIn Easy Apply; pair every strong target with a direct 4-line email or DM to the Creative Director or Head of Growth attaching a 10-second custom spec hook.',
        keyTakeaway: '5 direct spec-hook outreach messages to Creative Directors beat 100 blind Easy Apply clicks every single week.',
      },
    ],
    softwareClickMap: [
      { tool: 'GMNI PRSM AI Copilots', action: 'Scan Resume vs. Job Post (0-100 ATS)', shortcut: 'AI Copilots -> Resume ATS Keyword Scanner' },
      { tool: 'GMNI PRSM AI Copilots', action: 'Practice full spoken interviews', shortcut: 'Sidebar -> Live AI Interview (Cloud Whisper + 0-100 Grade)' },
    ],
    jargonDecoder: [
      { term: 'ATS (Applicant Tracking System)', plainEnglish: 'Software companies use to scan resumes for matching skill keywords before a human sees them.' },
      { term: 'Spec-Hook Outreach', plainEnglish: 'Sending a decision-maker a 10-second custom animated upgrade of one of their real ads instead of a generic cover letter.' },
    ],
    workedExample: {
      title: 'Weekly Remote-First Job Landing Routine',
      scenario: 'Run a repeatable 5-day outreach system once your 6 deliverables hit 100/100.',
      stepByStepBreakdown: [
        'Monday-Wednesday: Apply to 10 tailored Remote-First/Hybrid roles using the Job-Post Tailor Engine + ATS Scanner.',
        'Thursday: Pick 3 dream DTC brands from Meta Ad Library, cut 10-second spec hooks, and email their Creative Directors with a 4-line note.',
        'Friday: Run 1 Full-Loop Live AI Voice Interview inside GMNI PRSM until you consistently score 90+.',
      ],
    },
  },
};
