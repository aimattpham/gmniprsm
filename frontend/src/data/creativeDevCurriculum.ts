import { CurriculumPhase, PortfolioDeliverableBrief } from '../types/studio';

export const CREATIVE_DEV_PHASES: CurriculumPhase[] = [
  {
    id: 'cd-phase-1',
    number: 1,
    title: 'Pixel-Perfect Web & CSS Architecture',
    subtitle: 'Semantic HTML5, fluid clamp() typography, Grid/Subgrid, custom properties, and exact Figma-to-Code craft.',
    badge: 'Visual Precision',
    lessons: [
      {
        id: 'cd-1-1',
        phaseId: 'cd-phase-1',
        title: 'Modern CSS Mastery: Grid, Subgrid, clamp() & Container Queries',
        durationMinutes: 20,
        summary: 'Think of CSS layout like an editorial stage: fluid typography scales like vector keyframing across every viewport with zero awkward breakpoints.',
        coreConcepts: [
          'Use clamp(min, preferred, max) so display typography scales smoothly from 390px mobile to 1920px ultrawide.',
          'CSS Grid + Subgrid keeps card headlines, metrics, and CTAs razor-aligned across dynamic content.',
          'Design tokens in :root CSS custom properties let you orchestrate global surface, ink, and specular borders.',
        ],
        specsOrPatterns: [
          { label: 'Fluid Display', value: 'clamp(2.25rem, 4.8vw, 4.75rem)' },
          { label: 'Editorial Grid', value: 'grid-template-columns: repeat(12, minmax(0, 1fr))' },
          { label: 'Viewport Height', value: 'min-h-[100dvh] (fixes iOS address bar)' },
          { label: 'Hover Guard', value: '@media (hover: hover) { ... }' },
        ],
        codeSnippet: `:root {
  --ease-editorial: cubic-bezier(0.22, 1, 0.36, 1);
  --surface-glass: rgba(255, 255, 255, 0.84);
}

.hero-title {
  font-size: clamp(2.4rem, 5.2vw, 4.8rem);
  line-height: 1.02;
  letter-spacing: -0.035em;
  text-wrap: balance;
}`,
        microDrill: {
          title: 'Code a Fluid 12-Column Editorial Hero with Zero Media Queries',
          steps: [
            'Build a responsive hero with a clamp() display headline, 2-column subgrid metadata strip, and floating glass card.',
            'Resize smoothly from 375px to 1600px and confirm zero horizontal overflow.',
            'Verify crisp subpixel typography and balanced line breaks.',
          ],
          proofCheck: 'Does the layout look intentionally designed at 390px, 768px, 1280px, and 1600px?',
        },
        pitfalls: [
          'Using hardcoded 100vh instead of 100dvh, causing clipped mobile hero buttons on iOS Safari.',
          'Ignoring optical letter-spacing on large headlines (leaving default 0 tracking looks amateur).',
        ],
        tutorSeedPrompt: 'How do I calculate clean clamp() fluid typography values for an agency hero section?',
      },
      {
        id: 'cd-1-2',
        phaseId: 'cd-phase-1',
        title: 'Translating Figma Designs to Exact Production Code',
        durationMinutes: 18,
        summary: 'Match designer intent down to the last pixel: optical spacing, hairline borders, and multi-layered shadows.',
        coreConcepts: [
          'Replace heavy muddy drop shadows with 3-layer ambient shadows + 1px inner top specular highlight.',
          'Use consistent 4px/8px spacing rhythm and align baselines across mixed font sizes.',
          'Audit computed styles in DevTools against Figma inspect values before calling a component done.',
        ],
        specsOrPatterns: [
          { label: 'Hairline Border', value: '1px solid rgba(15, 17, 21, 0.08)' },
          { label: 'Inner Specular', value: 'inset 0 1px 0 rgba(255, 255, 255, 0.9)' },
          { label: 'Optical Radius', value: 'Outer Radius = Inner Radius + Padding' },
        ],
        microDrill: {
          title: 'Replicate a Luxury Glass Pricing or Feature Card 1:1',
          steps: [
            'Calculate nested border radii (e.g. 22px card with 10px padding -> 12px inner button).',
            'Layer inner specular highlight + soft ambient shadow.',
            'Add a subtle hover border tint and 2px spring lift.',
          ],
          proofCheck: 'Put your coded card next to a Figma screenshot: can you spot any spacing drift?',
        },
        pitfalls: [
          'Mismatched concentric border-radii (e.g., 24px card with 24px inner button looks pinched).',
        ],
        tutorSeedPrompt: 'What makes a coded UI look agency-grade instead of generic Tailwind boilerplate?',
      },
    ],
  },
  {
    id: 'cd-phase-2',
    number: 2,
    title: 'Production JavaScript, TypeScript & React',
    subtitle: 'DOM observers, strict TypeScript interfaces, clean React architecture, and Git/Vercel shipping discipline.',
    badge: 'Engineering Core',
    lessons: [
      {
        id: 'cd-2-1',
        phaseId: 'cd-phase-2',
        title: 'Observers, TypeScript Hygiene & Modular React Architecture',
        durationMinutes: 22,
        summary: 'Write clean, strongly typed React components with IntersectionObserver, ResizeObserver, and zero memory leaks.',
        coreConcepts: [
          'Use IntersectionObserver for viewport triggers instead of expensive scroll-event polling.',
          'Type every prop, state object, and API payload cleanly in TypeScript with zero `any` leaks.',
          'Always return cleanup functions in useEffect for event listeners, observers, timers, and RAF loops.',
        ],
        specsOrPatterns: [
          { label: 'Viewport Reveal', value: 'IntersectionObserver ({ threshold: 0.2 })' },
          { label: 'Layout Measure', value: 'ResizeObserver for fluid canvas/SVG' },
          { label: 'Pointer Loop', value: 'Throttle pointermove via requestAnimationFrame' },
        ],
        codeSnippet: `useEffect(() => {
  let rafId = 0;
  const onMove = (e: PointerEvent) => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      el.style.setProperty('--mx', \`\${e.clientX}px\`);
    });
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  return () => {
    window.removeEventListener('pointermove', onMove);
    cancelAnimationFrame(rafId);
  };
}, []);`,
        microDrill: {
          title: 'Build a Type-Safe Magnetic Button Component',
          steps: [
            'Create `MagneticButton.tsx` with strict TypeScript props extending `ButtonHTMLAttributes`.',
            'Track pointer offset inside `requestAnimationFrame` and apply GPU `translate3d`.',
            'Disable magnetic pull automatically on coarse touch pointers (`pointer: coarse`).',
          ],
          proofCheck: 'Run `tsc --noEmit`: zero TypeScript errors and zero listener leaks on unmount.',
        },
        pitfalls: [
          'Calling `setState` on every `mousemove` event (kills frame rate; update CSS variables or refs instead).',
        ],
        tutorSeedPrompt: 'How do I build a 60fps magnetic hover effect in React without triggering re-renders?',
      },
      {
        id: 'cd-2-2',
        phaseId: 'cd-phase-2',
        title: 'Zero-to-Live Setup: VS Code, Node.js, GitHub & Vercel Deploy',
        durationMinutes: 18,
        summary: 'Complete beginner roadmap to install your free coding tools, fetch real live API data cleanly, push to GitHub, and publish a real live website link on Vercel in 5 minutes.',
        coreConcepts: [
          'Your 4 free essentials: VS Code (where you type code), Node.js LTS (runs React/npm on your computer), GitHub (stores your code), and Vercel (gives you a live shareable URL).',
          'Always handle 3 states when fetching real API data: Loading skeleton, Error fallback with Retry, and Empty state.',
          'Every time you push a commit to GitHub, Vercel automatically rebuilds and updates your live portfolio URL.',
        ],
        specsOrPatterns: [
          { label: 'Code Editor', value: 'VS Code (code.visualstudio.com · Free)' },
          { label: 'Runtime', value: 'Node.js LTS (nodejs.org · Free)' },
          { label: 'Live Hosting', value: 'Vercel (vercel.com · Free Hobby Tier)' },
          { label: 'Create App', value: 'npm create vite@latest or npx create-next-app@latest' },
        ],
        microDrill: {
          title: 'Ship Your First Live Hello-Studio URL on Vercel',
          steps: [
            'Install VS Code and Node.js LTS, then open a terminal inside VS Code.',
            'Create a React + TypeScript project and push it to a free GitHub repository.',
            'Connect that repo on vercel.com and open your live .vercel.app link on your phone.',
          ],
          proofCheck: 'Can you text your live .vercel.app link to a friend and see it load cleanly on their phone?',
        },
        pitfalls: [
          'Sending hiring managers a ZIP folder of code instead of a clickable live Vercel URL.',
          'Leaving API fetch calls with no loading state or error handling.',
        ],
        tutorSeedPrompt: 'Walk me step by step through putting a React project from my computer onto a live Vercel link.',
      },
    ],
  },
  {
    id: 'cd-phase-3',
    number: 3,
    title: 'High-Performance Web Motion & Choreography',
    subtitle: 'Browser rendering pipeline, GSAP ScrollTrigger, Framer Motion springs, and Lenis smooth scrolling.',
    badge: '60fps Motion',
    lessons: [
      {
        id: 'cd-3-1',
        phaseId: 'cd-phase-3',
        title: 'GPU Compositing Pipeline + GSAP ScrollTrigger in React',
        durationMinutes: 25,
        summary: 'Think like an animator working inside a browser: transform and opacity run on the GPU thread at 60-120fps; layout properties cause stutter.',
        coreConcepts: [
          'Animate ONLY `transform` and `opacity` (and `clip-path` sparingly); never animate `top`, `left`, `width`, or `height`.',
          'Always scope GSAP + ScrollTrigger inside `gsap.context(() => {}, containerRef)` and call `ctx.revert()` on cleanup.',
          'Use scrubbed pinned sections sparingly and keep scroll travel natural so users never feel trapped.',
        ],
        specsOrPatterns: [
          { label: 'GPU Safe', value: 'transform (translate3d, scale, rotate), opacity' },
          { label: 'React Cleanup', value: 'gsap.context() + return () => ctx.revert()' },
          { label: 'Signature Ease', value: 'power3.out · expo.out · cubic-bezier(0.22,1,0.36,1)' },
        ],
        codeSnippet: `useLayoutEffect(() => {
  const ctx = gsap.context(() => {
    gsap.from('.reveal-line', {
      yPercent: 110,
      opacity: 0,
      duration: 0.85,
      stagger: 0.08,
      ease: 'power3.out',
      scrollTrigger: { trigger: sectionRef.current, start: 'top 80%' },
    });
  }, sectionRef);
  return () => ctx.revert();
}, []);`,
        microDrill: {
          title: 'Choreograph a Split-Line Hero Reveal + Scrubbed Feature Pin',
          steps: [
            'Wrap headline lines in `overflow-hidden` masks and animate `yPercent: 110 -> 0`.',
            'Add a clean ScrollTrigger section with `gsap.context()` cleanup.',
            'Verify zero paint flashing in Chrome DevTools Rendering panel.',
          ],
          proofCheck: 'Navigate away and back twice: does ScrollTrigger reset cleanly with zero duplicate markers?',
        },
        pitfalls: [
          'Forgetting `ctx.revert()`, causing broken scroll positions under React StrictMode.',
          'Over-scrubbing long pages so users have to scroll 8 times just to read 1 paragraph.',
        ],
        tutorSeedPrompt: 'Why does my GSAP ScrollTrigger break in React StrictMode and how do I fix it?',
      },
      {
        id: 'cd-3-2',
        phaseId: 'cd-phase-3',
        title: 'Spring Physics, Shared Element Transitions & Lenis Smooth Scroll',
        durationMinutes: 20,
        summary: 'Pair tactile spring UI transitions (layoutId tabs, gesture cards) with accessible Lenis smooth scrolling.',
        coreConcepts: [
          'Springs preserve velocity when interrupted mid-animation, making UI feel physically alive.',
          'Shared-element transitions (`layoutId`) guide user attention across tabs and modals without harsh cuts.',
          'Sync Lenis RAF with ScrollTrigger and disable smooth scroll when `prefers-reduced-motion: reduce` is active.',
        ],
        specsOrPatterns: [
          { label: 'Snappy UI Spring', value: 'stiffness: 380, damping: 32, mass: 0.8' },
          { label: 'Modal Spring', value: 'stiffness: 280, damping: 28' },
          { label: 'A11y Rule', value: 'Disable Lenis when reduced-motion is true' },
        ],
        microDrill: {
          title: 'Build a Spring-Gliding Pill Navigation & Expandable Card',
          steps: [
            'Create a 4-tab switcher with a smoothly gliding active indicator pill.',
            'Rapidly click between tabs 1 -> 4 -> 2 to test mid-flight velocity continuity.',
            'Ensure keyboard arrow/Tab navigation triggers the exact same transition.',
          ],
          proofCheck: 'Does rapid clicking feel snappy and uninterrupted with zero visual jitter?',
        },
        pitfalls: [
          'Bouncy cartoon springs (low damping) on serious luxury or SaaS interfaces.',
        ],
        tutorSeedPrompt: 'What spring stiffness and damping values feel like Apple/Linear UI instead of cartoonish bounce?',
      },
    ],
  },
  {
    id: 'cd-phase-4',
    number: 4,
    title: 'Interactive 3D, WebGL & Rive on the Web',
    subtitle: 'Three.js / React Three Fiber scenes, Draco-compressed GLB pipelines, creative GLSL shaders, and Rive integration.',
    badge: '3D & Shaders',
    lessons: [
      {
        id: 'cd-4-1',
        phaseId: 'cd-phase-4',
        title: 'React Three Fiber, GLB Optimization & Mobile Fallbacks',
        durationMinutes: 24,
        summary: 'Ship jaw-dropping 3D web experiences that still load fast and never melt mobile GPUs.',
        coreConcepts: [
          'Compress Blender GLB exports with Draco/Meshopt and cap textures at 1024px WebP/KTX2.',
          'Clamp `dpr={[1, 2]}` on `<Canvas>` so 3x mobile displays do not render 9x unnecessary pixels.',
          'Lazy-load the 3D bundle with `React.lazy` and render an instant static poster fallback on low-power devices.',
        ],
        specsOrPatterns: [
          { label: 'GLB Budget', value: '< 1.5 MB compressed (Draco/Meshopt)' },
          { label: 'Canvas DPR', value: 'dpr={[1, 2]} · frameloop="demand" when idle' },
          { label: 'Texture Cap', value: '1024x1024 max for mobile smoothness' },
        ],
        codeSnippet: `const Scene3D = React.lazy(() => import('./HeroScene3D'));

// Inside Canvas:
<Canvas dpr={[1, 2]} gl={{ antialias: true, powerPreference: 'high-performance' }}>
  <ambientLight intensity={0.6} />
  <Environment preset="studio" />
</Canvas>`,
        microDrill: {
          title: 'Optimize a 3D Product Hero + Reduced-Motion Fallback',
          steps: [
            'Wrap your R3F Canvas inside `Suspense` with a crisp alabaster skeleton/poster fallback.',
            'Add smooth pointer-lerped camera parallax (`THREE.MathUtils.lerp`).',
            'Swap to a crisp static hero render when `prefers-reduced-motion` is enabled.',
          ],
          proofCheck: 'First Contentful Paint renders immediately without blocking on 3D asset download.',
        },
        pitfalls: [
          'Shipping a 28MB uncompressed GLB with 4K PNG textures that stalls on mobile cellular.',
        ],
        tutorSeedPrompt: 'How do I optimize a Blender GLB model for React Three Fiber so it loads in under 1 second?',
      },
      {
        id: 'cd-4-2',
        phaseId: 'cd-phase-4',
        title: 'Creative GLSL Fragment Shaders & Rive React Integration',
        durationMinutes: 20,
        summary: 'Use lightweight fragment shaders for fluid hero surfaces and hover image distortions, plus interactive Rive widgets.',
        coreConcepts: [
          'A 25-line fragment shader driven by `uTime` and `uMouse` creates bespoke luxury backgrounds at tiny KB cost.',
          'Use smoothstep and simplex noise with restrained color palettes so shaders elevate copy rather than fight it.',
          'Pair `@rive-app/react-canvas` with `useStateMachineInput` to bind React state directly to Rive animations.',
        ],
        specsOrPatterns: [
          { label: 'Uniforms', value: 'uTime, uResolution, uMouse (lerped)' },
          { label: 'Rive Hook', value: 'useRive + useStateMachineInput' },
        ],
        microDrill: {
          title: 'Wire a Pointer-Reactive Shader or Rive Widget in React',
          steps: [
            'Pass normalized pointer coordinates (0..1) into a lerped uniform or Rive number input.',
            'Ensure the canvas resizes cleanly via ResizeObserver.',
            'Pause animation loop when the element scrolls off-screen via IntersectionObserver.',
          ],
          proofCheck: 'CPU/GPU drops to near 0% as soon as the section scrolls out of view.',
        },
        pitfalls: [
          'Leaving WebGL RAF loops running at 60fps even when the canvas is scrolled off-screen.',
        ],
        tutorSeedPrompt: 'How do I pause a Three.js or WebGL shader loop when it is off-screen?',
      },
    ],
  },
  {
    id: 'cd-phase-5',
    number: 5,
    title: 'Accessibility, Performance & Agency-Grade Polish',
    subtitle: 'Core Web Vitals 90+, mobile touch craft, prefers-reduced-motion, and keyboard focus discipline.',
    badge: 'Production Bar',
    lessons: [
      {
        id: 'cd-5-1',
        phaseId: 'cd-phase-5',
        title: 'Lighthouse 90+, Touch Craft & Motion Accessibility',
        durationMinutes: 18,
        summary: 'What separates a hired Staff-trajectory Creative Dev from a hobbyist: flawless mobile touch, keyboard access, and 90+ Core Web Vitals.',
        coreConcepts: [
          'Reserve explicit aspect-ratio boxes on all images/videos so Cumulative Layout Shift (CLS) stays at 0.00.',
          'Every custom interactive widget (tabs, sliders, drawers, command palettes) must work cleanly via Tab, Enter, and Escape.',
          'Respect `prefers-reduced-motion` globally in CSS and JS so motion-sensitive users still get a gorgeous experience.',
        ],
        specsOrPatterns: [
          { label: 'Lighthouse Bar', value: 'Perf 90+ · A11y 95+ · Best Practices 95+' },
          { label: 'CLS Target', value: '< 0.05 (ideally 0.00)' },
          { label: 'Focus Ring', value: ':focus-visible outline with 2px offset' },
        ],
        microDrill: {
          title: 'Run a 10-Minute Agency Pre-Launch QA Audit',
          steps: [
            'Unplug your mouse and navigate your entire portfolio using only Tab, Shift+Tab, Enter, and Escape.',
            'Toggle Emulate CSS prefers-reduced-motion in DevTools and verify clean static states.',
            'Test at 390x844 mobile viewport and verify zero horizontal scrollbar.',
          ],
          proofCheck: 'Every button, modal, and interactive lab widget works flawlessly with keyboard and touch.',
        },
        pitfalls: [
          'Using `<div onClick={...}>` instead of semantic `<button>` elements, breaking keyboard focus.',
          'Hiding vital content behind hover-only cards that mobile users can never reveal.',
        ],
        tutorSeedPrompt: 'What is the fastest checklist to get a motion-heavy React site to Lighthouse 90+?',
      },
      {
        id: 'cd-5-2',
        phaseId: 'cd-phase-5',
        title: 'Interactive UI & Micro-Interaction Lab Craft (8-10 Components)',
        durationMinutes: 22,
        summary: 'Design and engineer tactile, original UI micro-components (magnetic buttons, spring tabs, morphing cards, custom sliders, and Rive widgets) to nail Deliverable 4.',
        coreConcepts: [
          'A great Creative Dev UI Lab proves you can invent original, tactile interactions rather than copying default component libraries.',
          'Every lab component should expose live tweakable controls (speed, damping, toggle state) and respond to both mouse and keyboard.',
          'Keep each component cleanly isolated in its own typed `.tsx` file so engineering managers can read your code in 20 seconds.',
        ],
        specsOrPatterns: [
          { label: 'Lab Target', value: '8-10 original interactive components' },
          { label: 'A11y Check', value: 'Full Tab / Enter / Escape + focus-visible' },
          { label: 'Motion Rule', value: 'GPU transform/opacity + spring physics' },
        ],
        microDrill: {
          title: 'Build 2 Tactile Micro-Interaction Components in Your Lab',
          steps: [
            'Build 1 interactive spring-animated tab bar or expandable card with live speed/damping controls.',
            'Build 1 pointer-reactive magnetic button or custom slider with keyboard arrow support.',
            'Capture a 10-second screen recording clicking and tabbing through both components.',
          ],
          proofCheck: 'Can you operate both components smoothly with mouse AND keyboard with zero layout jitter?',
        },
        pitfalls: [
          'Building pretty hover effects that break completely on mobile touch screens or keyboard navigation.',
        ],
        tutorSeedPrompt: 'Give me 8 original micro-interaction ideas for my Creative Developer UI Lab.',
      },
      {
        id: 'cd-5-3',
        phaseId: 'cd-phase-5',
        title: 'Production API State, Search/Filter & Error Recovery',
        durationMinutes: 22,
        summary: 'Master real-world frontend engineering (live API fetching, instant search, multi-filter state, loading skeletons, and error retry) so Deliverable 5 proves you ship production apps.',
        coreConcepts: [
          'Hiring managers test whether you can build real software, not just marketing pages: handle Loading, Empty, Error, and Populated states cleanly.',
          'Use debounced search + clean TypeScript filter state so filtering 100+ items stays instantaneous at 60fps.',
          'Pair optimistic UI updates with crisp transitions so data-heavy apps still feel luxurious and responsive.',
        ],
        specsOrPatterns: [
          { label: '4 UI States', value: 'Loading Skeleton · Data · Empty · Error + Retry' },
          { label: 'Type Safety', value: 'Strict TS interfaces for API responses' },
          { label: 'Free APIs', value: 'iTunes, PokéAPI, Open-Meteo, TMDB, GitHub API' },
        ],
        microDrill: {
          title: 'Ship a Live API Explorer with Instant Search, Filters & Error State',
          steps: [
            'Fetch live JSON data from any free public API into a typed React + TypeScript view.',
            'Add instant search + 2 category filter pills + a clean loading skeleton.',
            'Simulate an offline/error state to verify your Retry button recovers cleanly.',
          ],
          proofCheck: 'Capture a snapshot or clip showing live search filtering and clean responsive cards.',
        },
        pitfalls: [
          'Showing a blank white screen while data loads or crashing silently when an API request fails.',
        ],
        tutorSeedPrompt: 'How do I structure clean React TypeScript state for instant search, filtering, and loading skeletons?',
      },
    ],
  },
  {
    id: 'cd-phase-6',
    number: 6,
    title: 'Remote & In-Person Hiring Readiness',
    subtitle: 'Turn your portfolio into the technical interview, write crisp engineering READMEs, and ace take-home UI tests.',
    badge: 'Hiring Bar',
    lessons: [
      {
        id: 'cd-6-1',
        phaseId: 'cd-phase-6',
        title: 'Portfolio as Technical Interview, READMEs & Take-Home UI Tests',
        durationMinutes: 20,
        summary: 'Give engineering managers and Creative Directors zero friction to verify both your visual taste and your clean code.',
        coreConcepts: [
          'Every project card links to BOTH the Live Deployed URL and the clean GitHub repo with a 10-second GIF preview.',
          'Write 3-bullet technical notes: Architecture choice, Motion/GPU decision, and Performance/A11y trade-off.',
          'On take-home UI challenges: ship a deployed Vercel link, clean TypeScript, keyboard support, and a 90s Loom walkthrough.',
        ],
        specsOrPatterns: [
          { label: 'Top Fold Rule', value: 'Live craft visible in < 1.2s load' },
          { label: 'README Must-Have', value: 'Live URL + 10s GIF + Stack + Perf Notes' },
          { label: 'Take-Home Edge', value: 'Live deploy + Loom + edge-case polish' },
        ],
        microDrill: {
          title: 'Audit & Upgrade 1 Project README to Staff-Level Clarity',
          steps: [
            'Record a crisp 10-second 60fps interaction clip and embed it at the top of README.md.',
            'Add a live demo badge and a concise Architecture & Performance section.',
            'Remove unused boilerplate files and verify `npm run build` succeeds cleanly.',
          ],
          proofCheck: 'Can an Engineering Manager understand your craft and code quality in 30 seconds?',
        },
        pitfalls: [
          'Linking to a GitHub repo full of default Create-React-App README text and broken live links.',
        ],
        tutorSeedPrompt: 'What do agencies and tech startups look for first when inspecting a Creative Developer GitHub repo?',
      },
      {
        id: 'cd-6-2',
        phaseId: 'cd-phase-6',
        title: 'Program Requirement: Shipping All 5 High-End Flagship Projects',
        durationMinutes: 20,
        summary: 'To graduate at the higher end of hiring standards, your portfolio requires all 5 flagship projects live on Vercel/Netlify with clean GitHub repos and 100/100 grader certification.',
        coreConcepts: [
          'All 5 required flagship builds: Project #0 Signature Interactive Portfolio Site + Award-Style Scroll Launch Site + Interactive 3D/WebGL Experience + Interactive UI & Micro-Interaction Lab (8-10 components) + Production Full-Frontend App with real API data.',
          'Together, these 5 builds prove every angle hiring managers test: visual taste, 60fps GSAP/spring motion, 3D/shader fluency, component design engineering, and real production software engineering.',
          'Every single deliverable must hit 100/100 in the AI Portfolio Grader before you unlock the Job & Outreach Command Center in Sequential Mode.',
        ],
        specsOrPatterns: [
          { label: 'Required Count', value: '5 High-End Deliverables (Portfolio #0 + 4 Live Apps)' },
          { label: 'Pass Standard', value: '100/100 on all 5 in AI Portfolio Grader' },
          { label: 'Live Requirement', value: 'Every project has Live Vercel URL + Public GitHub Repo' },
          { label: 'Quality Floor', value: '60fps GPU motion · 390px mobile · Lighthouse 90+' },
        ],
        microDrill: {
          title: 'Plan & Scope All 5 Flagship Builds in Portfolio Blueprint',
          steps: [
            'Open Portfolio Blueprint and lock in your original concept for each of the 5 required builds.',
            'Create clean GitHub repositories connected to Vercel so every project deploys live on every commit.',
            'Verify your Portfolio Site #0 links directly to all 4 live apps with 10-second preview clips.',
          ],
          proofCheck: 'Can an Engineering Manager click all 5 live URLs and inspect clean TypeScript repos within 60 seconds?',
        },
        pitfalls: [
          'Shipping only flashy landing pages without Deliverable 5 (a real API-driven Production Frontend App).',
          'Leaving broken live links or unstyled mobile layouts on any of the 5 required projects.',
        ],
        tutorSeedPrompt: 'How do my 5 required Creative Developer projects work together to win remote W-2 offers?',
      },
      {
        id: 'cd-6-3',
        phaseId: 'cd-phase-6',
        title: 'Zero-Experience Junior Hiring Strategy: Remote-First, Hybrid-Second, In-Person-Last',
        durationMinutes: 22,
        summary: 'Turn an older animation degree and zero prior dev job titles into a standout Design Engineer / Creative Developer candidacy across Remote-First, Hybrid-Second, and In-Person-Last lanes.',
        coreConcepts: [
          'Why your animation degree is a rare weapon in frontend hiring: 95% of bootcamp junior devs build identical CRUD apps with stiff CSS. You bring trained timing, visual hierarchy, and spatial choreography on top of clean React + TypeScript.',
          'Resume structure with zero prior dev jobs: put "Shipped Production Projects" (with live Vercel links, GitHub repos, and 1-line tech/perf bullets) at the top, Skills next, and "B.F.A. / B.A. in Animation" cleanly at the bottom with NO graduation year.',
          'Run a disciplined 3-tier pipeline: 70% Remote-First (early-stage AI/SaaS startups, Webflow/Framer/React agencies, 10s X/LinkedIn demo clips), 20% Hybrid-Second (regional digital studios), and 10% In-Person-Last (local creative agencies) so you always maximize remote W-2 offers first.',
        ],
        specsOrPatterns: [
          { label: 'Tier 1 (70%)', value: '1. Remote-First: AI/SaaS Startups & Digital Agencies' },
          { label: 'Tier 2 (20%)', value: '2. Hybrid-Second: Regional Creative Tech Studios' },
          { label: 'Tier 3 (10%)', value: '3. In-Person-Last: Local Agency Junior Dev Seats' },
          { label: 'Hiring Edge', value: 'Live Vercel URL + Clean GitHub + 60s Loom Spec Prototype' },
        ],
        microDrill: {
          title: 'Assemble Your Zero-Experience Design Engineer Pitch Kit',
          steps: [
            'Audit your resume: verify zero graduation year, clickable Portfolio + GitHub URLs in the header, and all 5 live builds described with concrete technical specs (60fps, Lighthouse 90+, TypeScript).',
            'Pick 2 Remote-First startups whose hero section feels static and build a 30-minute interactive micro-prototype on a live Vercel preview link.',
            'DM or email the Founder or Head of Design with your 10-second screen recording + live link (zero apology for being junior).',
          ],
          proofCheck: 'Does your pitch kit prove you can ship production React + motion code asynchronously from Day 1?',
        },
        pitfalls: [
          'Mass-applying to 300 generic "Junior Software Engineer" LinkedIn Easy Apply listings where ATS filters out non-CS degrees.',
          'Hiding behind tutorial clones instead of original deployed URLs and weekly 10-second public build clips.',
        ],
        tutorSeedPrompt: 'How do I pitch my older animation degree and 5 live projects to a remote startup hiring manager when I have no prior dev job title?',
      },
    ],
  },
];

