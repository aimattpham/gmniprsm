import { CareerModule } from '../types/studio';

export interface JobTitleGroup {
  lane: string;
  workPriority: '1. Remote-First' | '2. Hybrid-Second' | '3. In-Person-Last';
  remoteDemand: 'Very High' | 'High' | 'Growing';
  titles: string[];
  searchTip: string;
}

export interface DemoPrompt {
  id: string;
  week: number;
  title: string;
  hookFormula: string;
  whatToRecord: string;
  platformCaptionStarter: string;
}

export interface OutreachTemplate {
  id: string;
  targetType: string;
  workPriority: 'Remote-First' | 'Hybrid-Second' | 'In-Person-Last';
  subject: string;
  body: string;
}

export interface HiringTestBrief {
  id: string;
  title: string;
  companyType: string;
  durationHours: number;
  scenario: string;
  requirements: string[];
  bonusDifferentiator: string;
}

export const JOB_TITLE_MATRIX: Record<CareerModule, JobTitleGroup[]> = {
  motion: [
    {
      lane: 'Performance Paid-Ad & DTC Growth (Fastest Junior Remote W-2)',
      workPriority: '1. Remote-First',
      remoteDemand: 'Very High',
      titles: [
        'Junior Performance Motion Designer',
        'Paid Social Motion Designer',
        'DTC Video & Motion Designer',
        'Growth Motion Designer',
        'Associate Motion Graphics Designer',
      ],
      searchTip:
        'Filter LinkedIn, Wellfound, and Otta by "Remote" + ("Paid Social" OR "Performance Creative") + "Motion". Omit old graduation years on your resume and lead with your 50s reel + Meta Ad Library Before/After.',
    },
    {
      lane: 'SaaS UI Motion, Brand & Rive (High-Pay Remote W-2)',
      workPriority: '1. Remote-First',
      remoteDemand: 'High',
      titles: [
        'Junior Brand & Motion Designer',
        'Product Motion Designer',
        'UI Motion Designer',
        'Marketing Motion Designer',
        'Interactive Motion Designer (Rive / Lottie)',
      ],
      searchTip:
        'Search Series A-C AI and SaaS startups hiring "Brand Designer" or "Marketing Designer" who mention launch videos, Figma, or Rive. Your animation degree is a huge differentiator here.',
    },
    {
      lane: 'Regional Creative Agencies & In-House E-Commerce',
      workPriority: '2. Hybrid-Second',
      remoteDemand: 'High',
      titles: [
        'Junior 2D Motion Designer',
        'Digital Motion Designer',
        'Social Media Motion Designer',
        'Content & Motion Designer',
      ],
      searchTip:
        'Great second-tier target if remote pipelines are noisy: hybrid agencies have far fewer applicants per role (often 15-30 vs 300+ on remote boards) and ramp juniors fast.',
    },
    {
      lane: 'Local Studios, Post Houses & Broadcast/Brand Teams',
      workPriority: '3. In-Person-Last',
      remoteDemand: 'Growing',
      titles: [
        'Junior Motion Graphics Artist',
        'Production Motion Designer',
        'Studio Motion Designer',
      ],
      searchTip:
        'Use only as a strategic stepping stone if you want a fast first W-2 title on your resume, then transition to Remote-First after 6-12 months of shipped client work.',
    },
  ],
  creative_dev: [
    {
      lane: 'Tech & AI Startups (Highest Junior Remote W-2 Volume)',
      workPriority: '1. Remote-First',
      remoteDemand: 'Very High',
      titles: [
        'Junior Design Engineer',
        'Brand & Marketing Frontend Engineer',
        'Web Experience Engineer',
        'Frontend Design Engineer',
        'Growth Frontend Engineer',
      ],
      searchTip:
        '75% of Creative Dev roles at remote startups are titled "Design Engineer" or "Brand Frontend Engineer". Highlight your animation degree as an unfair visual/motion advantage backed by 5 live TypeScript apps.',
    },
    {
      lane: 'Boutique Digital & Awwwards Creative Agencies',
      workPriority: '1. Remote-First',
      remoteDemand: 'High',
      titles: [
        'Junior Creative Developer',
        'Creative Technologist',
        'Interactive Frontend Developer',
        'WebGL / Three.js Frontend Developer',
      ],
      searchTip:
        'Follow Awwwards / FWA / Godly studios and email their Technical Director directly with your live Portfolio #0 URL and a 10-second 60fps interaction clip.',
    },
    {
      lane: 'Regional Product Teams & Hybrid Digital Agencies',
      workPriority: '2. Hybrid-Second',
      remoteDemand: 'High',
      titles: [
        'Junior UI/UX Engineer',
        'Frontend Engineer (Design Systems & Motion)',
        'Prototyping Engineer',
        'Junior Frontend Developer (React / TypeScript)',
      ],
      searchTip:
        'Hybrid product teams value your Deliverable 5 (Production API App) + Deliverable 4 (UI Lab) together, with far less competition than fully remote mega-boards.',
    },
    {
      lane: 'Local Agencies & In-House Marketing Web Teams',
      workPriority: '3. In-Person-Last',
      remoteDemand: 'Growing',
      titles: [
        'Junior Web Developer (Creative / Interactive)',
        'Interactive Media Developer',
      ],
      searchTip:
        'Backup stepping stone only: target remote-first and hybrid-second first so you maximize salary and flexibility.',
    },
  ],
};

