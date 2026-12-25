export interface GuidedWalkthroughStep {
  stepTitle: string;
  explanation: string;
  exactActionFreeStack: string;
  exactActionAfterEffects?: string;
}

export interface MasteryQuizItem {
  question: string;
  options: string[];
  correctIndex: number;
  whyItMatters: string;
}

export interface GroundUpLessonContent {
  zeroKnowledgeIntro: string;
  everydayAnalogy: string;
  amateurVsHired: {
    amateur: string;
    hired: string;
  };
  walkthrough: GuidedWalkthroughStep[];
  quiz: MasteryQuizItem[];
}

export const GROUND_UP_MOTION: Record<string, GroundUpLessonContent> = {
  'm-1-1': {
    zeroKnowledgeIntro:
      'Before you animate a single frame, you have to learn how to make words readable on a phone screen. Most beginners open an editor, slap thin text anywhere on the screen, and TikTok or Instagram immediately covers it up with the Like button and caption.',
    everydayAnalogy:
      'Think of a vertical phone ad like a highway billboard: people pass it at 70 mph. You have 1.5 seconds for them to read 5 giant words, not a paragraph.',
    amateurVsHired: {
      amateur: 'Thin white text floating over a bright video, placed at the very bottom where TikTok hides it behind the caption.',
      hired: 'Bold 2-line display headline in the upper-middle safe zone, dark subtle gradient scrim behind the text, and a single high-contrast CTA badge.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Create Your Vertical Phone Canvas (9:16)',
        explanation: 'Every TikTok, Reel, and YouTube Short is 1080 pixels wide by 1920 pixels tall. Setting this right from second one stops blurry exports later.',
        exactActionFreeStack: 'Open Figma (free in browser) -> Click "+ Design file" -> Press F (Frame tool) -> In the right sidebar set W: 1080 and H: 1920.',
        exactActionAfterEffects: 'Open After Effects -> Composition -> New Composition (Cmd/Ctrl+N) -> Width 1080, Height 1920, Frame Rate 30fps.',
      },
      {
        stepTitle: 'Step 2: Draw the Danger Borders (Safe Zones)',
        explanation: 'Platforms cover the top 250px, bottom 420px, and right 140px with usernames, captions, and Like/Comment buttons. Never put important text there.',
        exactActionFreeStack: 'In Figma, press R (Rectangle) and draw 3 red semi-transparent boxes (25% opacity): Top 1080x250, Bottom 1080x420, Right 140x1250. Lock those 3 layers.',
        exactActionAfterEffects: 'Draw the same 3 red guide rectangles as Shape Layers, right-click -> Guide Layer so they show while working but disappear when you export.',
      },
      {
        stepTitle: 'Step 3: Build a 2-Level Type Hierarchy',
        explanation: 'Use ONE bold modern font (like Inter, Plus Jakarta Sans, or Montserrat). Make your headline huge (80-110px) and tight (-3% letter spacing), and your subtext medium (42-48px).',
        exactActionFreeStack: 'Press T (Text) in Figma -> Type a 4-word hook inside the clear middle zone -> Set Bold 96px, Line Height 100%, Letter Spacing -3%.',
        exactActionAfterEffects: 'Use the Type Tool (Cmd/Ctrl+T), open the Character panel, set Bold 96px, Tracking -30, and center inside your Safe Zone.',
      },
      {
        stepTitle: 'Step 4: The 25% Squint Test & Clean Layer Export',
        explanation: 'Zoom out until the frame is tiny like a real phone. If you have to squint to read it, increase contrast or add a soft dark gradient behind the text.',
        exactActionFreeStack: 'Name every layer cleanly (Headline, Badge, Product) -> Select each layer -> Right sidebar "Export" -> PNG 2x (or SVG for icons) ready for DaVinci Resolve or Cavalry.',
        exactActionAfterEffects: 'Keep text as live AE Text Layers or import Figma frames cleanly via SVG/Overlord.',
      },
    ],
    quiz: [
      {
        question: 'Why do pro motion designers keep ad text out of the bottom 420px of a 1080x1920 vertical video?',
        options: [
          'Because phones have rounded corners there',
          'Because TikTok and Instagram cover that zone with captions, usernames, and buttons',
          'Because video files crop the bottom automatically',
        ],
        correctIndex: 1,
        whyItMatters: 'Putting your headline or CTA behind the TikTok caption kills clicks instantly and is the #1 beginner mistake agencies spot.',
      },
      {
        question: 'What is the ideal canvas size for vertical Reels / TikTok / Shorts?',
        options: ['1920 x 1080', '1080 x 1920', '1080 x 1080'],
        correctIndex: 1,
        whyItMatters: '1080 wide by 1920 tall is full-HD 9:16 vertical phone resolution.',
      },
    ],
  },

  'm-1-2': {
    zeroKnowledgeIntro:
      'Think of motion design like organizing a clean desk. If you dump 40 loose layers into one timeline, moving one headline breaks everything. You are going to learn the 3 building blocks every pro uses: Grouping (Precomps/Compound Clips), Invisible Handles (Nulls/Transforms), and Cookie-Cutter Windows (Track Mattes/Masks).',
    everydayAnalogy:
      'A Precomp is a folder holding 5 papers together. A Null is a marionette handle that moves 5 puppets at once. A Track Matte is a picture frame window that text smoothly rises into.',
    amateurVsHired: {
      amateur: '45 unnamed layers scattered across the timeline with text fading in awkwardly from 0% to 100% opacity.',
      hired: 'Clean grouped layers, 1 Master Transform handle driving subtle drift, and crisp masked text reveals rising out of an invisible floor line.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Group Layers Cleanly (Precomps / Compound Clips)',
        explanation: 'Whenever a headline, badge, and icon belong together as one card, group them into a single container so you can move or scale the whole card with one keyframe.',
        exactActionFreeStack: 'In DaVinci Resolve Edit/Fusion: select your layers -> Right-click -> New Compound Clip (or Group in Cavalry with Cmd/Ctrl+G). Rename it "01_HeroCard".',
        exactActionAfterEffects: 'Select the layers -> Press Cmd+Shift+C (Mac) or Ctrl+Shift+C (Win) to Precompose -> Name it "01_HeroCard".',
      },
      {
        stepTitle: 'Step 2: Build an Invisible "Cookie-Cutter" Reveal (Track Matte)',
        explanation: 'That sleek luxury effect where a headline slides smoothly up out of nowhere is NOT a fade. It is a rectangular mask window hiding the text until it slides inside.',
        exactActionFreeStack: 'In DaVinci Resolve Fusion: connect a Rectangle Mask node into the blue Mask input of your Text+ node. Animate the Text+ Center Y from below the box up into the visible box.',
        exactActionAfterEffects: 'Draw a Shape Rectangle covering where the text will land -> Place it above the Text layer -> Set the Text layer Track Matte dropdown to Alpha Matte -> Animate Text Position Y upward.',
      },
      {
        stepTitle: 'Step 3: Attach Multiple Layers to One Master Handle (Null / Transform)',
        explanation: 'Instead of animating 6 layers separately to make a scene gently drift, connect all 6 to one invisible Transform/Null controller and animate only that one handle.',
        exactActionFreeStack: 'In DaVinci Resolve Fusion: merge your layers into one Merge node, then attach a single Transform node after it to drive global drift. In Cavalry, parent layers to a Null.',
        exactActionAfterEffects: 'Layer -> New -> Null Object -> Select your layers and drag their Pick Whip (spiral icon) onto the Null.',
      },
    ],
    quiz: [
      {
        question: 'How do pros make a headline smoothly rise out of an invisible horizontal line?',
        options: [
          'By fading Opacity from 0% to 100%',
          'By using a rectangular Mask / Track Matte window and sliding the text up into it',
          'By cropping the entire video file',
        ],
        correctIndex: 1,
        whyItMatters: 'Masked/Track-Matte reveals look clean, editorial, and expensive compared to basic opacity fades.',
      },
      {
        question: 'What is a Null Object (or Master Transform node) used for?',
        options: [
          'Adding background music',
          'Controlling the movement of multiple connected layers with one invisible handle',
          'Exporting smaller MP4 files',
        ],
        correctIndex: 1,
        whyItMatters: 'Parenting layers to one controller keeps timelines clean and makes client revisions take 10 seconds instead of 20 minutes.',
      },
    ],
  },

  'm-1-3': {
    zeroKnowledgeIntro:
      'This is the #1 secret that separates a $0 beginner from a $90k/yr Motion Designer. When you set two keyframes (Start at A, End at B), software moves the object at a boring robotic constant speed. Real objects accelerate fast and glide smoothly to a stop. You control that feel in the Spline / Speed Graph.',
    everydayAnalogy:
      'Think of a luxury sports car pulling up to a valet: it zips in quickly and glides softly to a silky stop. Default linear keyframes look like a toy train slamming into a wall.',
    amateurVsHired: {
      amateur: 'Linear keyframes or default F9 Easy Ease that feels slow, mushy, and floaty.',
      hired: 'Snappy 12-frame commercial move with an 85% incoming deceleration curve (fast snap in, silky magnetic settle).',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Set a Fast Commercial Timing Window (10 to 16 Frames)',
        explanation: 'Beginners make animations way too slow (1.5 to 2 seconds). Commercial ads move briskly: a headline or card entrance should finish in 0.35s to 0.55s (about 10-16 frames at 30fps).',
        exactActionFreeStack: 'In DaVinci Resolve Fusion (or Cavalry): set Keyframe 1 at frame 0 (offscreen) and Keyframe 2 at frame 14 (final resting spot).',
        exactActionAfterEffects: 'Press P for Position -> Click stopwatch at frame 0 -> Move forward 14 frames -> Move layer to final spot.',
      },
      {
        stepTitle: 'Step 2: Open the Spline / Speed Graph Editor',
        explanation: 'Never judge motion by looking only at diamond dots on the timeline. Open the Curve/Spline graph so you can literally see the speed shape.',
        exactActionFreeStack: 'In DaVinci Resolve Fusion: click "Spline" in the top-right toolbar -> Check your animated property -> Press Ctrl+A then press S (Smooth). In Cavalry: open the Graph Editor tab.',
        exactActionAfterEffects: 'Select both keyframes -> Press F9 (Easy Ease) -> Click the Graph Editor icon (Shift+F3) -> Right-click graph -> Edit Speed Graph.',
      },
      {
        stepTitle: 'Step 3: Pull the Golden 85% Commercial Curve',
        explanation: 'Grab the handle on your second (ending) keyframe and pull it strongly to the LEFT. This makes the curve spike early (fast snap) and flatten out long at the end (silky settle).',
        exactActionFreeStack: 'In Resolve Spline Editor: drag the right keyframe Bezier handle far left so the curve rises steeply at the start and glides flat into frame 14. Practice this live in our built-in Motion Lab tab!',
        exactActionAfterEffects: 'In Speed Graph: pull the right yellow handle left until Influence reads ~85%, and pull the left handle slightly right to ~20%.',
      },
    ],
    quiz: [
      {
        question: 'Why do Creative Directors reject animations that only use default F9 Easy Ease?',
        options: [
          'Because F9 breaks video exports',
          'Because default F9 still feels slow and floaty instead of snappy and intentional',
          'Because F9 only works on audio',
        ],
        correctIndex: 1,
        whyItMatters: 'Pulling the incoming Speed/Spline handle to ~80-85% instantly gives your work an agency commercial feel.',
      },
      {
        question: 'How long should a standard commercial card or headline entrance take?',
        options: ['2.5 seconds (75 frames)', '0.35 to 0.55 seconds (10 to 16 frames)', '4 seconds'],
        correctIndex: 1,
        whyItMatters: 'Fast, crisp 10-16 frame entrances hold attention on mobile feeds without feeling sluggish.',
      },
    ],
  },

  'm-2-1': {
    zeroKnowledgeIntro:
      'Paid ads on Instagram, TikTok, and Meta are NOT art films. People scroll past 200 videos a day. Your job is to stop their thumb in the first 1.5 seconds, clearly show what the product fixes, prove it works, and tell them what to click.',
    everydayAnalogy:
      'Think of a great movie trailer: it never starts with 5 seconds of silence and a studio logo. It starts mid-action on Frame 1.',
    amateurVsHired: {
      amateur: 'Starts with a 3-second fade-in of the brand logo, slow music, and vague slogans.',
      hired: 'Frame 1 starts mid-motion with a bold curiosity headline + product reveal inside 1.5 seconds, new visual beat every 2 seconds, and a crisp 2.5s final offer CTA.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Map the 5-Beat Direct-Response Script (20-30 Seconds Total)',
        explanation: 'Every high-converting ad follows the same proven skeleton: 0-3s Hook -> 3-8s Problem -> 8-18s Product Demo -> 18-24s Proof/Reviews -> 24-28s Offer & CTA.',
        exactActionFreeStack: 'Write 5 short lines in a note (max 6 words per headline). Never write full essay sentences on screen.',
        exactActionAfterEffects: 'In After Effects: press * (numpad) or Shift+1 through Shift+5 on the timeline to drop numbered Composition Markers at 0:00 (Hook), 0:03 (Problem), 0:08 (Demo), 0:18 (Proof), and 0:24 (CTA).',
      },
      {
        stepTitle: 'Step 2: Engineer Frame 1 (Zero Fade-Ins)',
        explanation: 'Place your strongest visual movement right at 00:00.00. Either the product is already snapping into frame, or a split-screen Before/After wipe is already sliding across.',
        exactActionFreeStack: 'In DaVinci Resolve: drop timeline markers (M key) at 0:00, 0:02.5, 0:05, 0:07.5 so you force a visual change every 2 seconds.',
        exactActionAfterEffects: 'In After Effects: start your hero layer keyframes at frame -3 (slightly before 00:00.00) so motion is already in flight on Frame 1, and drop a marker (*) every 2 seconds as a pacing beat.',
      },
      {
        stepTitle: 'Step 3: Build 2 Swappable Alternate 3-Second Hooks',
        explanation: 'Brands pay top dollar when you deliver 1 main ad body + 3 different opening 3-second hooks so their marketing team can A/B test which hook gets the cheapest clicks.',
        exactActionFreeStack: 'Duplicate your timeline twice -> Keep seconds 0:03 to 0:25 identical -> Swap ONLY the first 3 seconds with a new headline angle and visual motion.',
        exactActionAfterEffects: 'In the Project Panel: select your master Comp -> Press Cmd/Ctrl+D twice to duplicate it (Hook_A, Hook_B, Hook_C) -> Nest the shared body Precomp from 0:03-0:25 and swap only the first 3-second hook Precomp.',
      },
    ],
    quiz: [
      {
        question: 'What should happen on Frame 1 (00:00.00) of a paid social ad?',
        options: [
          'A 3-second fade from black into the company logo',
          'Immediate motion, high contrast, and a clear visual hook',
          'A long paragraph explaining company history',
        ],
        correctIndex: 1,
        whyItMatters: 'Viewers decide whether to keep watching in under 1.5 seconds.',
      },
      {
        question: 'Why do agencies love designers who deliver 1 core ad + 2 alternate 3-second hooks?',
        options: [
          'Because it lets media buyers test multiple openings without paying for 3 whole new videos',
          'Because TikTok requires 3 videos per upload',
          'Because it makes the file size smaller',
        ],
        correctIndex: 0,
        whyItMatters: 'Thinking like a performance marketer immediately separates you from purely artsy animators.',
      },
    ],
  },

  'm-2-2': {
    zeroKnowledgeIntro:
      'Brands rarely run an ad in just one shape. They need 9:16 (tall phone Reels/TikTok) AND 4:5 (tall rectangle Instagram/Facebook Feed). Plus, they constantly hand you raw phone videos of real people talking (UGC) and need you to make them look sharp with captions and floating review badges.',
    everydayAnalogy:
      'Think of designing inside a 4:5 "inner picture frame" inside your 9:16 video: when you switch shapes, nothing important gets chopped off.',
    amateurVsHired: {
      amateur: 'Crops a 9:16 video straight into 4:5, slicing the top headline and bottom button in half.',
      hired: 'Builds 9:16 with centered action-safe alignment, then re-balances headline/product spacing cleanly in 4:5 so both look custom-made.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Build Your Master 9:16 First with a Centered 4:5 Guide',
        explanation: 'A 4:5 frame is 1080x1350. Inside a 1080x1920 vertical canvas, that leaves 285px at the top and 285px at the bottom. Keep your main product and hero headline inside that middle 1350px zone.',
        exactActionFreeStack: 'In Figma or DaVinci Resolve: place horizontal guide lines at Y=285px and Y=1635px. Everything vital stays between them.',
        exactActionAfterEffects: 'In After Effects: View -> Show Rulers (Cmd/Ctrl+R) -> Drag horizontal ruler guides to Y=285px and Y=1635px (or draw a 1080x1350 Shape Layer, right-click -> Guide Layer so it never renders).',
      },
      {
        stepTitle: 'Step 2: Upgrade Raw UGC Footage with Motion Callouts',
        explanation: 'Never leave a talking-head video bare for 10 seconds straight. Pop in a crisp 5-star review pill, a 2-4 word active caption highlight, or a clean product pointer badge every 2-3 seconds.',
        exactActionFreeStack: 'In DaVinci Resolve: layer your Figma PNG review card on Video Track 2 above the UGC clip -> Animate a snappy 10-frame Scale (85% -> 100%) + Y slide.',
        exactActionAfterEffects: 'Place your PNG/Precomp review card above the UGC footage layer -> Press S (Scale 85% -> 100%) + Shift+P (Position Y slide) over 10 frames, then press F9 and pull the Speed Graph handle to 85% in.',
      },
      {
        stepTitle: 'Step 3: Export Clean 4:5 Feed Version',
        explanation: 'Duplicate your timeline, change resolution to 1080x1350, and nudge any top/bottom badges so they breathe cleanly.',
        exactActionFreeStack: 'In Resolve: Right-click Timeline -> Duplicate -> Timeline Settings -> Custom 1080x1350 -> Check every cut.',
        exactActionAfterEffects: 'Select your 9:16 Comp in the Project Panel -> Press Cmd/Ctrl+D to duplicate -> Open Composition Settings (Cmd/Ctrl+K) -> Change Height to 1350 -> Nudge top/bottom badges cleanly inside the frame.',
      },
    ],
    quiz: [
      {
        question: 'What are the exact pixel dimensions for a 4:5 Instagram/Meta Feed ad?',
        options: ['1080 x 1920', '1080 x 1350', '1920 x 1080'],
        correctIndex: 1,
        whyItMatters: '4:5 (1080x1350) takes up maximum vertical space in the Meta/Instagram main feed.',
      },
    ],
  },

  'm-2-3': {
    zeroKnowledgeIntro:
      'Sound is literally 50% of how expensive a motion video feels. A great animation on silence feels flat; the exact same animation with subtle soft whooshes, crisp UI clicks, and a beat-synced music bed feels like a $15,000 agency commercial.',
    everydayAnalogy:
      'Think of sound effects like seasoning on food: you should barely notice each individual click, but without it the whole dish tastes bland.',
    amateurVsHired: {
      amateur: 'Silent animation, or loud stock explosion/laser sounds drowning out the voiceover.',
      hired: 'Soft whooshes at -14dB on wipes, crisp UI taps on buttons, music ducked under voice, and clean -14 LUFS loudness.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Grab Free Commercial SFX (No Paid Subscription Needed)',
        explanation: 'You only need 4 basic sound types to sound pro: 1 soft riser, 2 clean whooshes, 2 crisp UI clicks, and 1 clean pop.',
        exactActionFreeStack: 'Go to pixabay.com/sound-effects (100% free) -> Search "soft whoosh", "UI click", "riser" -> Save into a folder named 04_AUDIO.',
        exactActionAfterEffects: 'Import your 04_AUDIO folder into AE via File -> Import -> File (Cmd/Ctrl+I) and keep WAV/MP3 files grouped inside the 04_AUDIO bin in the Project Panel.',
      },
      {
        stepTitle: 'Step 2: Cut 1-2 Frames Ahead of the Beat',
        explanation: 'Humans process sight slightly slower than sound. Placing your visual snap 1-2 frames before the drum hit makes the animation feel locked-in and punchy.',
        exactActionFreeStack: 'In DaVinci Resolve: zoom into the audio waveform -> Press M on the big beat spikes -> Snap your transition keyframes 1 frame left of each marker.',
        exactActionAfterEffects: 'Select the audio layer -> Double-tap L (LL shortcut) to reveal the full Waveform -> Scrub while holding Cmd/Ctrl to hear audio -> Tap * on beat spikes and nudge keyframes 1 frame left.',
      },
      {
        stepTitle: 'Step 3: Balance Levels & Duck Music Under Voice',
        explanation: 'Voiceover sits loudest (-6dB to -3dB), SFX sit softly behind (-12dB to -16dB), and background music drops to -18dB whenever someone speaks.',
        exactActionFreeStack: 'In DaVinci Resolve Fairlight (music note tab): set Track 1 (VO) to -6dB, Track 2 (SFX) to -14dB, Track 3 (Music) to -18dB. On Deliver page -> Audio -> Normalize to -14 LUFS.',
        exactActionAfterEffects: 'Select each audio layer -> Press L (Audio Levels): set VO -6dB, SFX -14dB, Music -18dB (keyframe dip under speech). In Adobe Media Encoder -> Effects tab -> Check Loudness Normalization -> Target -14 LUFS.',
      },
    ],
    quiz: [
      {
        question: 'What loudness target should you export social ads at so they are not too quiet or distorted?',
        options: ['-14 LUFS', '+10 dB', '0 LUFS'],
        correctIndex: 0,
        whyItMatters: '-14 LUFS is the universal social/web loudness standard across Instagram, TikTok, YouTube, and Vimeo.',
      },
    ],
  },

  'm-3-1': {
    zeroKnowledgeIntro:
      'Tech startups and AI companies pay some of the highest salaries in motion design for clean UI product launch videos. The secret is NEVER recording a blurry screen capture and zooming in. You design crisp vector UI cards in Figma, separate the parts, and animate them cleanly at 60fps.',
    everydayAnalogy:
      'Think of a car commercial: they do not film a blurry webcam photo of the dashboard. They light and animate each gauge cleanly in ultra-sharp detail.',
    amateurVsHired: {
      amateur: 'Takes a flat PNG screenshot of a website and zooms in 250%, turning all text into blurry mush.',
      hired: 'Separates card shell, chart, numbers, and CTA button from Figma and animates them in staggered 2-frame cascades at crisp 60fps.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Separate Interactive Parts in Figma',
        explanation: 'Before exporting from Figma, split your UI card into 4 separate layers: Card Background, Headline/Metric, Chart/Icon, and Primary Button. That lets each part animate in sequence.',
        exactActionFreeStack: 'In Figma: organize layers cleanly -> Export each piece at 3x PNG or clean SVG so zooming in stays razor-sharp.',
        exactActionAfterEffects: 'Import via Overlord or clean Illustrator/SVG layers and click the Sun icon (Continuously Rasterize) on every vector layer.',
      },
      {
        stepTitle: 'Step 2: Stagger Entrances by 2 to 4 Frames',
        explanation: 'Never make all 5 UI elements appear on the exact same frame. Cascade them: Card shell (frame 0) -> Headline (frame 3) -> Chart (frame 6) -> Button (frame 9).',
        exactActionFreeStack: 'In Cavalry or DaVinci Resolve Fusion: offset each layer start by 3 frames on the timeline and apply your 85% snap-in curve to all of them.',
        exactActionAfterEffects: 'In After Effects: select Card -> Headline -> Chart -> Button in order -> Offset each layer 3 frames right (or Animation -> Keyframe Assistant -> Sequence Layers), then apply an 85% incoming Speed Graph curve to all of them.',
      },
    ],
    quiz: [
      {
        question: 'Why should UI product launch animations be built at 60fps instead of 24fps?',
        options: [
          'Because cursors, scrolling, and crisp UI micro-motion look silky smooth at 60fps like a real screen',
          'Because 24fps does not support color',
          'Because Figma only exports 60fps',
        ],
        correctIndex: 0,
        whyItMatters: 'Real software runs at 60-120fps, so 60fps UI motion feels native and crisp.',
      },
    ],
  },

  'm-3-2': {
    zeroKnowledgeIntro:
      'Ever seen those jaw-dropping Apple, Linear, or AI startup launch trailers where a tilted glass UI glides smoothly while a sleek cursor clicks a button and triggers a modal? You are about to learn the exact 3-part recipe behind it.',
    everydayAnalogy:
      'Think of being a camera operator gliding smoothly on a dolly rail over a sleek glass tablet while an actor taps one button.',
    amateurVsHired: {
      amateur: 'Wild 3D spinning screens flying everywhere so fast nobody can read what the app actually does.',
      hired: 'Restrained 8-12 degree 3D tilt, gentle 8% camera push-in, curved cursor arc with a crisp 4-frame click dip, and instant UI feedback.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Tilt the UI Gently in 3D Space (8 to 14 Degrees Max)',
        explanation: 'Subtlety reads as luxury. Tilt your dashboard card slightly on the X/Y axis so it catches light and depth while remaining 100% readable.',
        exactActionFreeStack: 'In DaVinci Resolve Fusion: attach a DVE node (or ImagePlane3D + Camera3D) to your UI card -> Set Y Rotation to -10 and animate Z push gently from 1.00 to 1.08.',
        exactActionAfterEffects: 'Toggle the 3D cube switch on your UI precomp -> Add a 35mm Camera parented to a 3D Null -> Animate subtle Z push and 10-degree orbit.',
      },
      {
        stepTitle: 'Step 2: Animate a Realistic Cursor Click',
        explanation: 'Real humans do not move mice in robotic straight lines. Curve the cursor path slightly, pause 4 frames over the button, dip cursor Scale to 88% for 3 frames (the click!), and pop your UI modal on that exact frame.',
        exactActionFreeStack: 'Place a crisp SVG cursor PNG on top -> Curve its motion path -> Keyframe Scale 100% -> 88% -> 100% over 6 frames right when the UI reacts.',
        exactActionAfterEffects: 'Place your vector cursor layer on top -> Click its Sun icon (Continuously Rasterize) -> Curve the Bezier Position path handles in the Comp Viewer -> Press S and keyframe Scale 100% -> 88% -> 100% over 6 frames right as the modal opens.',
      },
    ],
    quiz: [
      {
        question: 'What makes a simulated cursor click feel realistic in a SaaS launch video?',
        options: [
          'Moving in a rigid straight line at constant speed',
          'A slightly curved path, brief hover pause, 88% scale click dip, and immediate UI response',
          'Making the cursor 400px giant',
        ],
        correctIndex: 1,
        whyItMatters: 'Tiny tactile details like a 4-frame click dip immediately signal senior UI motion craft.',
      },
    ],
  },

  'm-4-1': {
    zeroKnowledgeIntro:
      'Websites and mobile apps cannot use heavy 20MB MP4 videos for every tiny animated icon or loading spinner. Instead, engineers use Lottie: a tiny text/JSON file (often under 40KB) that plays vector animations razor-sharp at any size.',
    everydayAnalogy:
      'An MP4 video is like mailing a flipbook of 100 heavy photos. A Lottie JSON is like mailing a 1-page recipe telling the phone how to draw the shapes live.',
    amateurVsHired: {
      amateur: 'Adds heavy Glow and Gaussian Blur effects that break in Lottie or create a bloated 3MB file.',
      hired: 'Uses clean vector shapes, Trim Paths, and Transforms to ship a sub-50KB Lottie JSON with clear developer handoff notes.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Stick Strictly to Vector Shapes & Trim Paths',
        explanation: 'Lottie loves simple math: Position, Scale, Rotation, Opacity, Shape Paths, and Trim Paths (which draw lines cleanly from 0% to 100%). Avoid raster blur/glow filters.',
        exactActionFreeStack: 'Use Lottie Creator (free in browser at lottiefiles.com) or Cavalry/Rive -> Draw a 120x120 circle + checkmark -> Animate stroke Trim from 0% to 100% with an 85% snap curve.',
        exactActionAfterEffects: 'Build with Shape Layers + Trim Paths only -> Export via the free LottieFiles plugin -> Verify file size is under 60KB.',
      },
      {
        stepTitle: 'Step 2: Write a 3-Line Developer Handoff Spec',
        explanation: 'Engineers love motion designers who specify: (1) Trigger (onClick / onLoad), (2) Loop (yes/no), and (3) Exact file size in KB.',
        exactActionFreeStack: 'Test your exported .json on app.lottiefiles.com previewer on both dark and light backgrounds before handing it off.',
        exactActionAfterEffects: 'In After Effects: open Window -> Extensions -> LottieFiles -> Click Render & Upload to preview your .json/.lottie on dark and light backgrounds, confirm zero unsupported-effect warnings, and export the 3-line handoff spec.',
      },
    ],
    quiz: [
      {
        question: 'Why do frontend engineers prefer Lottie JSON over MP4/GIF for UI icons and loaders?',
        options: [
          'Lottie files are tiny (often <50KB), vector-sharp at any resolution, and controllable in code',
          'Because browsers cannot play MP4 videos',
          'Because Lottie automatically adds music',
        ],
        correctIndex: 0,
        whyItMatters: 'Shipping lightweight vector UI motion makes you immediately valuable to product engineering teams.',
      },
    ],
  },

  'm-4-2': {
    zeroKnowledgeIntro:
      'Rive is the hottest interactive motion tool in tech right now (and its Starter plan is 100% free in your browser!). Unlike video that just plays start-to-finish, Rive lets you build a State Machine so your animation reacts live when a user hovers, clicks, or drags.',
    everydayAnalogy:
      'Video is a movie. Rive is a video game character: press Jump and it smoothly blends from Running into Jumping right on cue.',
    amateurVsHired: {
      amateur: 'Exports a flat MP4 video of a button hover so the recruiter cannot actually interact with it.',
      hired: 'Wires a Rive State Machine with Boolean isHover + Trigger onClick inputs and embeds it live so recruiters can click and play with it.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Create 3 Short Timelines (Idle, Hover, Active)',
        explanation: 'Open rive.app (free in browser), create a new artboard, and draw a crisp icon or toggle. Build 3 separate timelines: Idle (resting), Hover (slight glow/lift), and Active (snappy toggle state).',
        exactActionFreeStack: 'In Rive: click the Animate tab -> Create Timelines named "Idle", "Hover", and "Active" (each 0.25s long with cubic easing).',
        exactActionAfterEffects: 'Interactive State Machines are built directly in Rive (free in-browser), NOT After Effects: export clean SVG vector assets from Figma/AE (never rasterized blurs), then create 3 matching Timelines ("Idle", "Hover", "Active") inside Rive.',
      },
      {
        stepTitle: 'Step 2: Wire Your State Machine Inputs',
        explanation: 'Add a Boolean input called `isHover` and `isActive`. Draw arrows connecting Idle <-> Hover (condition: isHover == true) with a 180ms Blend duration so fast hovering never glitches.',
        exactActionFreeStack: 'In Rive State Machine panel: click "+" next to Inputs -> Add Boolean "isHover" -> Drag transition arrows -> Click Play and toggle the checkbox live!',
        exactActionAfterEffects: 'Take the 3 state Precomps you prototyped in AE ("Idle", "Hover", "Active") and rebuild them in Rive State Machine with Boolean inputs (isHover, isActive) and 180ms transitions so developers can trigger them live in React/iOS.',
      },
    ],
    quiz: [
      {
        question: 'What does a Rive State Machine let an animation do that a normal MP4 video cannot?',
        options: [
          'Play louder audio',
          'React live in real time to user hovers, clicks, toggles, and numbers with smooth blending',
          'Export to 8K cinema film',
        ],
        correctIndex: 1,
        whyItMatters: 'Interactive Rive embeds on your portfolio prove you can build real product UI motion, not just linear videos.',
      },
    ],
  },

  'm-5-1': {
    zeroKnowledgeIntro:
      'In a real remote job, you will not spend 2 weeks on one 15-second ad. Agencies hire designers who stay organized and can swap headlines, colors, and product clips in 5 minutes without breaking the timeline.',
    everydayAnalogy:
      'Think of a restaurant prep kitchen: everything is labeled in clean containers so when dinner rush hits, you plate 10 dishes fast.',
    amateurVsHired: {
      amateur: 'Files saved on Desktop as "final_v2_ACTUALLYFINAL.mp4" and unorganized timelines nobody else can edit.',
      hired: 'Standard 5-folder structure (01_COMPS, 02_ASSETS, 03_AUDIO, 04_EXPORTS) + crisp H.264 12-16 Mbps MP4 exports.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Set Up the 5-Folder Agency Template Once',
        explanation: 'Create one clean folder tree on your PC and duplicate it for every new project so you never lose a font, logo, or sound effect.',
        exactActionFreeStack: 'Create folders: 01_PROJECT, 02_FIGMA_ASSETS, 03_VIDEO_FOOTAGE, 04_AUDIO_SFX, 05_EXPORTS.',
        exactActionAfterEffects: 'Mirror those exact 5 folders as Bins inside AE\'s Project Panel (01_COMPS, 02_ASSETS, 03_FOOTAGE, 04_AUDIO, 05_EXPORTS). Before delivering to a client or team, run File -> Dependencies -> Collect Files so zero links break.',
      },
      {
        stepTitle: 'Step 2: Export Crisp H.264 MP4s Without Banding or Huge File Sizes',
        explanation: 'Never send a 3GB file over Slack. Export MP4 (H.264), 1080p, 12-16 Mbps bitrate, AAC 48kHz audio so it looks razor-sharp and loads instantly.',
        exactActionFreeStack: 'In DaVinci Resolve Deliver tab: Format MP4 -> Codec H.264 -> Restrict Bitrate to 14,000 Kb/s -> Add to Render Queue -> Render All.',
        exactActionAfterEffects: 'Send to Adobe Media Encoder -> H.264 -> Match Source High Bitrate (VBR 2-Pass, Target 14 Mbps).',
      },
    ],
    quiz: [
      {
        question: 'What is the universal delivery format and bitrate sweet spot for crisp 1080p social/portfolio videos?',
        options: [
          'Uncompressed 4GB AVI',
          'H.264 MP4 at 12-16 Mbps',
          'Animated GIF at 12fps',
        ],
        correctIndex: 1,
        whyItMatters: 'H.264 MP4 at 12-16 Mbps keeps typography razor-sharp while staying tiny enough for instant playback.',
      },
    ],
  },

  'm-5-2': {
    zeroKnowledgeIntro:
      'Modern agencies expect you to move fast using AI helpers for prep work (scratch voiceovers, hook script brainstorming, clean product background plates) while YOU own 100% of the visual taste, typography, easing curves, and polish.',
    everydayAnalogy:
      'AI is your junior prep assistant fetching ingredients; you are the head chef controlling the plating and flavor.',
    amateurVsHired: {
      amateur: 'Generates a weird, warped AI video with misspelled text and submits it raw.',
      hired: 'Uses AI for fast scratch VO timing and clean static backdrops, then composites crisp Figma type, real custom curves, and clean SFX on top.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Generate 3 Hook Angles & a Scratch Voiceover in 2 Minutes',
        explanation: 'Instead of staring at a blank timeline for an hour, write 3 punchy 5-word hooks and drop a quick scratch voiceover track on your timeline so you can cut visuals to real pacing immediately.',
        exactActionFreeStack: 'Drop your scratch VO onto Track 1 in DaVinci Resolve -> Mark every spoken beat -> Animate clean Figma headlines on top.',
        exactActionAfterEffects: 'Import your scratch VO into AE (Cmd/Ctrl+I) -> Double-tap L to expand the waveform -> Tap * on every stressed word -> Place live AE Text Layers (Cmd/Ctrl+T) directly on those beat markers.',
      },
      {
        stepTitle: 'Step 2: Run the Zero-AI-Slop Frame Check',
        explanation: 'Scrub every frame of any generated background plate. If there is a weird artifact or distorted text, mask it out or replace it with clean native vector typography.',
        exactActionFreeStack: 'Keep all readable text 100% native inside Figma / Resolve / Cavalry so every letter is razor-sharp.',
        exactActionAfterEffects: 'Use the Pen/Shape Mask tool (G or Q) on AI background plates to hide any weird artifacts, and keep every single word as a crisp native AE Text Layer (Cmd/Ctrl+T) on top.',
      },
    ],
    quiz: [
      {
        question: 'How do top motion designers use AI tools without making their work look cheap?',
        options: [
          'Let AI render the final video with warped text',
          'Use AI for fast prep (scratch VO, plates, ideas) while keeping human control over typography, easing curves, and sound design',
          'Avoid all modern tools completely',
        ],
        correctIndex: 1,
        whyItMatters: 'Speed + unmistakable human taste is the winning combination hiring managers look for right now.',
      },
    ],
  },

  'm-5-3': {
    zeroKnowledgeIntro:
      'Brands hire motion designers to give their logo and social posts a signature "movement identity." You are going to learn how to animate a clean 4-second logo reveal and a seamless looping motion poster (where the end connects invisibly back to the beginning).',
    everydayAnalogy:
      'Think of the Netflix "Tudum" or PlayStation boot screen: in 3 seconds flat, the movement itself tells you the brand personality.',
    amateurVsHired: {
      amateur: 'Slaps a generic spinning 3D preset onto a logo and exports a loop that visibly snaps/jumps when it restarts.',
      hired: 'Clean masked logo reveal with brand-matched easing + a 4-second seamless poster loop where frame 0 equals the final frame.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Match Easing Curve to Brand Personality',
        explanation: 'Luxury/fashion brands glide slowly (18-24 frames, 90% smooth settle). Tech/gaming brands snap fast (10-12 frames, subtle 2% overshoot).',
        exactActionFreeStack: 'In Cavalry Free or Resolve Fusion: import your clean SVG/PNG logo -> Mask the logomark and wordmark separately so the icon lands 4 frames before the brand name.',
        exactActionAfterEffects: 'Import your Illustrator/SVG logo -> Right-click -> Create -> Create Shapes from Vector Layer -> Enable the Sun icon (Continuously Rasterize) -> Offset the wordmark 4 frames behind the logomark with brand-matched Speed Graph curves.',
      },
      {
        stepTitle: 'Step 2: Build a True Seamless Loop (Frame 0 = Final Frame)',
        explanation: 'To make a 4-second poster loop forever with zero jump cut, set your ending keyframe values to match Frame 0 exactly, or offset a repeating graphic strip by exactly 100% width.',
        exactActionFreeStack: 'Set timeline length to exactly 4.0 seconds -> Enable Loop playback -> Watch the seam between 3:29 and 0:00 until it is 100% invisible.',
        exactActionAfterEffects: 'Open Composition Settings (Cmd/Ctrl+K) -> Set Duration to 00:00:04:00 -> Match end keyframes to Frame 0 (or Alt/Opt-click the Stopwatch and paste loopOut("cycle")) -> Preview with Loop enabled in the Preview panel.',
      },
    ],
    quiz: [
      {
        question: 'What is the golden rule of a seamless looping motion poster?',
        options: [
          'Fade to black at the end',
          'The visual state at the final frame matches Frame 0 seamlessly with zero jump cut',
          'Make it 3 minutes long',
        ],
        correctIndex: 1,
        whyItMatters: 'Seamless loops play endlessly on portfolio pages and Instagram without ever looking broken.',
      },
    ],
  },

  'm-6-1': {
    zeroKnowledgeIntro:
      'Your Showreel is your golden ticket into interviews. Creative Directors watch the first 5 to 10 seconds of a reel and decide immediately whether to interview you. We are going to teach you how to cut a killer 45-60s reel and crush timed 48-hour agency test projects.',
    everydayAnalogy:
      'Your showreel is a highlight reel, not a documentary. Put your single greatest slam dunk at 00:00.01.',
    amateurVsHired: {
      amateur: 'Opens with a 6-second "Welcome to My Portfolio" animation, runs 2.5 minutes, and mixes weak beginner exercises with strong work.',
      hired: 'Opens at Frame 1 with the #1 strongest 3-second commercial shot, runs 45-55 seconds tight, cuts to music beats, and shows role tags.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Pick Only Your Top 12-15 Shots (Ruthless Cut)',
        explanation: 'A portfolio is judged by its WEAKEST shot. Never pad your reel to hit 60 seconds. 45 seconds of pure heat beats 90 seconds with filler every time.',
        exactActionFreeStack: 'Line up your best 3-4 second clips from all 6 deliverables in DaVinci Resolve -> Put Shot #1 right at 00:00.00 -> Save your name/email card for the final 3 seconds.',
        exactActionAfterEffects: 'Create a 1920x1080 30fps "MASTER_SHOWREEL" comp (Cmd/Ctrl+N) -> Drop your strongest 3-4s rendered clips right at 00:00:00 (trim with Alt/Opt + [ or ]) -> Place your clean name/email end slate in the final 3 seconds.',
      },
      {
        stepTitle: 'Step 2: Win 48-Hour Agency Test Projects with a 60s Loom',
        explanation: 'When an agency sends you a paid or unpaid test brief, deliver the video PLUS a 60-second Loom walkthrough explaining your hook logic, safe zones, and curves. Almost nobody does this, and it wins offers.',
        exactActionFreeStack: 'Record a free 60-second walkthrough at loom.com showing your timeline and explaining 2 smart decisions you made.',
        exactActionAfterEffects: 'Open your AE Timeline, Precomps, and Speed Graph (Shift+F3) while recording a 60-second Loom at loom.com explaining your hook timing, Track Matte reveals, and easing curves.',
      },
    ],
    quiz: [
      {
        question: 'Where should your name and title card go in a Motion Designer showreel?',
        options: [
          'A 7-second intro at the very beginning',
          'At the end (or a tiny subtle corner tag) so Frame 1 opens straight into your strongest shot',
          'Nowhere at all',
        ],
        correctIndex: 1,
        whyItMatters: 'Recruiters close tabs in 5 seconds if they only see a slow name card instead of real motion work.',
      },
    ],
  },

  'm-6-2': {
    zeroKnowledgeIntro:
      'Now you know the skills — this lesson shows you how to package all 6 required high-end deliverables onto a fast, modern portfolio website so hiring managers can inspect everything in 60 seconds flat.',
    everydayAnalogy:
      'Think of your portfolio site like an Apple Store: clean space, zero clutter, your best piece front and center, and everything loads instantly.',
    amateurVsHired: {
      amateur: 'Sends a messy Google Drive folder full of 400MB unplayable .mov files.',
      hired: 'Sends one clean portfolio link (Framer/Webflow/Custom) with the Master Showreel auto-playing at the top and all 5 specialized projects below with 3-line breakdowns.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Host Videos Cleanly (Vimeo / Compressed Muted MP4 Loops)',
        explanation: 'Recruiters will not wait 15 seconds for a huge video to buffer. Host your main Showreel on Vimeo (or clean MP4 < 15MB) and keep grid preview loops under 5MB.',
        exactActionFreeStack: 'Create a free Framer (framer.com) or custom portfolio page -> Embed your Showreel above the fold -> Place your 5 project cards in a clean 2-column grid below.',
        exactActionAfterEffects: 'Send each showcase cut to Adobe Media Encoder (Cmd/Ctrl+Alt+M): export H.264 MP4 targeting <5MB for grid preview loops (6-8 Mbps) and <15MB for the master Showreel (12-14 Mbps VBR 2-Pass).',
      },
      {
        stepTitle: 'Step 2: Add the 3-Line Recruiter Breakdown Under Every Piece',
        explanation: 'Under each deliverable write exactly 3 lines: (1) Role (what you personally did), (2) Tools/Pipeline, and (3) Commercial Goal.',
        exactActionFreeStack: 'Use the AI Case Study Interviewer inside the Portfolio Blueprint tab to generate crisp 3-line recruiter summaries automatically.',
        exactActionAfterEffects: 'Name the exact AE pipeline in Line 2 (e.g., "Figma -> After Effects (Precomps, Speed Graph, Track Mattes, Essential Graphics) -> Media Encoder H.264 / -14 LUFS").',
      },
    ],
    quiz: [
      {
        question: 'How many high-end deliverables at 100/100 are required to graduate the Motion track?',
        options: ['2 deliverables', '6 deliverables (Master Showreel + 5 specialized projects)', '15 random clips'],
        correctIndex: 1,
        whyItMatters: 'Those 6 flagship pieces cover every lane remote agencies and startups hire for.',
      },
    ],
  },

  'm-6-3': {
    zeroKnowledgeIntro:
      'This is your secret weapon for standing out from 200 other applicants: taking a real, boring ad running on Instagram right now (from Meta Ad Library) and upgrading it into a high-converting motion ad with a side-by-side Before & After.',
    everydayAnalogy:
      'Instead of telling a brand "I am good at motion ads," you literally show them how you turned a sleepy 2/10 ad into a 10/10 scroll-stopper.',
    amateurVsHired: {
      amateur: 'Only makes abstract geometric shapes that have nothing to do with selling a real product.',
      hired: 'Finds a real static ad in Meta Ad Library, diagnoses why people scroll past it, and shows a side-by-side Before vs. After motion upgrade.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Find a Weak Real-World Ad in Meta Ad Library',
        explanation: 'Meta Ad Library (facebook.com/ads/library) is 100% free and shows every live ad from every brand on earth. Search a category you like (coffee, headphones, skincare) and screenshot a cluttered static ad.',
        exactActionFreeStack: 'Open facebook.com/ads/library -> Select "All Ads" -> Search any brand -> Screenshot 1 bland static ad as your "Before".',
        exactActionAfterEffects: 'Save the static "Before" screenshot into your 02_ASSETS folder and import it into AE (Cmd/Ctrl+I) to use as the locked left-half reference layer in a 1920x1080 side-by-side comparison comp.',
      },
      {
        stepTitle: 'Step 2: Rebuild & Animate the Upgraded Version Side-by-Side',
        explanation: 'Redesign the hierarchy in Figma (clearer headline, cleaner product cutout, bolder CTA), animate a snappy 5-10s opener, and place Before (left) next to After (right).',
        exactActionFreeStack: 'In DaVinci Resolve: put the static Before screenshot on the left half of a 1920x1080 canvas and your animated After upgrade on the right half with "BEFORE" and "AFTER" tags.',
        exactActionAfterEffects: 'Create a 1920x1080 comparison comp: lock the static Before layer on the left (X=480), nest your animated After Precomp (Track Mattes + 85% Speed Graph) on the right (X=1440), and add clean "BEFORE" / "AFTER" label badges.',
      },
    ],
    quiz: [
      {
        question: 'Why does a Before & After real-world ad upgrade impress hiring managers so much?',
        options: [
          'It proves you think like a commercial strategist who solves real business problems, not just a button-pusher',
          'Because it takes less than 10 seconds to make',
          'Because it uses no typography',
        ],
        correctIndex: 0,
        whyItMatters: 'Hiring managers immediately picture you upgrading THEIR ads on Day 1.',
      },
    ],
  },

  'm-6-4': {
    zeroKnowledgeIntro:
      'Having zero prior agency job titles and an animation degree from years ago is NOT a weakness when you package it right. Motion design is a pure craft-first industry: Creative Directors hire the person whose showreel and spec hook look sharpest in 10 seconds, NOT the person with the most recent graduation date.',
    everydayAnalogy:
      'Think of auditioning for a band: nobody asks what year you took music lessons if you walk in and play the cleanest riff in the room.',
    amateurVsHired: {
      amateur: 'Puts an old graduation year at the top of the resume, lists unrelated jobs, apologizes for having no agency experience, and only clicks LinkedIn Easy Apply.',
      hired: 'Leads with Showreel + 6 Commercial Projects at the top, omits the graduation year, frames the animation degree as a timing/staging superpower, and targets Remote-First -> Hybrid-Second -> In-Person-Last with 10-second spec hooks.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Build the Zero-Experience Craft-First Resume (Omit Graduation Year)',
        explanation: 'Put your name, "Motion & Paid-Ad Designer", clickable Portfolio URL, and Showreel URL at the top. Section 1 is "Selected Commercial Projects" (your 6 builds with formats, tools, and conversion goals). Section 2 is Skills & Pipeline. Education goes cleanly at the bottom as "B.F.A. / B.A. in Animation" with NO year.',
        exactActionFreeStack: 'Create a clean 1-page ATS-friendly PDF in Figma or Google Docs. Never include an "Objective" paragraph or apologize for being junior.',
        exactActionAfterEffects: 'Under Skills & Pipeline, explicitly list After Effects workflow terms recruiters search for: Precomps, Speed/Value Graph, Track Mattes, Null Rigs, Expressions (loopOut/wiggle), Essential Graphics (MOGRTs), and Media Encoder (H.264 / ProRes 4444).',
      },
      {
        stepTitle: 'Step 2: Run the 70 / 20 / 10 Priority Funnel (Remote-First -> Hybrid -> In-Person)',
        explanation: 'Protect your goal of remote work by allocating 70% of your weekly outreach to Remote-First DTC agencies and SaaS marketing teams, 20% to Hybrid-Second regional agencies, and 10% to In-Person-Last junior studio seats as a safety net.',
        exactActionFreeStack: 'Open the Job & Outreach tab -> Use the Job-Title Matrix to add 10 Remote-First, 3 Hybrid-Second, and 2 In-Person-Last targets into your Pipeline Tracker.',
        exactActionAfterEffects: 'When targeting agencies that mandate Adobe Creative Cloud, confirm you know Collect Files (File -> Dependencies -> Collect Files) and MOGRT handoff so you look Day-1 ready inside their shared team AE projects.',
      },
      {
        stepTitle: 'Step 3: Send 5 Spec-Hook Direct DMs / Emails Every Week',
        explanation: 'Instead of competing with 400 applicants on a job board, pick a DTC brand running bland static ads on Meta Ad Library, animate a 10-second upgraded hook, and email the Creative Director or Head of Growth with a 4-line note and clickable link.',
        exactActionFreeStack: 'Copy the "Zero-Experience Spec Hook" template in Job & Outreach -> Cold Outreach, swap in your real 10-second link, and send 5 per week.',
        exactActionAfterEffects: 'Export your 10-second spec hook via Media Encoder (H.264, 12-16 Mbps, -14 LUFS) and optionally attach a clean 5-second screen clip of your AE Graph Editor / Essential Graphics rig to prove bespoke craft.',
      },
    ],
    quiz: [
      {
        question: 'How should you list an older animation degree on your Motion Designer resume?',
        options: [
          'Put it at the very top with the exact graduation year in bold',
          'List it cleanly at the bottom with NO graduation year, and lead with your Showreel and 6 Commercial Projects at the top',
          'Delete your degree completely and never mention animation',
        ],
        correctIndex: 1,
        whyItMatters: 'Omitting the year prevents age/gap bias while keeping your real classical animation credential as an unfair craft advantage.',
      },
      {
        question: 'What is the fastest way for a zero-experience junior to land a Remote-First motion interview?',
        options: [
          'Click Easy Apply on 200 generic job posts with no portfolio link',
          'Send a 10-second Before & After spec hook directly to a DTC brand or agency Creative Director with a 4-line note',
          'Apologize in a 2-page cover letter for not having agency experience yet',
        ],
        correctIndex: 1,
        whyItMatters: 'Direct spec proof bypasses HR resume filters and puts your motion craft straight in front of the decision-maker.',
      },
    ],
  },
};
