import { CareerModule } from '../types/studio';

export interface GlossaryEntry {
  term: string;
  aliases?: string[];
  module: CareerModule | 'both';
  plainEnglish: string;
  exampleOrAnalogy: string;
  whereToGet?: string;
}

export interface SoftwareResource {
  id: string;
  name: string;
  module: CareerModule | 'both';
  category: string;
  pricing: 'Free' | 'Freemium' | 'Paid (Free Trial)' | 'Paid';
  whatItDoes: string;
  whereToGet: string;
  url: string;
  beginnerTip: string;
}

export const SOFTWARE_RESOURCES: SoftwareResource[] = [
  // MOTION & PAID-AD TOOLS
  {
    id: 'tool-figma',
    name: 'Figma',
    module: 'both',
    category: 'UI & Ad Layout Design',
    pricing: 'Freemium',
    whatItDoes: 'Free browser/desktop design app where you lay out ad frames, typography, buttons, and app screens before animating or coding them.',
    whereToGet: 'figma.com (works in browser or free Mac/Windows app)',
    url: 'https://www.figma.com',
    beginnerTip: 'The Free Starter plan is all you need to design every ad frame and UI screen in this studio.',
  },
  {
    id: 'tool-ae',
    name: 'Adobe After Effects',
    module: 'motion',
    category: 'Industry-Standard Motion Graphics',
    pricing: 'Paid (Free Trial)',
    whatItDoes: 'The #1 software agencies and brands hire for to animate ads, typography, UI launches, and logo reveals.',
    whereToGet: 'adobe.com/products/aftereffects (Creative Cloud app)',
    url: 'https://www.adobe.com/products/aftereffects.html',
    beginnerTip: 'Start with the 7-day free trial or single-app plan. Most remote Motion Designer jobs list After Effects as required.',
  },
  {
    id: 'tool-rive',
    name: 'Rive',
    module: 'both',
    category: 'Interactive UI Motion',
    pricing: 'Freemium',
    whatItDoes: 'Design and animate interactive buttons, icons, and characters that react to real mouse hovers and clicks inside websites and apps.',
    whereToGet: 'rive.app (runs in browser or free Mac/Windows desktop app)',
    url: 'https://rive.app',
    beginnerTip: 'Free plan lets you build full State Machines and export live interactive embeds for your portfolio.',
  },
  {
    id: 'tool-lottie',
    name: 'LottieFiles + Bodymovin',
    module: 'motion',
    category: 'Lightweight Web/App Animations',
    pricing: 'Freemium',
    whatItDoes: 'Turns your After Effects vector animations into tiny JSON code files that load instantly on websites and mobile apps.',
    whereToGet: 'lottiefiles.com (free plugin for After Effects)',
    url: 'https://lottiefiles.com',
    beginnerTip: 'Install the free LottieFiles plugin inside After Effects to preview and export tiny animations.',
  },
  {
    id: 'tool-davinci',
    name: 'DaVinci Resolve (Free + Fusion)',
    module: 'motion',
    category: 'Free After Effects Alternative & Editor',
    pricing: 'Free',
    whatItDoes: 'Hollywood-grade 100% free video editor with built-in Fusion motion graphics, keyframes, spline speed graphs, track mattes, and audio mixing with zero watermarks.',
    whereToGet: 'blackmagicdesign.com/products/davinciresolve (100% Free version)',
    url: 'https://www.blackmagicdesign.com/products/davinciresolve',
    beginnerTip: 'Best free replacement for After Effects on Windows and Mac. Covers paid ads, kinetic typography, UGC edits, and sound mixing.',
  },
  {
    id: 'tool-cavalry',
    name: 'Cavalry (Free Starter)',
    module: 'motion',
    category: 'Free 2D Motion Graphics Alternative',
    pricing: 'Freemium',
    whatItDoes: 'Modern 2D motion graphics app built specifically for kinetic typography, clean brand systems, UI launches, and vector motion as a free alternative to After Effects.',
    whereToGet: 'cavalry.scenegroup.co (Free Starter tier for Windows & Mac)',
    url: 'https://cavalry.scenegroup.co/',
    beginnerTip: 'Pair Cavalry Free + DaVinci Resolve Free + Rive Free to build your entire Motion portfolio at $0.',
  },
  {
    id: 'tool-sfx',
    name: 'Freesound / Pixabay Audio / Epidemic Sound',
    module: 'motion',
    category: 'Sound Effects & Music',
    pricing: 'Freemium',
    whatItDoes: 'Download clean whooshes, UI clicks, risers, and background beats so your motion work sounds like a real agency commercial.',
    whereToGet: 'pixabay.com/sound-effects (free) or epidemicsound.com (paid)',
    url: 'https://pixabay.com/sound-effects/',
    beginnerTip: 'Start with Pixabay Sound Effects or Freesound.org for 100% free whooshes and UI clicks.',
  },
  {
    id: 'tool-meta-ads',
    name: 'Meta Ad Library',
    module: 'motion',
    category: 'Real-World Ad Research',
    pricing: 'Free',
    whatItDoes: 'Free public database of every active Facebook and Instagram ad running right now so you can study winning hooks and find ads to upgrade.',
    whereToGet: 'facebook.com/ads/library (no account needed)',
    url: 'https://www.facebook.com/ads/library/',
    beginnerTip: 'Use this for Deliverable 6 (Before & After Upgrade): find a boring static ad from a real brand and animate a 10x better version.',
  },
  {
    id: 'tool-vimeo',
    name: 'Vimeo / Loom / Frame.io',
    module: 'both',
    category: 'Crisp Video Hosting & Walkthroughs',
    pricing: 'Freemium',
    whatItDoes: 'Host crisp, ad-free video embeds for your showreel (Vimeo) or record 60-second screen walkthroughs for hiring managers (Loom).',
    whereToGet: 'vimeo.com and loom.com',
    url: 'https://www.loom.com',
    beginnerTip: 'Sending a 60-second Loom walkthrough with a job test project makes you stand out instantly.',
  },

  // CREATIVE DEV TOOLS
  {
    id: 'tool-vscode',
    name: 'VS Code (or Cursor)',
    module: 'creative_dev',
    category: 'Code Editor',
    pricing: 'Free',
    whatItDoes: 'The free desktop app where you write, preview, and organize your website code (HTML, CSS, React, TypeScript).',
    whereToGet: 'code.visualstudio.com (free for Mac & Windows)',
    url: 'https://code.visualstudio.com',
    beginnerTip: 'Download VS Code first. Think of it as Google Docs, but built specifically for writing website code.',
  },
  {
    id: 'tool-node',
    name: 'Node.js (LTS)',
    module: 'creative_dev',
    category: 'JavaScript Runtime',
    pricing: 'Free',
    whatItDoes: 'The free engine your computer needs to run React, Next.js, Tailwind CSS, and install code packages with `npm`.',
    whereToGet: 'nodejs.org (click the big green LTS download button)',
    url: 'https://nodejs.org',
    beginnerTip: 'Install the LTS (Long Term Support) version once and restart VS Code. That gives you both `node` and `npm`.',
  },
  {
    id: 'tool-github',
    name: 'GitHub',
    module: 'creative_dev',
    category: 'Code Portfolio & Version Control',
    pricing: 'Free',
    whatItDoes: 'Free website where developers store their code projects so hiring managers can inspect your clean code and connect it to live hosting.',
    whereToGet: 'github.com (create a free account + optional GitHub Desktop app)',
    url: 'https://github.com',
    beginnerTip: 'If terminal Git commands feel scary at first, download the free GitHub Desktop app to upload projects with 2 clicks.',
  },
  {
    id: 'tool-vercel',
    name: 'Vercel (or Netlify)',
    module: 'creative_dev',
    category: 'Free Live Website Hosting',
    pricing: 'Free',
    whatItDoes: 'Turns your GitHub code project into a fast, live website link (`yourproject.vercel.app`) automatically every time you save changes.',
    whereToGet: 'vercel.com (sign in with GitHub, 100% free Hobby tier)',
    url: 'https://vercel.com',
    beginnerTip: 'Never send a hiring manager a ZIP file of code. Connect your GitHub repo to Vercel so they can click a live URL.',
  },
  {
    id: 'tool-gsap',
    name: 'GSAP (GreenSock) + Lenis',
    module: 'creative_dev',
    category: 'Pro Web Animation Libraries',
    pricing: 'Free',
    whatItDoes: 'Industry-standard JavaScript animation engine used on almost every award-winning agency website for smooth scroll reveals and timelines.',
    whereToGet: 'gsap.com (install in project via `npm install gsap lenis`)',
    url: 'https://gsap.com',
    beginnerTip: 'GSAP + ScrollTrigger is free for portfolios and standard sites. Its docs have interactive playgrounds.',
  },
  {
    id: 'tool-r3f',
    name: 'Three.js / React Three Fiber + Blender',
    module: 'creative_dev',
    category: '3D on the Web',
    pricing: 'Free',
    whatItDoes: 'Blender (free 3D app) exports `.glb` 3D models; Three.js & React Three Fiber display and animate them live inside a web browser.',
    whereToGet: 'blender.org (free) and docs.pmnd.rs/react-three-fiber',
    url: 'https://www.blender.org',
    beginnerTip: 'You do not have to be a 3D modeler! You can grab free CC0 `.glb` models from Poly Pizza or Sketchfab and light/animate them in code.',
  },
];

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  // MOTION & PAID-AD JARGON
  {
    term: 'Safe Zones',
    aliases: ['safe zone', 'safe-zone', 'safe margin'],
    module: 'motion',
    plainEnglish: 'The invisible "danger borders" around a TikTok, Instagram Reel, or YouTube Short where the app puts the Like button, caption, and username.',
    exampleOrAnalogy: 'If you put your ad text at the very bottom, TikTok covers it with the caption. Staying inside the Safe Zone guarantees viewers can actually read your text.',
  },
  {
    term: 'Precomp (Precompose)',
    aliases: ['precomp', 'precomps', 'precompose'],
    module: 'motion',
    plainEnglish: 'Grouping several layers together into one tidy "folder layer" inside After Effects so you can move, resize, or reuse them as a single piece.',
    exampleOrAnalogy: 'Like putting 10 loose sheets of paper into one folder so you can slide the whole folder across your desk at once.',
  },
  {
    term: 'Null Object',
    aliases: ['null', 'nulls', 'master null', '2-null'],
    module: 'motion',
    plainEnglish: 'An invisible "handle" layer in After Effects that does not show up in the final video, used to control the movement of multiple layers attached (parented) to it.',
    exampleOrAnalogy: 'Like the wooden crossbar on a marionette puppet: move the crossbar once and every attached string moves together.',
  },
  {
    term: 'Track Matte',
    aliases: ['track mattes', 'alpha matte'],
    module: 'motion',
    plainEnglish: 'Using one invisible shape layer as a "cookie cutter" window so another layer (like a headline) only appears when it slides inside that window.',
    exampleOrAnalogy: 'That sleek effect where text smoothly rises out of thin air above an invisible line? That is an Alpha Track Matte.',
  },
  {
    term: 'Graph Editor (Speed vs. Value Graph)',
    aliases: ['graph editor', 'speed graph', 'value graph', 'easing', 'curves', 'easy ease', 'f9'],
    module: 'motion',
    plainEnglish: 'A visual curve chart in After Effects that controls HOW FAST an object speeds up and slows down between two points (keyframes).',
    exampleOrAnalogy: 'Default animation moves like a robot (same speed from start to stop). Pulling the Speed Graph makes it snap in fast and glide to a silky stop like an Apple commercial.',
  },
  {
    term: 'Expressions (wiggle, loopOut, valueAtTime)',
    aliases: ['expressions', 'wiggle', 'loopout', 'valueattime', 'inertial bounce'],
    module: 'motion',
    plainEnglish: 'Tiny 1-line copy-paste formulas in After Effects that automate repetitive animation (like endless looping or bouncy settles) so you do not have to set 50 manual keyframes.',
    exampleOrAnalogy: 'Typing `loopOut("cycle")` tells After Effects: "repeat these 2 keyframes forever." You do not need to be a programmer to use them.',
  },
  {
    term: 'Direct-Response / DTC Paid Ad',
    aliases: ['direct-response', 'dtc', 'paid-ad', 'paid ad', 'conversion', 'cta'],
    module: 'motion',
    plainEnglish: 'An online video ad (usually on Instagram, TikTok, or Facebook) for a Direct-To-Consumer brand (like skincare, drinks, or gadgets) designed to make viewers click "Shop Now" (the CTA = Call To Action).',
    exampleOrAnalogy: 'Unlike artsy Super Bowl commercials, DTC paid ads grab attention in 1-3 seconds, show the product solving a problem, and drive instant clicks.',
  },
  {
    term: '3-Second Thumb-Stop Hook',
    aliases: ['thumb-stop', 'hook', 'pattern interrupt'],
    module: 'motion',
    plainEnglish: 'The very first 1 to 3 seconds of a video ad engineered to visually shock or intrigue someone enough to stop their thumb from scrolling past.',
    exampleOrAnalogy: 'Never start with a slow fade-in or logo. Start mid-action with bold motion, a surprising visual, or a punchy headline right on Frame 1.',
  },
  {
    term: 'UGC (User-Generated Content) Hybrid',
    aliases: ['ugc'],
    module: 'motion',
    plainEnglish: 'Raw, casual phone video of a real person talking about a product, upgraded by a motion designer with clean animated captions, 5-star review popups, and product callouts.',
    exampleOrAnalogy: 'Brands love UGC because it feels authentic, and they hire motion designers to polish it so it looks sharp and converts 2x better.',
  },
  {
    term: 'Aspect Ratios (9:16, 4:5, 1:1, 16:9)',
    aliases: ['9:16', '4:5', '1:1', '16:9'],
    module: 'motion',
    plainEnglish: 'The shape of the video screen: 9:16 is tall vertical phone (TikTok/Reels), 4:5 is tall rectangle (Instagram Feed), 1:1 is square, and 16:9 is wide desktop/YouTube.',
    exampleOrAnalogy: 'Agencies often ask for the same ad in both 9:16 and 4:5 so it fills the whole screen on both Reels and the main feed.',
  },
  {
    term: 'SFX, Ducking & -14 LUFS',
    aliases: ['sfx', 'ducking', 'lufs', 'risers', 'whooshes'],
    module: 'motion',
    plainEnglish: 'SFX = Sound Effects (soft whooshes, clicks). Ducking = automatically lowering background music when someone speaks. -14 LUFS = the standard loudness level so your video is not too quiet or ear-splitting on social media.',
    exampleOrAnalogy: 'Good sound design is the secret hack that makes a decent animation instantly feel like a $10,000 agency commercial.',
  },
  {
    term: 'Continuously Rasterize',
    aliases: ['continuously rasterize', 'vector'],
    module: 'motion',
    plainEnglish: 'The little "sun" icon switch in After Effects that keeps logos, icons, and Figma vectors 100% razor-sharp even when you zoom in 500%.',
    exampleOrAnalogy: 'Without it, zooming into a logo makes it blurry like a stretched photo. Turning it on re-draws the sharp math edges at every size.',
  },
  {
    term: 'Lottie / dotLottie (.lottie)',
    aliases: ['lottie', 'dotlottie', '.lottie', 'bodymovin', 'json', 'thorvg'],
    module: 'motion',
    plainEnglish: 'A way to export vector animations as a tiny JSON or zipped `.lottie` (dotLottie) file instead of a heavy MP4 video. Modern dotLottie adds smaller bundles, cross-platform ThorVG rendering parity, theme slots, and basic state machines.',
    exampleOrAnalogy: 'Think of the animated heart when you like a post or the loading spinner in an app: crisp at any screen size and under 50KB.',
    whereToGet: 'lottiefiles.com',
  },
  {
    term: 'Rive, State Machines & Data Binding',
    aliases: ['rive', 'state machine', 'state machines', 'data binding'],
    module: 'both',
    plainEnglish: 'A real-time interactive motion engine where animations react live to user input (hover, click, drag) via State Machines and connect directly to live app data (text, numbers, colors, images) via Data Binding.',
    exampleOrAnalogy: 'Video only plays start to finish. Rive lets a live button react to clicks and even display a real user balance or name inside the animation at ~16KB.',
    whereToGet: 'rive.app',
  },
  {
    term: 'MOGRT & Essential Graphics',
    aliases: ['mogrt', 'essential graphics'],
    module: 'motion',
    plainEnglish: 'A reusable Motion Graphics Template you build in After Effects so you (or a video editor) can swap headlines, colors, and clips in seconds without re-animating.',
    exampleOrAnalogy: 'Like a custom stamp: build the animation once, then crank out 10 ad variations in 15 minutes.',
  },
  {
    term: 'H.264 / Bitrate / Color Banding',
    aliases: ['h.264', 'h.265', 'bitrate', 'banding', '16 bpc', 'rec.709'],
    module: 'motion',
    plainEnglish: 'H.264 is the universal `.mp4` video format. Bitrate (e.g. 12-16 Mbps) controls sharpness vs file size. Color Banding is ugly blocky stripes in smooth gradients (fixed by using 16-bit color depth).',
    exampleOrAnalogy: 'Exporting with the right H.264 bitrate keeps your video super crisp while staying small enough to upload to Slack, Meta, or your portfolio.',
  },
  {
    term: 'Showreel',
    aliases: ['showreel', 'reel'],
    module: 'motion',
    plainEnglish: 'A tight 45 to 60-second highlight montage of your absolute best motion shots cut to music. It is the #1 thing Creative Directors watch first.',
    exampleOrAnalogy: 'Think of it as a movie trailer for your skills — open with your single best 3-second shot immediately so they want to hire you.',
  },

  // CREATIVE DEVELOPER JARGON
  {
    term: 'React & Next.js',
    aliases: ['react', 'next.js', 'nextjs', 'component'],
    module: 'creative_dev',
    plainEnglish: 'React is the most popular toolkit for building modern interactive websites out of reusable building blocks ("components" like a Navbar or Card). Next.js is a framework built on top of React for fast, full websites.',
    exampleOrAnalogy: 'HTML/CSS/JS are raw Lego bricks; React & Next.js are the pro kit that lets you build complex sites cleanly and fast.',
    whereToGet: 'nodejs.org + VS Code',
  },
  {
    term: 'TypeScript',
    aliases: ['typescript', 'tsc'],
    module: 'creative_dev',
    plainEnglish: 'JavaScript with built-in spellcheck for your data. It catches typos and bugs BEFORE your website ever goes live.',
    exampleOrAnalogy: 'If a component expects a number for `score` and you accidentally pass text, TypeScript underlines it in red immediately so your site never crashes.',
  },
  {
    term: 'Tailwind CSS',
    aliases: ['tailwind'],
    module: 'creative_dev',
    plainEnglish: 'A styling system that lets you style spacing, fonts, colors, and layouts directly on your HTML elements using short class names like `p-6 rounded-xl` instead of hunting through giant CSS files.',
    exampleOrAnalogy: 'Almost every modern startup and creative agency uses Tailwind because you can match a Figma design twice as fast.',
  },
  {
    term: 'Fluid Typography & clamp()',
    aliases: ['clamp()', 'clamp', 'fluid typography', '100dvh', 'dvh'],
    module: 'creative_dev',
    plainEnglish: 'A CSS formula `clamp(min, ideal, max)` that smoothly grows or shrinks text based on screen width without sudden jumps. `100dvh` means "100% of the visible phone screen height" so mobile Safari bars never cut off your button.',
    exampleOrAnalogy: 'Like auto-fitting a headline so it looks huge and bold on a 27-inch monitor and still fits cleanly on an iPhone without writing 5 separate rules.',
  },
  {
    term: 'CSS Grid & Subgrid',
    aliases: ['grid', 'subgrid'],
    module: 'creative_dev',
    plainEnglish: 'Built-in CSS layout tools that snap cards, columns, and headlines into exact magazine-style rows and columns.',
    exampleOrAnalogy: 'Like the invisible layout grid lines in Figma or a luxury print magazine, coded directly into the browser.',
  },
  {
    term: 'GPU Compositing & 60fps',
    aliases: ['gpu', '60fps', 'transform', 'opacity', 'paint flashing', 'jank'],
    module: 'creative_dev',
    plainEnglish: '60fps means smooth, buttery 60 frames per second motion. Animating ONLY `transform` (move/scale/rotate) and `opacity` runs on the graphics chip (GPU) so it stays silky smooth instead of stuttering ("jank").',
    exampleOrAnalogy: 'Animating `width` or `top` forces the browser to recalculate the entire page every frame (laggy). `transform` slides it on a separate smooth glass layer.',
  },
  {
    term: 'GSAP (100% Free), ScrollTrigger & useGSAP',
    aliases: ['gsap', 'scrolltrigger', 'splittext', 'morphsvg', 'usegsap', 'gsap.context', 'revert'],
    module: 'creative_dev',
    plainEnglish: 'GSAP (including SplitText, MorphSVG, DrawSVG, and ScrollSmoother) became 100% free for commercial sites in 2025. ScrollTrigger ties animations to scrolling, and `useGSAP()` (`@gsap/react`) or `gsap.context()` cleans them up safely in React.',
    exampleOrAnalogy: 'Think of GSAP as After Effects timelines written in clean JavaScript, now with all pro plugins unlocked for free.',
    whereToGet: 'gsap.com (`npm install gsap @gsap/react`)',
  },
  {
    term: 'Spring Physics & Motion (formerly Framer Motion)',
    aliases: ['spring', 'motion/react', 'framer motion', 'lazymotion', 'layoutid', 'damping', 'stiffness'],
    module: 'creative_dev',
    plainEnglish: 'Framer Motion was renamed to Motion (`import { motion } from "motion/react"`). Instead of fixed timers, Spring Physics uses stiffness and damping so fast clicks redirect smoothly mid-flight. Use `LazyMotion` to keep bundle weight tiny (~6KB shell).',
    exampleOrAnalogy: 'That silky Apple iOS feel when you flick a card or tap tabs rapidly? That is interruptible spring physics.',
  },
  {
    term: 'Lenis Smooth Scroll',
    aliases: ['lenis'],
    module: 'creative_dev',
    plainEnglish: 'A tiny lightweight library that gives desktop mouse-wheel scrolling a silky, weighted editorial glide without breaking native scrollbars or accessibility.',
    exampleOrAnalogy: 'Used on tons of Awwwards-winning studio sites to make scrolling feel intentional and luxurious.',
  },
  {
    term: 'Three.js, React Three Fiber (R3F) & .GLB',
    aliases: ['three.js', 'react three fiber', 'r3f', 'webgl', 'glb', 'draco', 'dpr'],
    module: 'creative_dev',
    plainEnglish: 'Three.js / R3F lets you put interactive 3D objects right inside a webpage. A `.glb` is a 3D model file (like a JPEG for 3D), and Draco compresses it so it downloads in under 1 second instead of 20 seconds.',
    exampleOrAnalogy: 'Like the interactive 3D rotating iPhone or sneakers you can spin with your mouse on product launch sites.',
    whereToGet: 'blender.org & docs.pmnd.rs/react-three-fiber',
  },
  {
    term: 'GLSL Shaders',
    aliases: ['glsl', 'shader', 'shaders', 'fragment shader', 'uniforms'],
    module: 'creative_dev',
    plainEnglish: 'Short graphics mini-programs that run directly on the graphics card (GPU) to paint live liquid gradients, glass distortions, or ripples reacting to your mouse cursor.',
    exampleOrAnalogy: 'Instead of loading a huge 50MB video background, a 25-line shader paints silky live visuals in real time at near-zero file size.',
  },
  {
    term: 'Lighthouse, Core Web Vitals & CLS',
    aliases: ['lighthouse', 'core web vitals', 'cls', 'fcp'],
    module: 'creative_dev',
    plainEnglish: 'Google Chrome’s built-in report card (0-100) that grades how fast and stable your website loads. CLS (Cumulative Layout Shift) checks that text/buttons do not jump around while images load.',
    exampleOrAnalogy: 'Right-click any page in Chrome -> Inspect -> Lighthouse tab -> Analyze. Scoring 90+ tells engineering managers you ship fast production code.',
  },
  {
    term: 'prefers-reduced-motion & Accessibility (A11y)',
    aliases: ['prefers-reduced-motion', 'reduced-motion', 'accessibility', 'a11y', 'focus-visible', 'aria'],
    module: 'creative_dev',
    plainEnglish: 'Making sure your site works with a keyboard (Tab/Enter/Escape) and respects the user’s OS "Reduce Motion" setting so people who get motion sickness still get a clean experience.',
    exampleOrAnalogy: 'Senior engineers check this immediately — adding it takes 5 lines of code and puts you ahead of 90% of applicants.',
  },
  {
    term: 'IntersectionObserver & ResizeObserver',
    aliases: ['intersectionobserver', 'resizeobserver', 'requestanimationframe', 'raf'],
    module: 'creative_dev',
    plainEnglish: 'Built-in browser watchers: IntersectionObserver tells you when an element scrolls onto the screen (so you can trigger an animation or pause a 3D scene when off-screen); ResizeObserver watches when a box changes size.',
    exampleOrAnalogy: 'Way faster and cleaner than constantly checking scroll position 100 times a second.',
  },
  {
    term: 'W-2, ATS & README',
    aliases: ['w-2', 'ats', 'readme'],
    module: 'both',
    plainEnglish: 'W-2 = a full-time salaried employee job (with benefits, not freelance). ATS = the automated resume scanner companies use to filter keywords. README = the front-page summary file on a GitHub project.',
    exampleOrAnalogy: 'Putting a 10-second preview GIF and live URL at the top of your GitHub README lets busy hiring managers fall in love with your work in 10 seconds.',
  },
  {
    term: 'Hold Rate (ThruPlay), CTR, CPA/CAC & ROAS',
    aliases: ['hold rate', 'thruplay', 'ctr', 'cpa', 'cac', 'roas', 'hook rate'],
    module: 'motion',
    plainEnglish: 'The 5 paid-ad scorecards: Hook Rate (3s watch %), Hold Rate (15s/ThruPlay watch %), CTR (click %), CPA/CAC (ad cost per new buyer), and ROAS (dollars earned per $1 spent on ads).',
    exampleOrAnalogy: 'Low Hook Rate = fix seconds 0-3. High Hook Rate + low Hold Rate = speed up seconds 3-15. High Hold Rate + low CTR = sharpen the offer and CTA.',
  },
  {
    term: 'Test Weeks vs. Scale Weeks & Creative Fatigue',
    aliases: ['test weeks', 'scale weeks', 'creative fatigue', 'hook swaps'],
    module: 'motion',
    plainEnglish: 'Test Weeks prioritize speed (3-4 ad concepts x 4-6 hook/CTA variants per week) to find winners; Scale Weeks polish winning ads to carry real ad spend. Creative Fatigue happens when audiences get bored of an ad and costs rise.',
    exampleOrAnalogy: 'Swapping 3 fresh opening hooks onto a winning body resets Creative Fatigue in 15 minutes instead of starting from zero.',
  },
  {
    term: 'ProRes 4444 (Alpha) vs. H.264 Delivery',
    aliases: ['prores', 'prores 4444', 'alpha channel', 'codec'],
    module: 'motion',
    plainEnglish: 'ProRes 422 HQ and ProRes 4444 (which includes a transparent Alpha channel) are huge high-quality studio master files for editors. H.264 MP4 (12-16 Mbps) is the lightweight delivery format for Slack, portfolios, and ad platforms.',
    exampleOrAnalogy: 'Never send a 2GB ProRes file for client review on Slack, and never hand an editor a compressed H.264 when they need a transparent overlay.',
  },
  {
    term: 'AI Ad Pipeline (Veo 3.1, Kling, Runway, ElevenLabs)',
    aliases: ['veo', 'kling', 'runway', 'higgsfield', 'elevenlabs', 'heygen', 'arcads', 'firefly'],
    module: 'motion',
    plainEnglish: 'Modern 2026 generative tools used for fast B-roll plates, stylized hooks, and commercial voiceovers (OpenAI retired Sora in 2026). Pros cut AI clips to 1.5-2.5s and composite crisp human Figma type and curves on top.',
    exampleOrAnalogy: 'AI generates raw ingredients fast; your human taste, typography, easing, and sound design turn it into a high-converting ad.',
  },
  {
    term: 'Cinema 4D MoGraph & Multi-Pass EXR',
    aliases: ['cinema 4d', 'c4d', 'mograph', 'redshift', 'multi-pass', 'exr'],
    module: 'motion',
    plainEnglish: 'Cinema 4D + Redshift is the commercial 3D agency standard (famous for MoGraph Cloners/Effectors). Multi-Pass EXR splits 3D renders into separate Shadow, Depth, and Beauty layers so 2D motion designers can tweak lighting in After Effects without re-rendering.',
    exampleOrAnalogy: 'Like receiving a layered Photoshop file from a 3D artist instead of a flat JPEG.',
  },
  {
    term: 'CSS View Transitions & Scroll-Driven Animations',
    aliases: ['view transition', 'view transitions', 'scroll-driven', 'animation-timeline'],
    module: 'creative_dev',
    plainEnglish: 'Native browser CSS features that animate page/state transitions and scroll reveals directly on the GPU compositor with 0 KB of JavaScript.',
    exampleOrAnalogy: 'Use 0 KB native CSS for clean scroll reveals, and save GSAP/Motion for complex timelines, springs, and SVG morphs.',
  },
  {
    term: 'Next.js App Router, "use client" & Hydration',
    aliases: ['use client', 'hydration', 'server component', 'app router'],
    module: 'creative_dev',
    plainEnglish: 'In Next.js App Router, pages render static HTML on the server first. Adding `"use client"` at the top of an animated component tells React to run browser hooks (`useGSAP`, `motion/react`) cleanly during Hydration without mismatch errors.',
    exampleOrAnalogy: 'Keep `"use client"` islands small around your interactive widgets so the rest of the page loads instantaneously.',
  },
  {
    term: 'WebGPU & TSL (Three.js Shading Language)',
    aliases: ['webgpu', 'tsl', 'wgsl'],
    module: 'creative_dev',
    plainEnglish: 'WebGPU is the modern successor to WebGL for faster browser 3D graphics; TSL lets you write Three.js shaders once in JavaScript and compile them to both WebGPU and WebGL. WebGL fallback is still mandatory in 2026.',
    exampleOrAnalogy: 'Master WebGL/R3F first, and know WebGPU + TSL so you sound up to date in agency tech screens.',
  },
  {
    term: 'Draw Calls, InstancedMesh & KTX2 Compression',
    aliases: ['draw call', 'draw calls', 'instancedmesh', 'ktx2'],
    module: 'creative_dev',
    plainEnglish: 'Every 3D mesh sends a Draw Call to the GPU (keep total scene draw calls under ~100). `InstancedMesh` draws hundreds of repeated shapes in 1 call; KTX2 keeps textures compressed inside GPU memory so phones do not crash.',
    exampleOrAnalogy: 'One delivery truck carrying 500 identical boxes (`InstancedMesh`) beats 500 separate trucks.',
  },
  {
    term: 'Design Systems, Motion Tokens & Storybook',
    aliases: ['design system', 'motion token', 'motion tokens', 'storybook', 'tokens studio'],
    module: 'both',
    plainEnglish: 'Reusable UI component rules and named variables (`--motion-fast: 150ms`, `--spring-snappy`) shared between Figma and code. Storybook displays every component state in isolation for testing accessibility and reduced motion.',
    exampleOrAnalogy: 'A Design System turns one-off cool animations into a consistent language an entire remote team can ship with.',
  },
  {
    term: 'Unpaid Take-Home Test Boundaries',
    aliases: ['unpaid', 'take-home', 'red flag', 'stipend'],
    module: 'both',
    plainEnglish: 'A fair unpaid interview test takes 1 to 4 hours max on a generic prompt with provided assets. Full-day/weekend builds or ready-to-run live client ads should be compensated.',
    exampleOrAnalogy: 'Polite pro script: "Happy to do a scoped 2-3 hour skill check; for a full multi-format campaign test, do you offer a test stipend?"',
  },
  {
    term: 'Keyframe',
    aliases: ['keyframe', 'keyframes'],
    module: 'motion',
    plainEnglish: 'A saved marker on a timeline that tells the software "at this exact second, this object must be at this position, size, or opacity." The computer draws every frame in between automatically.',
    exampleOrAnalogy: 'Setting Position at 0:00 off-screen left and Position at 0:00.4 in the center creates a slide-in animation from just two keyframes.',
  },
  {
    term: 'Cubic-Bezier, Easing & Overshoot',
    aliases: ['bezier', 'cubic-bezier', 'easing', 'ease-out', 'overshoot'],
    module: 'both',
    plainEnglish: 'The curve that controls how fast an animation speeds up and slows down. "Overshoot" means going slightly past the landing spot and settling back like a real physical object.',
    exampleOrAnalogy: 'cubic-bezier(0.16, 1, 0.3, 1) launches fast and glides softly to a stop like Apple or Linear UI instead of moving like a stiff robot.',
  },
  {
    term: 'Frame Rate (24fps / 30fps / 60fps)',
    aliases: ['24fps', '30fps', '60fps', 'fps', 'frame rate'],
    module: 'both',
    plainEnglish: 'How many pictures flash on screen each second. 24fps feels cinematic, 30fps is standard for social video ads, and 60fps feels ultra-smooth for software UI and interactive websites.',
    exampleOrAnalogy: 'Exporting a TikTok ad at 30fps keeps file sizes crisp, while animating a SaaS product UI or website interaction at 60fps makes it feel buttery.',
  },
  {
    term: 'Parenting & Null Objects',
    aliases: ['parenting', 'parent', 'null object'],
    module: 'motion',
    plainEnglish: 'Linking layers ("children") to one master layer ("parent") so when you move, scale, or rotate the parent, every child follows automatically while keeping its own motion.',
    exampleOrAnalogy: 'Parenting a product bottle, shadow, and price badge to one invisible Null Object lets you zoom all three together with a single keyframe.',
  },
  {
    term: 'VBR (Variable Bitrate), Render Queue & Media Encoder',
    aliases: ['vbr', 'bitrate', 'render queue', 'media encoder'],
    module: 'motion',
    plainEnglish: 'Bitrate is how much data per second a video uses; VBR spends extra quality on fast motion and saves space on still frames. Render Queue / Media Encoder are the export tools that save your timeline as a finished MP4 or MOV.',
    exampleOrAnalogy: 'Exporting a 9:16 paid ad with H.264 VBR 1-Pass at 10-15 Mbps keeps text razor-sharp under 15 MB so Meta/TikTok does not crush it.',
  },
  {
    term: 'Blender (Free 3D Studio)',
    aliases: ['blender'],
    module: 'both',
    plainEnglish: 'The industry-standard, 100% free 3D modeling, lighting, and animation software used by solo motion designers, game studios, and Creative Developers to build 3D product shots and .glb web models.',
    exampleOrAnalogy: 'Spinning a 3D cold-brew can with studio rim lighting in Blender and exporting transparent frames into your 9:16 paid ad or .glb into Three.js.',
  },
  {
    term: 'KPI (Key Performance Indicator)',
    aliases: ['kpi', 'kpis'],
    module: 'both',
    plainEnglish: 'The specific business scoreboard number a team is paid to improve (like Hook Rate, CTR, ROAS, or sign-up conversion rate).',
    exampleOrAnalogy: 'If a client KPI is 30% Hook Rate, your #1 job in seconds 0-3 is stopping thumbs, not showing a slow logo fade.',
  },
  {
    term: 'B-Roll, Storyboard & Styleframe',
    aliases: ['b-roll', 'storyboard', 'styleframe', 'styleframes'],
    module: 'motion',
    plainEnglish: 'A Storyboard is rough sketches showing shot order; a Styleframe is 1 finished still image proving final colors and fonts before animating; B-Roll is supporting footage (like pouring coffee or hands typing) layered under captions.',
    exampleOrAnalogy: 'Getting client approval on 3 Figma Styleframes before animating saves 10 hours of painful rework.',
  },
  {
    term: 'Tracking, Leading & Visual Hierarchy',
    aliases: ['tracking', 'leading', 'hierarchy', 'visual hierarchy', 'kerning'],
    module: 'both',
    plainEnglish: 'Tracking is the spacing between letters in a word; Leading is vertical space between lines; Visual Hierarchy uses size, weight, and contrast so the eye reads Headline -> Benefit -> Button in exact order.',
    exampleOrAnalogy: 'Making the main headline 3x bigger than the subtext with tight -2% tracking makes an ad readable in 0.5 seconds.',
  },
  {
    term: 'BPM (Beats Per Minute)',
    aliases: ['bpm'],
    module: 'motion',
    plainEnglish: 'The tempo speed of a music track. Cutting scenes and landing text pops directly on the musical beat makes motion feel twice as polished and expensive.',
    exampleOrAnalogy: 'At 120 BPM there are 2 beats per second, so placing a sharp cut every 0.5s or 1.0s locks your reel into the rhythm.',
  },
  {
    term: 'HTML, CSS, JavaScript & The DOM',
    aliases: ['html', 'css', 'javascript', 'dom'],
    module: 'creative_dev',
    plainEnglish: 'HTML is the skeleton (headings, buttons, images), CSS is the styling (colors, layout, animations), JavaScript is the interactive brain, and the DOM (Document Object Model) is the live tree of elements the browser draws on screen.',
    exampleOrAnalogy: 'When you click a button, JavaScript updates a CSS class on a DOM element so a menu slides open smoothly.',
  },
  {
    term: 'Flexbox, Viewport & rem Units',
    aliases: ['flexbox', 'viewport', 'rem'],
    module: 'creative_dev',
    plainEnglish: 'Flexbox arranges items cleanly in rows or columns; Viewport is the visible screen size (phone vs laptop); rem is a scalable size unit tied to the root text size so layouts stay accessible.',
    exampleOrAnalogy: 'Using Flexbox with gap-4 and rem font sizes guarantees your buttons align cleanly on both a 390px iPhone and a 1440px monitor.',
  },
  {
    term: 'GPU Compositor & Layout Thrashing',
    aliases: ['compositor', 'layout thrashing', 'reflow', 'repaint'],
    module: 'creative_dev',
    plainEnglish: 'Animating transform and opacity runs on the fast GPU Compositor at 60fps. Animating width, height, top, or left forces the CPU to recalculate the entire page layout every frame ("Layout Thrashing"), causing laggy stutter.',
    exampleOrAnalogy: 'Moving a drawer with transform: translateX() stays silky 60fps on old phones; animating left: 0px jitters.',
  },
  {
    term: 'Canvas, Vertex, Fragment & glTF / GLB',
    aliases: ['canvas', 'vertex', 'fragment', 'gltf', 'glb'],
    module: 'creative_dev',
    plainEnglish: 'Canvas is the HTML drawing surface for 2D/3D graphics. A Vertex is a 3D corner point; a Fragment is one pixel colored by a shader; glTF / GLB is the standard lightweight 3D file format for the web (like JPEG for 3D).',
    exampleOrAnalogy: 'Exporting a product from Blender as a Draco-compressed .glb under 2 MB and rendering it inside a Three.js Canvas.',
  },
  {
    term: 'Git, GitHub, Pull Request (PR), Vite, npm, Bundle Size & Vercel',
    aliases: ['git', 'github', 'pull request', 'vite', 'npm', 'vercel', 'bundle size'],
    module: 'creative_dev',
    plainEnglish: 'Git tracks code changes; GitHub stores code online; a Pull Request (PR) submits code for team review; npm installs packages; Vite bundles your app fast; Bundle Size is how many KB users download; Vercel deploys your live URL in 30 seconds.',
    exampleOrAnalogy: 'Pushing a clean feature branch to GitHub, opening a PR with a 30s Loom preview, and sharing the live Vercel preview link.',
  },
  {
    term: 'React Hooks (useState, useEffect, useLayoutEffect, useRef) & StrictMode',
    aliases: ['usestate', 'useeffect', 'uselayouteffect', 'useref', 'strictmode'],
    module: 'creative_dev',
    plainEnglish: 'useState remembers changing UI values (like open/closed); useRef grabs a real DOM element for GSAP; useEffect / useLayoutEffect run setup & cleanup code when a component appears; StrictMode runs effects twice in dev mode to catch missing animation cleanups early.',
    exampleOrAnalogy: 'Wrapping GSAP inside useGSAP() or useLayoutEffect with ctx.revert() prevents StrictMode from duplicating scroll animations.',
  },
];

/**
 * Automatically finds glossary terms relevant to a given lesson's text so complete beginners
 * get instant plain-English explanations right inside the lesson without having to search.
 */
export function detectLessonGlossaryTerms(
  textBlob: string,
  module: CareerModule
): GlossaryEntry[] {
  const lower = textBlob.toLowerCase();
  const matched: GlossaryEntry[] = [];
  for (const entry of GLOSSARY_ENTRIES) {
    if (entry.module !== 'both' && entry.module !== module) continue;
    const keys = [entry.term.toLowerCase(), ...(entry.aliases || []).map((a) => a.toLowerCase())];
    if (keys.some((k) => lower.includes(k))) {
      matched.push(entry);
    }
  }
  return matched;
}

export function getToolsForLesson(textBlob: string, module: CareerModule): SoftwareResource[] {
  const lower = textBlob.toLowerCase();
  const moduleTools = SOFTWARE_RESOURCES.filter((t) => t.module === 'both' || t.module === module);
  const direct = moduleTools.filter((t) => {
    const nameWords = t.name.toLowerCase().split(/[\s/()]+/).filter((w) => w.length >= 3);
    return nameWords.some((w) => lower.includes(w));
  });
  return direct.length > 0 ? direct : moduleTools.slice(0, 3);
}