export const PUBLIC_DEMO_PROMPTS: Record<CareerModule, DemoPrompt[]> = {
  motion: [
    {
      id: 'm-demo-1',
      week: 1,
      title: 'Before vs. After Speed Graph Clip',
      hookFormula: '"Why 90% of junior motion graphics feel floaty (and the 10-second fix)"',
      whatToRecord: '8-second split screen: Default F9 Easy Ease on left vs. your 85% Speed Graph curve on right.',
      platformCaptionStarter:
        'Same 2 keyframes. Completely different agency feel. Left: default F9. Right: custom Speed Graph + 2-frame settle from classical animation spacing.',
    },
    {
      id: 'm-demo-2',
      week: 2,
      title: '3-Second Paid-Ad Hook Breakdown',
      hookFormula: '"Re-engineered this product hook for instant thumb-stop retention"',
      whatToRecord: '10-second muted autoplay loop showing your 9:16 hook with safe-zone overlay toggling off at 0:02.',
      platformCaptionStarter:
        'Designed a 3-second thumb-stop hook for [Brand] that reads clearly with sound off inside Reels/TikTok safe zones.',
    },
    {
      id: 'm-demo-3',
      week: 3,
      title: 'Interactive Rive / Lottie Micro-Interaction',
      hookFormula: '"Built a 24KB reactive UI state machine in Rive"',
      whatToRecord: '10-second screen recording hovering and clicking your live embedded icon/toggle.',
      platformCaptionStarter:
        'Zero video bloat. Built this interactive state machine in Rive so hover/click interrupts stay silky smooth.',
    },
    {
      id: 'm-demo-4',
      week: 4,
      title: 'SaaS Launch UI Camera Drift',
      hookFormula: '"Figma frame -> 60fps 2.5D product launch shot"',
      whatToRecord: '10-second clip showing the static Figma frame snapping into your animated 60fps cursor + camera push.',
      platformCaptionStarter:
        'Took a flat dashboard concept from Figma and brought it to life with a 2-Null camera rig, cursor choreography, and micro-SFX.',
    },
  ],
  creative_dev: [
    {
      id: 'cd-demo-1',
      week: 1,
      title: 'Spring-Physics UI Micro-Interaction',
      hookFormula: '"Built a 60fps tactile [component] in React + TypeScript"',
      whatToRecord: '10-second 60fps screen recording interacting rapidly with 1 component from your UI Lab.',
      platformCaptionStarter:
        'Brought my animation timing background into React + TypeScript. Obsessed over spring damping and keyboard focus on this interactive [component]. Zero layout thrashing, 100% GPU transforms.',
    },
    {
      id: 'cd-demo-2',
      week: 2,
      title: 'Scroll-Choreographed Editorial Hero',
      hookFormula: '"Fluid clamp() typography + GSAP ScrollTrigger with clean React revert"',
      whatToRecord: '10-second smooth scroll through your brand launch site showing crisp mask reveals and hover states.',
      platformCaptionStarter:
        'Exploring editorial scroll pacing for [Concept Brand]. Built with React, GSAP ScrollTrigger (properly scoped with gsap.context), and fluid clamp() type.',
    },
    {
      id: 'cd-demo-3',
      week: 3,
      title: 'Optimized 3D / Shader Hero (<1MB)',
      hookFormula: '"Interactive Three.js hero that still hits Lighthouse 95+ on mobile"',
      whatToRecord: '10-second clip orbiting/interacting with your R3F scene + flashing the compressed GLB file size.',
      platformCaptionStarter:
        'Built an interactive React Three Fiber hero with Draco compression, clamped DPR, and instant reduced-motion fallback.',
    },
    {
      id: 'cd-demo-4',
      week: 4,
      title: 'Full Production App Polish',
      hookFormula: '"Real API data + instant search + spring transitions"',
      whatToRecord: '10-second clip typing a live search filter and switching views smoothly with zero layout shift.',
      platformCaptionStarter:
        'Shipping real frontend state does not have to feel boring. Paired real API filtering with spring view transitions, error recovery, and full keyboard nav.',
    },
  ],
};