export const CREATIVE_DEV_DELIVERABLES: PortfolioDeliverableBrief[] = [
  {
    id: 'dev-d1',
    number: 1,
    title: 'The Signature Interactive Portfolio Site (Project #0)',
    archetype: 'Living Technical Interview',
    summary: 'Built in React/Next.js + TypeScript + Tailwind + GSAP/Motion with buttery transitions, crisp editorial typography, tactile micro-interactions, instant load, and flawless mobile parity. Eliminates the "no prior dev title" doubt in 5 seconds.',
    creativeFreedomHint: 'Own your visual identity: minimalist alabaster, Swiss editorial, dark hardware, or kinetic studio. Zero-Experience Edge: When the site itself feels like a $150k product, recruiters stop asking where you worked before.',
    technicalRequirements: [
      'Built in React/Next.js + TypeScript + Tailwind CSS with zero layout shift',
      'Buttery page/section transitions using GPU-composited transform & opacity',
      'Tactile micro-interactions (spring hover states, keyboard shortcuts, clean focus rings)',
      'Flawless 390px mobile responsiveness with touch-safe fallbacks',
      'Lighthouse 90+ performance & prefers-reduced-motion accessibility support',
    ],
    deliverableFormats: ['Live Deployed URL (Vercel/Netlify)', 'Public GitHub Repo + README'],
    targetScore: 100,
  },
  {
    id: 'dev-d2',
    number: 2,
    title: 'The Award-Style Brand / Product Launch Site',
    archetype: 'Scroll-Choreographed Storytelling',
    summary: 'Build an editorial scroll-choreographed storytelling site using GSAP ScrollTrigger + Lenis + fluid clamp() typography + bespoke hover states. Proves you can deliver agency-grade marketing launches.',
    creativeFreedomHint: 'Pick ANY real or fictional brand, musician, architecture studio, luxury object, or AI product you love. Zero-Experience Edge: Your animation degree staging and pacing make this scroll site look leagues ahead of CS-only juniors.',
    technicalRequirements: [
      'GSAP ScrollTrigger choreography with proper gsap.context() React cleanup',
      'Fluid clamp() typography and intentional 12-column editorial grid',
      'Smooth scroll (Lenis) properly disabled under prefers-reduced-motion',
      'Bespoke interactive hover states and image/text mask reveals',
      'Maintains 60fps on desktop and graceful mobile touch layout',
    ],
    deliverableFormats: ['Live Deployed URL', 'GitHub Repo', '10s Scroll Clip'],
    targetScore: 100,
  },
  {
    id: 'dev-d3',
    number: 3,
    title: 'The Interactive 3D / WebGL Experience',
    archetype: 'Spatial 3D & Shader Craft',
    summary: 'Build a Three.js / React Three Fiber interactive hero, 3D product configurator, or spatial gallery with smooth camera transitions, optimized GLB assets, and a 60fps mobile fallback. Puts you in the top 5% of junior applicants.',
    creativeFreedomHint: 'Build a 3D synth/hardware viewer, sneaker/watch configurator, interactive spatial gallery, or shader playground. Zero-Experience Edge: 3D/WebGL + animation camera craft is a rare niche where portfolios beat resumes every time.',
    technicalRequirements: [
      'Three.js / React Three Fiber scene with studio lighting and smooth camera transitions',
      'Optimized Draco-compressed GLB (<1.5MB) or lightweight custom GLSL shader',
      'Lazy-loaded Canvas with clamped dpr={[1, 2]} and off-screen pause',
      'Interactive controls (material/color swap, camera presets, or scroll-linked orbit)',
      'Instant poster fallback on mobile/reduced-motion with zero crash or jank',
    ],
    deliverableFormats: ['Live Deployed URL', 'GitHub Repo', '10s Interaction Recording'],
    targetScore: 100,
  },
  {
    id: 'dev-d4',
    number: 4,
    title: 'The Interactive UI & Micro-Interaction Lab',
    archetype: 'Design Engineering Playground',
    summary: 'A dedicated live playground page containing 8-10 original, tactile UI components (magnetic buttons, physics cards, morphing command palette, custom slider, Rive widget) — each keyboard-accessible. Pure gold for X/LinkedIn inbound DMs.',
    creativeFreedomHint: 'Design components you genuinely wish existed in modern creative tools, audio apps, or AI interfaces. Zero-Experience Edge: Posting 10-second clips of these lab widgets pulls remote founders and Design Engineering leads straight to your DMs.',
    technicalRequirements: [
      '8-10 original, interactive UI components with live tweakable controls',
      'Zero generic copy-paste UI kit clones; distinct visual & tactile polish',
      'Every component supports keyboard navigation and visible focus rings',
      'Clean reusable TypeScript component APIs with zero console warnings',
      'Includes at least 1 spring-physics interaction and 1 Rive/canvas micro-widget',
    ],
    deliverableFormats: ['Live Lab URL', 'Clean Component Repo', '10s Demo Clips'],
    targetScore: 100,
  },
  {
    id: 'dev-d5',
    number: 5,
    title: 'The Production Full-Frontend App',
    archetype: 'Real Software Engineering Proof',
    summary: 'A multi-page responsive web app with real API data, filtering/search, clean TypeScript state, and polished transitions — proving you ship real production software, not just flashy landing pages.',
    creativeFreedomHint: 'Build a music/sample browser, AI prompt studio, finance visualizer, travel explorer, or movie/design archive. Zero-Experience Edge: Removes the #1 objection engineering managers have about creative-background juniors ("can they handle real app state and edge cases?").',
    technicalRequirements: [
      'Real API data fetching with loading skeletons, empty states, and error recovery',
      'Instant search, multi-facet filtering, and clean TypeScript state management',
      'Polished view transitions, optimistic UI feedback, and responsive layout',
      'Clean folder architecture, modular hooks, and readable Git commit history',
      'Deployed live with comprehensive README covering technical trade-offs',
    ],
    deliverableFormats: ['Live Deployed App URL', 'GitHub Repo + Technical Case Study'],
    targetScore: 100,
  },
];
