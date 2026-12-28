import { CareerModule } from '../types/studio';

export interface IndustryPlaybook {
  id: string;
  industry: string;
  tagline: string;
  hiringVolume: 'Very High' | 'High' | 'Steady';
  whatTheyObsessOver: string[];
  jargonDecoded: Array<{ term: string; plainEnglish: string }>;
  portfolioAdapter: string;
  dayOneExercise: string;
}

export const INDUSTRY_PLAYBOOKS: Record<CareerModule, IndustryPlaybook[]> = {
  motion: [
    {
      id: 'ind-m-d2c',
      industry: 'D2C E-Commerce & Performance Paid Ads',
      tagline: 'CPG, Beauty, Fitness, Food & Beverage, Supplements, DTC Agencies',
      hiringVolume: 'Very High',
      whatTheyObsessOver: [
        '3-second Hook Rate (30%+) and 15-second Hold Rate on TikTok, Reels, and Meta Feed.',
        'Fast modular iteration: shipping 3 to 4 net-new concepts/week x 4 to 6 hook/CTA variants.',
        'Muted-first legibility inside 9:16 and 4:5 mobile safe zones plus -14 LUFS sound mixes.',
      ],
      jargonDecoded: [
        { term: 'Thumb-Stop / Hook Rate', plainEnglish: 'Percentage of scrollers who watch at least 3 seconds of your ad.' },
        { term: 'Creative Fatigue', plainEnglish: 'When a winning ad stops converting after 2-4 weeks because viewers have seen it too many times.' },
        { term: 'UGC Mashup', plainEnglish: 'Mixing casual phone-filmed creator clips with crisp motion graphics, callouts, and kinetic captions.' },
      ],
      portfolioAdapter:
        'Put a 9:16 + 4:5 Paid Ad Pack in Slot #1 showing 3 different 0-3s opening hooks for the same product, with a 2-line note on which metric (Hook Rate, Hold Rate, CTR) each edit targets.',
      dayOneExercise:
        'Pick any live brand from Meta Ad Library, rebuild their top static ad into a 15-second 9:16 motion ad with 3 alternate 0-3s hooks, and export muted-safe + -14 LUFS versions.',
    },
    {
      id: 'ind-m-saas',
      industry: 'SaaS, B2B Tech & AI Products',
      tagline: 'AI Startups, Developer Tools, Productivity Apps, Cloud Software',
      hiringVolume: 'Very High',
      whatTheyObsessOver: [
        'Clean, simplified UI abstraction (never raw unreadable 1080p screen recordings).',
        'Snappy, confident easing (85% incoming Speed Graph, zero cartoon bounce) that makes software feel fast.',
        'Interactive Rive (.riv) and dotLottie (.lottie) assets that engineers can drop straight into React/iOS.',
      ],
      jargonDecoded: [
        { term: 'UI Abstraction', plainEnglish: 'Redrawing a cluttered software screen into clean simplified cards so viewers understand the feature in 2 seconds.' },
        { term: 'Product Launch Sizzle', plainEnglish: 'A 30-60s high-energy launch video posted on X/LinkedIn/Product Hunt when a startup ships a new feature.' },
        { term: 'dotLottie / Rive', plainEnglish: 'Tiny vector animation files that run natively inside websites and mobile apps instead of heavy MP4 videos.' },
      ],
      portfolioAdapter:
        'Include one 30-second SaaS Feature Launch Film (rebuilt clean UI in Figma -> animated with 60fps camera glide) PLUS one live interactive Rive (.riv) or dotLottie micro-animation.',
      dayOneExercise:
        'Redesign 3 messy dashboard cards from any SaaS app in Figma into clean vector shapes, then animate a 12-second 60fps feature reveal explaining one clear user benefit.',
    },
    {
      id: 'ind-m-gaming',
      industry: 'Gaming, Streaming & Interactive Entertainment',
      tagline: 'Game Studios, Esports Orgs, Streaming Platforms, Creator Networks',
      hiringVolume: 'High',
      whatTheyObsessOver: [
        'Impactful frame-accurate timing: hit-stop, anticipation, smear frames, and energetic typography synced to BPM.',
        'HUD / UI motion prototypes (health bars, loot reveals, menu transitions) built in Rive or After Effects.',
        'Seamless 3D/2D compositing with Blender or Cinema 4D passes and punchy sound design.',
      ],
      jargonDecoded: [
        { term: 'HUD Motion', plainEnglish: 'Heads-Up Display animations like health bars, ammo counters, notifications, and inventory popups.' },
        { term: 'Hit-Stop', plainEnglish: 'Holding a frame for 2-4 frames on impact to make a hit or transition feel heavy and powerful.' },
        { term: 'Stinger Transition', plainEnglish: 'A fast 1-second full-screen animated graphic with an alpha channel that covers a scene cut.' },
      ],
      portfolioAdapter:
        'Showcase one 15-second game/esports stinger + HUD notification system (Bonus: build an interactive Rive menu button or health bar with state transitions).',
      dayOneExercise:
        'Build a 3-state Rive game notification banner (Idle -> Alert Pop -> Dismiss) plus a 1-second ProRes 4444 alpha stinger transition synced to a percussive hit.',
    },
    {
      id: 'ind-m-fintech',
      industry: 'Fintech, Banking & Financial Products',
      tagline: 'Neobanks, Payments, Investing Apps, Crypto/Web3, Insurance Tech',
      hiringVolume: 'High',
      whatTheyObsessOver: [
        'Trust-first restraint: calm, weighted, predictable motion that signals security and precision (zero chaotic gimmicks).',
        'Crystal-clear data visualization motion (animated charts, number counters, card flips, fee comparisons).',
        'Strict brand compliance and legal disclaimer safe zones.',
      ],
      jargonDecoded: [
        { term: 'Tabular Numerals', plainEnglish: 'Font numbers where every digit has the exact same width so animated counters do not jitter sideways.' },
        { term: 'Compliance Safe Zone', plainEnglish: 'Reserved bottom screen space for mandatory legal/APR disclosures so motion never overlaps fine print.' },
      ],
      portfolioAdapter:
        'Add a 15-second sleek fintech card/chart explainer using tabular numbers, subtle depth, and calm Swiss-style easing to prove you can dial back energy for high-trust brands.',
      dayOneExercise:
        'Animate a 10-second mobile banking balance + spending chart reveal with tabular numerals, clean masked graph lines, and a reserved legal footer zone.',
    },
    {
      id: 'ind-m-health',
      industry: 'HealthTech, Wellness & MedTech',
      tagline: 'Telehealth, Fitness Apps, Biotech, Mental Health & Nutrition Brands',
      hiringVolume: 'Steady',
      whatTheyObsessOver: [
        'Warm, human, accessible pacing (WCAG contrast, clear captions, calm breathing rhythms, zero flashing triggers).',
        'Explaining complex health or science concepts simply in 15 to 30 seconds without making illegal medical claims.',
        'High-empathy paid social ads combining clean motion graphics with real human testimonials.',
      ],
      jargonDecoded: [
        { term: 'Claim-Safe Copy', plainEnglish: 'Phrasing ad text around habits and support rather than unapproved medical cure promises that get ads rejected.' },
        { term: 'WCAG Contrast (4.5:1)', plainEnglish: 'Minimum brightness difference between text and background so people with low vision can read every word easily.' },
      ],
      portfolioAdapter:
        'Highlight readable 4.5:1+ typography, burnt-in accessible captions, and calm organic easing in at least one wellness or explainer piece.',
      dayOneExercise:
        'Turn a 3-step wellness habit checklist into a 15-second calm, high-contrast 9:16 explainer with smooth organic curves and clear readable captions.',
    },
    {
      id: 'ind-m-agency',
      industry: 'Creative Agencies, Brand Studios & Media',
      tagline: 'Boutique Motion Studios, Brand Identity Agencies, Broadcast & Streaming',
      hiringVolume: 'High',
      whatTheyObsessOver: [
        'Taste, art direction, typography mastery, and clean project files any teammate can open and edit.',
        'Speed under real agency deadlines + taking Creative Director feedback without ego.',
        'Versatility across 2D brand systems, pitch deck motion prototypes, and 3D product/type shots.',
      ],
      jargonDecoded: [
        { term: 'Styleframe', plainEnglish: 'A single finished still image showing the exact colors, fonts, lighting, and look before animating a single frame.' },
        { term: 'Motion Toolkit / MOGRT', plainEnglish: 'A reusable template rig where editors can change text or colors in 1 click without touching keyframes.' },
      ],
      portfolioAdapter:
        'Include 1 cohesive Brand Motion System case study (3 styleframes -> animated logo reveal -> reusable lower-third/social toolkit) with clean folder/layer screenshots.',
      dayOneExercise:
        'Create 3 cohesive styleframes in Figma for a fictional studio brand, then animate a 10-second logo lockup + kinetic poster loop with a clean reusable text rig.',
    },
  ],
  creative_dev: [
    {
      id: 'ind-cd-saas',
      industry: 'SaaS, B2B Tech & AI Products',
      tagline: 'AI Startups, Design-Led Software (Linear/Vercel/Stripe Style), DevTools',
      hiringVolume: 'Very High',
      whatTheyObsessOver: [
        'React + TypeScript + Next.js App Router mastery with clean "use client" boundaries and zero hydration warnings.',
        'Tactile micro-interactions (Motion / motion/react, spring physics, command palettes, smooth state transitions) at 60fps.',
        'Design systems, motion tokens, Tailwind CSS discipline, and Lighthouse 95+ Core Web Vitals.',
      ],
      jargonDecoded: [
        { term: 'Design Engineer', plainEnglish: 'A hybrid frontend developer who obsesses over visual craft, animation feel, spacing, and UX polish in real code.' },
        { term: 'Hydration Mismatch', plainEnglish: 'A Next.js error when the HTML rendered on the server looks slightly different from what React builds in the browser.' },
      ],
      portfolioAdapter:
        'Put a live interactive SaaS Product Launch Page + Micro-Interaction Component Lab in Slot #1 with clean GitHub code, TypeScript types, and a 95+ Lighthouse screenshot.',
      dayOneExercise:
        'Build an interactive AI/SaaS pricing & feature switcher in React + Tailwind + Motion (motion/react) with shared layoutId tabs, keyboard navigation, and prefers-reduced-motion support.',
    },
    {
      id: 'ind-cd-agency',
      industry: 'Creative Agencies & Brand Studios (Awwwards-Grade)',
      tagline: 'Digital Flagship Agencies, Interactive Brand Studios, Launch Campaigns',
      hiringVolume: 'Very High',
      whatTheyObsessOver: [
        'GSAP (ScrollTrigger, SplitText, useGSAP) choreography and silky scroll storytelling.',
        'Three.js / React Three Fiber 3D hero scenes, custom shaders, and sub-100 draw call optimization.',
        'Pixel-accurate Figma-to-code execution across 390px mobile and 1440px+ ultrawide screens.',
      ],
      jargonDecoded: [
        { term: 'Scrollytelling', plainEnglish: 'A webpage where scrolling down smoothly drives animations, camera moves, or pinned visual stories.' },
        { term: 'Draw Call Budget', plainEnglish: 'How many separate 3D render commands the browser sends to the GPU each frame; keeping it under 100 keeps mobile 60fps.' },
      ],
      portfolioAdapter:
        'Ship one bold editorial Scrollytelling + Lightweight WebGL/3D Hero experience with zero slow preloader, crisp mobile fallback, and a 2-minute architecture breakdown.',
      dayOneExercise:
        'Build a pinned GSAP ScrollTrigger story section using useGSAP() with SplitText headline reveals, GPU-only transforms, and instant cleanup on unmount.',
    },
    {
      id: 'ind-cd-d2c',
      industry: 'D2C E-Commerce & Interactive Retail',
      tagline: 'Modern Consumer Brands, Shopify Headless Storefronts, 3D Product Configurators',
      hiringVolume: 'High',
      whatTheyObsessOver: [
        'Blazing-fast mobile page load (LCP < 2.5s) because every 100ms delay directly hurts checkout conversion.',
        'Interactive 3D product viewers (color/material swatches, smooth camera orbit) with compressed GLB + KTX2 textures.',
        'Silky cart drawers, CSS View Transitions between product grid and product detail pages, and zero layout shift (CLS 0).',
      ],
      jargonDecoded: [
        { term: 'Headless Storefront', plainEnglish: 'A custom-coded React/Next.js website that talks to Shopify or another store backend via API for total design freedom.' },
        { term: 'CLS (Cumulative Layout Shift)', plainEnglish: 'When images or buttons jump around while a page loads, causing users to accidentally tap the wrong thing.' },
      ],
      portfolioAdapter:
        'Include an interactive 3D Product Configurator or E-Commerce Detail Page with color swatch swaps, instant slide-out cart spring motion, and verified mobile speed.',
      dayOneExercise:
        'Build a responsive product card grid that uses CSS View Transitions (or Motion layoutId) to morph smoothly into a product detail drawer with zero layout shift.',
    },
    {
      id: 'ind-cd-fintech',
      industry: 'Fintech, Finance & Data-Heavy Platforms',
      tagline: 'Payments, Investing Apps, Analytics Platforms, Crypto/Web3 Dashboards',
      hiringVolume: 'High',
      whatTheyObsessOver: [
        'Bulletproof TypeScript, predictable state management, and zero jank during live data updates.',
        'Accessible, keyboard-navigable interactive charts, calculators, and onboarding flows.',
        'Documented Design System components in Storybook with clear variant APIs and motion tokens.',
      ],
      jargonDecoded: [
        { term: 'Storybook', plainEnglish: 'An isolated catalog where teams test and document every reusable UI button, modal, and chart before using it in production.' },
        { term: 'Motion Tokens', plainEnglish: 'Named CSS variables (like --dur-fast: 150ms) so every animation across a huge product feels consistent.' },
      ],
      portfolioAdapter:
        'Showcase a clean interactive financial/data widget (e.g., interactive slider calculator + animated SVG chart) backed by reusable token-driven components and strict TypeScript.',
      dayOneExercise:
        'Build a real-time interactive savings/ROI calculator with animated tabular numbers, smooth SVG bar transitions, full keyboard support, and CSS motion tokens.',
    },
    {
      id: 'ind-cd-gaming',
      industry: 'Gaming, Interactive Media & Entertainment',
      tagline: 'Game Launch Microsites, Streaming Hubs, Web Games, Interactive Storytelling',
      hiringVolume: 'Steady',
      whatTheyObsessOver: [
        'Real-time WebGL / WebGPU (TSL), custom GLSL shaders, particle systems, and Canvas 2D/3D performance.',
        'Rive web runtime integration for interactive HUDs, characters, and responsive vector controls.',
        'Audio-reactive visuals, game-feel input responsiveness (<16ms frame time), and graceful fallback on weak GPUs.',
      ],
      jargonDecoded: [
        { term: 'Shader (GLSL / TSL)', plainEnglish: 'Tiny math code that runs directly on the graphics card to color every pixel simultaneously at 60fps.' },
        { term: 'Frame Budget (16.6ms)', plainEnglish: 'To hit smooth 60 frames per second, all JavaScript and rendering for one frame must finish in under 16.6 milliseconds.' },
      ],
      portfolioAdapter:
        'Include one interactive WebGL/Canvas or Rive-powered micro-experience showing smooth 60fps interaction, custom shader polish, and an FPS/performance note.',
      dayOneExercise:
        'Build a lightweight interactive cursor-reactive shader or InstancedMesh particle canvas capped at dpr={[1, 2]} with a clean toggle for prefers-reduced-motion.',
    },
    {
      id: 'ind-cd-health',
      industry: 'HealthTech, EdTech & Consumer Apps',
      tagline: 'Digital Health, Learning Platforms, Productivity & Accessibility-First Products',
      hiringVolume: 'Steady',
      whatTheyObsessOver: [
        'Strict WCAG 2.1 AA/AAA accessibility: screen-reader ARIA labels, zero focus traps, and full prefers-reduced-motion support.',
        'Clear, calming guided onboarding flows and progress visualizations that reduce user anxiety.',
        'Clean, maintainable PRs, semantic HTML, and zero bloated third-party animation dependencies.',
      ],
      jargonDecoded: [
        { term: 'Focus Trap', plainEnglish: 'A bug where keyboard-only users get stuck inside a popup (or tab behind an open modal) and cannot escape with Esc.' },
        { term: 'Semantic HTML', plainEnglish: 'Using real <button>, <nav>, and <main> tags instead of generic <div> tags so screen readers and keyboards work automatically.' },
      ],
      portfolioAdapter:
        'Document your accessibility audit (keyboard-only walkthrough, ARIA attributes, reduced-motion mode) inside your flagship case study so regulated teams trust your code immediately.',
      dayOneExercise:
        'Build an accessible multi-step onboarding modal in React with focus management, Esc-to-close, ARIA live announcements, and instant crossfade when prefers-reduced-motion is enabled.',
    },
  ],
};