export const OUTREACH_TEMPLATES: Record<CareerModule, OutreachTemplate[]> = {
  motion: [
    {
      id: 'm-out-1',
      targetType: 'Remote DTC Performance / Growth Agency Creative Director (Zero-Experience Spec Hook)',
      workPriority: 'Remote-First',
      subject: '6-second alternate hook for [Client] (+ 50s motion reel)',
      body: `Hey [Name],\n\nSaw [Agency]'s recent paid creative for [Client] - super sharp pacing.\n\nI am a Motion & Paid-Ad Designer with a formal animation foundation, focused on 3-second thumb-stop hooks, multi-format 9:16/4:5 systems, and Figma-to-motion UI ads. I actually built a quick 6-second alternate hook concept for [Client] to show how I think about safe zones and curves: [Link]\n\nHere is my 50-second reel as well: [Reel Link]\n\nIf you are hiring remote junior/mid motion talent (or want to test me on a quick 48-hour brief), I would love to connect.\n\nBest,\nAlex`,
    },
    {
      id: 'm-out-2',
      targetType: 'Remote AI / SaaS Startup Head of Brand or Founder',
      workPriority: 'Remote-First',
      subject: '60fps launch motion + interactive Rive assets for [Company]',
      body: `Hey [Name],\n\nBig fan of what you are shipping at [Company]. Your product UI is super clean and ready for crisp 60fps launch motion and lightweight Rive interactions on the marketing site.\n\nI pair classical animation timing with modern Figma-to-motion SaaS launch films and interactive Rive/Lottie state machines. Here is my 45-second reel + live Rive demo: [Portfolio Link]\n\nAre you looking to add a full-time remote Brand/Motion Designer to the team? Happy to send a quick custom 5-second concept for your homepage anytime.\n\nBest,\nAlex`,
    },
    {
      id: 'm-out-3',
      targetType: 'Hybrid Regional Creative Agency / In-House E-Commerce Brand',
      workPriority: 'Hybrid-Second',
      subject: 'Motion & Paid-Ad Designer (Animation-trained) - 50s reel',
      body: `Hey [Name],\n\nLoved [Company]'s recent campaign for [Product]. I am a Motion & Paid-Ad Designer with an animation degree background who builds conversion-focused 9:16/4:5 social ads, UI launch clips, and clean sound-designed motion systems.\n\nHere is my 50-second reel and Before & After ad breakdown: [Portfolio Link]\n\nI am open to remote or hybrid roles and would love to jump on a quick 10-minute intro or run a sample brief if your team is growing.\n\nBest,\nAlex`,
    },
  ],
  creative_dev: [
    {
      id: 'cd-out-1',
      targetType: 'Remote AI / Tech Startup Head of Design or Engineering (Animation-Trained Design Engineer)',
      workPriority: 'Remote-First',
      subject: 'Animation-trained Design Engineer (React/TS/GSAP) for [Company]',
      body: `Hey [Name],\n\nBeen following [Company] closely - love the visual craft on your product.\n\nI am a Design Engineer / Creative Developer with a formal animation degree background, bridging Figma-level motion feel with production React, TypeScript, GSAP, and Tailwind. Unlike typical junior devs, I already have an animator's eye for timing and hierarchy, and I back it with Lighthouse 90+ keyboard-accessible code.\n\nLive portfolio & 8-component UI Lab: [Portfolio URL]\n10-second interaction clip: [Clip URL]\n\nIf you are hiring a remote Junior Design Engineer or Brand Frontend Engineer, I would love to connect or tackle a quick UI challenge.\n\nBest,\nAlex`,
    },
    {
      id: 'cd-out-2',
      targetType: 'Remote Boutique Digital / Awwwards Agency Technical Director',
      workPriority: 'Remote-First',
      subject: 'Creative Dev (React / GSAP / R3F) - loved [Recent Site]',
      body: `Hey [Name],\n\nJust scrolled through [Agency]'s launch for [Client] - the scroll choreography and typography polish are unreal.\n\nI am a Creative Developer (animation degree + React/Next.js, TypeScript, GSAP ScrollTrigger, React Three Fiber) obsessed with 60fps GPU motion, clean gsap.context() cleanup, and mobile/a11y parity.\n\nLive portfolio & repos: [Portfolio URL]\nRecent 10-second build clip: [Clip URL]\n\nIf you are hiring remote Creative Devs or Design Engineers, I would love to chat.\n\nBest,\nAlex`,
    },
    {
      id: 'cd-out-3',
      targetType: 'Hybrid Product Team or Digital Studio Engineering Manager',
      workPriority: 'Hybrid-Second',
      subject: 'Junior Frontend / Design Engineer (Live React + TS Portfolio)',
      body: `Hey [Name],\n\nSaw [Company] is building out its web experience team. I am a Creative Developer / Frontend Engineer pairing an animation background with clean React, TypeScript, Tailwind, and live API apps.\n\nYou can test my live portfolio, interactive UI Lab, and full API app here (all Lighthouse 90+ and mobile-tested): [Portfolio URL]\n\nI am targeting remote-first and hybrid roles and would love to connect if you are hiring.\n\nBest,\nAlex`,
    },
  ],
};

export const HIRING_TEST_BRIEFS: Record<CareerModule, HiringTestBrief[]> = {
  motion: [
    {
      id: 'm-test-1',
      title: '48-Hour Paid-Ad Sprint: Functional Beverage Launch',
      companyType: 'Remote DTC Growth Agency',
      durationHours: 48,
      scenario:
        'A clean sparkling nootropic drink ("Solis") is launching on Meta & TikTok. Media buyers need a 20-second master ad + 1 alternate 3-second hook that stops cold traffic with sound off or on.',
      requirements: [
        'Deliver 1x 9:16 (1080x1920) 20-second ad + 1x alternate 3-second hook',
        'Deliver 1x 4:5 (1080x1350) adapted feed cut',
        'Respect TikTok/Reels UI safe zones with legible mobile typography',
        'Include sound design (whooshes, fizz/tactile hits, music ducking)',
        'Submit a 60-second Loom or written note explaining your hook and easing choices',
      ],
      bonusDifferentiator:
        'Include an Essential Graphics / template screenshot showing how media buyers can swap headlines in 30 seconds.',
    },
    {
      id: 'm-test-2',
      title: '48-Hour SaaS Launch Cut: AI Audio Workspace',
      companyType: 'Series A AI Startup (Remote)',
      durationHours: 48,
      scenario:
        'An AI audio mastering startup needs a 25-second hero launch clip for X and their landing page hero showing a waveform transform from muddy to studio-clean.',
      requirements: [
        '16:9 60fps crisp vector UI animation (Figma -> Resolve/Cavalry/AE)',
        'Simulated cursor click triggering a smooth visual transformation',
        'Subtle 2-Null 2.5D camera push with restrained glow/depth',
        'Tactile UI click SFX + clean audio contrast beat',
      ],
      bonusDifferentiator:
        'Export the animated play/master button as a sub-40KB Lottie or interactive Rive file.',
    },
  ],
  creative_dev: [
    {
      id: 'cd-test-1',
      title: '48-Hour Agency Take-Home: Editorial Product Hero + Interactive Drawer',
      companyType: 'Boutique Creative Agency (Remote)',
      durationHours: 48,
      scenario:
        'Build a responsive, scroll-choreographed product launch section for a luxury minimalist camera ("Kino One") with an interactive spec drawer and fluid typography.',
      requirements: [
        'React + TypeScript + Tailwind CSS deployed live (Vercel/Netlify)',
        'Fluid clamp() headline reveal + GSAP ScrollTrigger (with ctx.revert() cleanup)',
        'Interactive spec switcher with smooth spring/GPU-composited transitions',
        'Flawless 390px mobile layout + full keyboard navigation + prefers-reduced-motion',
        'Clean GitHub README with 10s demo GIF and performance notes',
      ],
      bonusDifferentiator:
        'Add a subtle pointer-reactive specular highlight or lightweight R3F/shader accent that pauses off-screen.',
    },
    {
      id: 'cd-test-2',
      title: '48-Hour Startup Design Engineer Challenge: Interactive Command & Filter Bar',
      companyType: 'AI Startup (Remote W-2)',
      durationHours: 48,
      scenario:
        'Build a tactile, keyboard-first asset explorer with a Cmd+K command palette, instant multi-tag filtering, and optimistic bookmarking backed by real JSON/API data.',
      requirements: [
        'TypeScript-strict React app with zero console errors or layout shift',
        'Working Cmd+K palette with arrow-key selection and Escape dismiss',
        'Smooth 60fps card transitions and skeleton loading state',
        'Lighthouse Performance & Accessibility >= 90',
      ],
      bonusDifferentiator:
        'Include a live FPS/Reduced-Motion toggle inside the demo header to show engineering maturity.',
    },
  ],
};
