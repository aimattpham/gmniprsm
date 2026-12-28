import { DeepLessonTextbook } from './deepLessonsMotion';

export const DEEP_LESSONS_CREATIVE_DEV: Record<string, DeepLessonTextbook> = {
  'cd-1-1': {
    estimatedReadMinutes: 13,
    whyThisGetsYouHired:
      'Every Creative Developer role begins with responsive visual precision. If your page looks like a bespoke editorial magazine on both a 390px iPhone and a 2560px ultrawide monitor with zero sideways scrolling, hiring managers trust your fundamentals immediately.',
    chapters: [
      {
        heading: '1. HTML & CSS From Literally Zero',
        body: 'Every website on earth is just nested rectangular boxes. HTML writes the boxes and meaning (`<header>`, `<h1>`, `<section>`, `<button>`). CSS controls how those boxes look and sit next to each other (size, font, color, spacing, grid columns). You never need to memorize 500 CSS properties; mastering Flexbox, CSS Grid, `clamp()`, and clean spacing handles 95% of modern agency sites.',
        keyTakeaway: 'Think of every webpage as nested boxes: HTML defines the structure, CSS controls the layout and visual polish.',
      },
      {
        heading: '2. Fluid Typography with `clamp(min, ideal, max)`',
        body: 'Instead of writing 5 separate font-size rules for phone, tablet, and desktop, modern Creative Developers use `font-size: clamp(2.25rem, 5vw, 4.75rem);`. On a tiny phone it never shrinks below `2.25rem` (36px). As the window widens, `5vw` (5% of viewport width) scales the headline smoothly like liquid. On huge monitors it caps cleanly at `4.75rem` (76px). Pair big display headlines with tight `letter-spacing: -0.03em` and `line-height: 1.02` for instant editorial craft.',
        keyTakeaway: 'One `clamp()` line replaces 4 media queries and makes typography scale seamlessly across every screen size.',
      },
      {
        heading: '3. CSS Grid Auto-Fit & `100dvh` Mobile Hero Safety',
        body: 'For responsive card grids, write `display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px;`. Cards automatically flow from 3 columns -> 2 columns -> 1 column on phones with zero media queries. For full-screen heroes, ALWAYS use `min-height: 100dvh` instead of `100vh` so mobile Safari bottom toolbars never cut off your primary button.',
        keyTakeaway: 'Use `repeat(auto-fit, minmax(280px, 1fr))` for effortless responsive grids and `100dvh` for phone-safe heroes.',
      },
    ],
    softwareClickMap: [
      { tool: 'Chrome DevTools', action: 'Test 390px iPhone Layout', shortcut: 'Right-click page -> Inspect -> Click Phone/Tablet icon (Ctrl+Shift+M)' },
      { tool: 'GMNI PRSM Lab', action: 'Test fluid clamp() live in-app', shortcut: 'Tools & Live Apps -> Live Code Sandbox' },
      { tool: 'VS Code', action: 'Format HTML/CSS cleanly', shortcut: 'Shift+Alt+F (Win) / Shift+Option+F (Mac)' },
    ],
    jargonDecoder: [
      { term: 'Viewport (`vw` / `dvh`)', plainEnglish: 'The visible browser screen area. `5vw` means 5% of screen width; `100dvh` means 100% of dynamic visible screen height.' },
      { term: 'rem', plainEnglish: 'Root-relative font unit (1rem usually equals 16px). Using `rem` respects user accessibility font settings.' },
      { term: 'Horizontal Overflow', plainEnglish: 'A rookie bug where an oversized element sticks off the right side of a phone screen, causing awkward sideways scrolling.' },
    ],
    workedExample: {
      title: 'Agency Editorial Hero in 15 Lines of CSS',
      scenario: 'Build a full-screen hero that fits 390px iPhones and 1920px desktops flawlessly.',
      stepByStepBreakdown: [
        'Set `.hero { min-height: 100dvh; display: grid; place-items: center; padding: clamp(1.5rem, 4vw, 4rem); }`.',
        'Set `h1 { font-size: clamp(2.4rem, 5.5vw, 5.2rem); line-height: 1.02; letter-spacing: -0.03em; max-width: 16ch; }`.',
        'Test at 390px width in DevTools and verify zero horizontal scrollbar and crisp button visibility.',
      ],
    },
  },

  'cd-1-2': {
    estimatedReadMinutes: 11,
    whyThisGetsYouHired:
      'Design Engineers get hired over pure backend/CS juniors because they notice the subtle 1px borders, concentric corner radii, and spacing rhythms that make software feel expensive like Linear, Stripe, or Apple.',
    chapters: [
      {
        heading: '1. The Concentric Border Radius Rule',
        body: 'When a rounded button sits inside a rounded card, beginners give both `border-radius: 16px`, which makes the corners look pinched and uneven. The optical formula is `Inner Radius = Outer Radius - Padding`. If the outer card has `border-radius: 24px` and `padding: 8px`, the inner button gets `border-radius: 16px`. Every corner curves in parallel harmony.',
        keyTakeaway: 'Outer Radius minus Padding equals Inner Radius. This single math rule instantly elevates UI polish.',
      },
      {
        heading: '2. 8px Spacing Rhythm & Specular Hairline Borders',
        body: 'Never invent random spacing like `13px`, `27px`, or `39px`. Stick to multiples of 4px and 8px (`8, 12, 16, 24, 32, 48, 64`). On dark interfaces, heavy blurry shadows disappear; instead define depth with crisp `1px solid rgba(255,255,255,0.10)` borders and a subtle top-edge inner highlight `box-shadow: inset 0 1px 0 rgba(255,255,255,0.14)`.',
        keyTakeaway: 'Strict 4/8px spacing + 1px hairline borders + top inner light catch = luxury modern UI.',
      },
    ],
    softwareClickMap: [
      { tool: 'Chrome DevTools', action: 'Inspect exact padding & border-radius', shortcut: 'Right-click element -> Inspect -> Computed tab' },
      { tool: 'Figma', action: 'Read exact spacing between layers', shortcut: 'Select layer -> Hold Alt (Win) / Option (Mac) and hover over neighbor' },
    ],
    jargonDecoder: [
      { term: 'Concentric Radii', plainEnglish: 'Nested rounded corners that share the same optical center point (`Inner = Outer - Padding`).' },
      { term: 'Specular Rim Highlight', plainEnglish: 'A razor-thin 1px bright line along the top edge of a dark card simulating overhead light hitting glass or metal.' },
    ],
    workedExample: {
      title: 'Luxury Pricing Card Component',
      scenario: 'Turn a flat generic box into a Linear-grade UI card.',
      stepByStepBreakdown: [
        'Set outer card `border-radius: 24px`, `padding: 12px`, `border: 1px solid rgba(255,255,255,0.12)`.',
        'Set inner CTA button `border-radius: 12px` (24 - 12 = 12).',
        'Use 3 clear text tiers: bright white heading, soft muted gray description, monospace uppercase eyebrow badge.',
      ],
    },
  },

  'cd-2-1': {
    estimatedReadMinutes: 14,
    whyThisGetsYouHired:
      'Every modern Creative Developer job runs on React and TypeScript. Understanding components, props, `useEffect` cleanup, and zero-rerender 60fps pointer tracking proves you write real production engineering code, not fragile scripts.',
    chapters: [
      {
        heading: '1. React Components & TypeScript Props in Plain English',
        body: 'A React component is just a JavaScript function that returns HTML-like JSX (`function Card({ title }: CardProps) { return <div>{title}</div>; }`). TypeScript simply adds an `interface` describing what data that component expects (`title: string; onClick: () => void;`). If you misspell a prop name or pass a number where text is expected, VS Code warns you immediately before you ever open the browser.',
        keyTakeaway: 'Components are reusable UI functions; TypeScript interfaces are automatic safety guards that catch typos instantly.',
      },
      {
        heading: '2. Why `useEffect` Cleanup Matters for Performance',
        body: 'Whenever you attach a browser listener (`window.addEventListener("pointermove", ...)`, a `setInterval`, or an `IntersectionObserver`) inside `useEffect`, you MUST return a cleanup function (`return () => window.removeEventListener(...)`). Without cleanup, navigating between pages stacks duplicate listeners in memory until the browser lags.',
        keyTakeaway: 'Every `addEventListener`, `IntersectionObserver`, or animation started in `useEffect` must have a matching cleanup return.',
      },
      {
        heading: '3. 60fps Pointer Tracking Without React Re-Renders',
        body: 'If you call `setState({ x, y })` inside `pointermove`, React re-renders the entire component 120 times per second and stutters. Instead, store a DOM reference with `useRef` and update CSS custom properties (`el.style.setProperty("--mx", x + "px")`) inside `requestAnimationFrame`. Zero React re-renders, locked 60fps.',
        keyTakeaway: 'Drive high-frequency mouse/scroll effects with `useRef` + CSS variables + `requestAnimationFrame`, never `useState`.',
      },
    ],
    softwareClickMap: [
      { tool: 'VS Code', action: 'Check all TypeScript errors across project', shortcut: 'Terminal -> Run `npx tsc --noEmit`' },
      { tool: 'VS Code', action: 'Jump to type definition', shortcut: 'Ctrl+Click (Win) / Cmd+Click (Mac) on any component or prop' },
    ],
    jargonDecoder: [
      { term: 'Props', plainEnglish: 'Inputs passed into a React component (like passing `title="Hello"` into a Card).' },
      { term: 'useRef', plainEnglish: 'A React hook that grabs a direct handle to an HTML element or stores a value without triggering a re-render.' },
      { term: 'IntersectionObserver', plainEnglish: 'A fast built-in browser API that fires once when an element enters or leaves the visible screen.' },
    ],
    workedExample: {
      title: '60fps Magnetic Glow Card Hook',
      scenario: 'Track the user cursor over a card without causing a single React re-render.',
      stepByStepBreakdown: [
        'Attach `const cardRef = useRef<HTMLDivElement>(null);` to the card.',
        'On `pointermove`, compute `x = e.clientX - rect.left` and `y = e.clientY - rect.top` inside `requestAnimationFrame`.',
        'Call `cardRef.current.style.setProperty("--mx", `${x}px`)` and drive a radial gradient glow purely in CSS.',
      ],
    },
  },

  'cd-2-2': {
    estimatedReadMinutes: 11,
    whyThisGetsYouHired:
      'Shipping live URLs on Vercel backed by clean GitHub repositories is the #1 baseline expectation for remote developers. Recruiters never unzip code attachments; they click your live `.vercel.app` link.',
    chapters: [
      {
        heading: '1. The 4-Tool Free Production Pipeline',
        body: 'VS Code is where you write code. Node.js (`npm`) installs libraries and runs your local dev server (`localhost:5173`). Git & GitHub save versioned snapshots of your project in the cloud so hiring managers can inspect your code quality. Vercel connects to your GitHub repo and automatically builds and publishes a fast, HTTPS live URL every time you push an update.',
        keyTakeaway: 'VS Code -> GitHub -> Vercel gives you an industry-standard continuous deployment pipeline for $0.',
      },
      {
        heading: '2. Exact Commands to Launch Any New Project in 60 Seconds',
        body: 'Open VS Code Terminal and run: `npm create vite@latest my-project -- --template react-ts`, then `cd my-project`, then `npm install`, then `npm run dev`. Before pushing to GitHub, ALWAYS run `npm run build` locally to confirm zero TypeScript or bundling errors so your Vercel deploy succeeds on the first try.',
        keyTakeaway: 'Always verify `npm run build` passes locally before pushing to GitHub and Vercel.',
      },
    ],
    softwareClickMap: [
      { tool: 'VS Code', action: 'Open integrated terminal', shortcut: 'Ctrl+` (Backtick) or Menu -> Terminal -> New Terminal' },
      { tool: 'GitHub Desktop', action: 'Commit & push changes to cloud', shortcut: 'Type summary -> Commit to main -> Push origin' },
      { tool: 'Vercel (In-App)', action: 'Deploy GitHub repo live', shortcut: 'Tools & Live Apps -> Live Web Apps -> Vercel -> Add New Project' },
    ],
    jargonDecoder: [
      { term: 'Vite', plainEnglish: 'A super-fast modern build tool that runs your React/TypeScript app locally and bundles it for production.' },
      { term: 'Commit & Push', plainEnglish: 'Saving a labeled snapshot of your code locally (Commit) and uploading it to GitHub (Push).' },
      { term: 'Production Build', plainEnglish: 'The minified, optimized bundle (`dist/`) generated by `npm run build` that loads fast for real visitors.' },
    ],
    workedExample: {
      title: 'Zero-to-Live-URL Deployment in 5 Minutes',
      scenario: 'Publish your first interactive portfolio piece to a real public URL.',
      stepByStepBreakdown: [
        'Scaffold with `npm create vite@latest portfolio-demo -- --template react-ts && cd portfolio-demo && npm install`.',
        'Run `npm run build` to verify zero errors.',
        'Publish repository via GitHub Desktop -> Import into Vercel -> Copy your live `https://portfolio-demo.vercel.app` link.',
      ],
    },
  },

  'cd-3-1': {
    estimatedReadMinutes: 14,
    whyThisGetsYouHired:
      'GSAP + ScrollTrigger powers the majority of Awwwards-winning agency sites. Combining GPU-composited `transform`/`opacity` discipline with strict `gsap.context()` React cleanup separates hired Creative Developers from tutorial copiers.',
    chapters: [
      {
        heading: '1. The Browser Rendering Pipeline (Why `top`/`width` Causes Lag)',
        body: 'Every frame (16.6ms at 60fps), the browser runs up to 3 stages: Layout (calculating sizes/positions of boxes), Paint (drawing pixels), and Composite (sliding finished textures on the GPU). Animating `top`, `left`, `width`, `height`, or `margin` forces Layout + Paint on every frame, causing choppy jank on phones. Animating ONLY `transform` (`translate`, `scale`, `rotate`) and `opacity` skips Layout and Paint completely and glides on the GPU at locked 60-120fps.',
        keyTakeaway: 'Animate strictly `transform` and `opacity` for 60fps GPU motion; never animate `top`, `left`, `width`, or `height`.',
      },
      {
        heading: '2. GSAP Is 100% Free Now + `useGSAP()` React Cleanup',
        body: 'Major 2025/2026 win: after Webflow acquired GSAP, the entire GSAP library and ALL former paid Club plugins (SplitText, MorphSVG, DrawSVG, ScrollSmoother, Inertia) became 100% free for commercial use under Webflow\'s No-Charge license (just do not build a competing visual animation builder). In React 18+ StrictMode, never write bare `gsap.to(...)` inside `useEffect` or ScrollTriggers will duplicate. Use the official `@gsap/react` hook `useGSAP(() => { ... }, { scope: rootRef })` (or `gsap.context()` with `ctx.revert()`) for automatic unmount cleanup.',
        keyTakeaway: 'GSAP + SplitText + MorphSVG are 100% free for commercial client sites now; always scope React animations with `useGSAP()` or `gsap.context()`.',
      },
      {
        heading: '3. Native CSS View Transitions & Scroll-Driven Animations (0 KB JS)',
        body: 'Before reaching for JavaScript on every simple reveal or route change, know the modern browser-native edge: CSS Scroll-Driven Animations (`animation-timeline: view()`) and the View Transitions API run directly on the browser compositor with ZERO kilobytes of JavaScript. Use native CSS for simple scroll reveals and state transitions, and reserve GSAP for complex pinned timelines, SplitText choreography, and SVG morphing.',
        keyTakeaway: 'Knowing when to ship 0 KB native CSS View Transitions / Scroll-Driven Animations instead of heavy JS immediately signals senior engineering judgment.',
      },
    ],
    softwareClickMap: [
      { tool: 'Chrome DevTools', action: 'Verify zero green Layout repaints', shortcut: 'Inspect -> Ctrl+Shift+P -> Type "Show Rendering" -> Check "Paint Flashing"' },
      { tool: 'VS Code Terminal', action: 'Install GSAP + React Hook', shortcut: 'Run `npm install gsap @gsap/react`' },
    ],
    jargonDecoder: [
      { term: 'GPU Compositing', plainEnglish: 'Letting the graphics card slide pre-drawn layers smoothly (`transform` & `opacity`) without recalculating page layout.' },
      { term: 'ScrollTrigger & SplitText', plainEnglish: 'GSAP plugins (now 100% free!) that tie animations to scroll position and split headlines into individual lines/words for editorial reveals.' },
      { term: 'useGSAP() / ctx.revert()', plainEnglish: 'The official `@gsap/react` hook and cleanup method that safely tears down all GSAP animations and scroll triggers when a React component unmounts.' },
      { term: 'CSS View Transitions & Scroll-Driven', plainEnglish: 'Native browser APIs that animate route changes and scroll reveals on the GPU with 0 KB of JavaScript.' },
    ],
    workedExample: {
      title: '60fps Scroll-Revealed Feature Grid',
      scenario: 'Stagger 4 cards upward cleanly on scroll with zero React StrictMode bugs.',
      stepByStepBreakdown: [
        'Attach `const rootRef = useRef<HTMLDivElement>(null);` to the section wrapper.',
        'Inside `useLayoutEffect`, create `const ctx = gsap.context(() => { gsap.from(".card", { y: 36, opacity: 0, duration: 0.75, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: rootRef.current, start: "top 80%", once: true } }); }, rootRef);`.',
        'Return `() => ctx.revert();` and verify zero green paint flashing in Chrome DevTools.',
      ],
    },
  },

  'cd-3-2': {
    estimatedReadMinutes: 13,
    whyThisGetsYouHired:
      'Product design teams (Vercel, Linear, Raycast, Stripe) rely on Motion (formerly Framer Motion, now imported from `motion/react`) because interruptible spring physics stays silky even when a user clicks rapidly mid-animation.',
    chapters: [
      {
        heading: '1. Motion (`motion/react`) & Interruptible Spring Physics',
        body: 'Quick 2025/2026 update so you never sound outdated in interviews: Framer Motion was officially renamed to Motion, and the modern React import is `import { motion } from "motion/react"`. Unlike fixed durations (`0.4s`) that snap awkwardly when interrupted, springs calculate live velocity from Stiffness (snappiness) and Damping (brake control). Pro UI numbers: `stiffness: 360 to 420`, `damping: 30 to 36`, `mass: 1` for crisp, weighted, zero-jello motion.',
        keyTakeaway: 'Install `motion` (`motion/react`) instead of legacy `framer-motion`, and tune springs around `stiffness: 380, damping: 32`.',
      },
      {
        heading: '2. Shared-Element `layoutId`, `LazyMotion` Bundle Size & Next.js `"use client"`',
        body: 'Giving an active tab highlight pill `layoutId="active-pill"` glides it smoothly between tabs across the DOM. Two senior production details hiring managers check in your repos: (1) Use `<LazyMotion features={domAnimation}>` + `<m.div>` to cut initial JS weight from ~50KB gz down to a ~6KB gz shell. (2) In Next.js App Router, React Server Components cannot run browser animations, so isolate animated components in small `"use client"` files to prevent Hydration errors. Always check `prefers-reduced-motion: reduce` before enabling Lenis smooth scroll.',
        keyTakeaway: 'Use `motion/react`, `LazyMotion` for tiny bundles, clean `"use client"` boundaries in Next.js, and automatic `prefers-reduced-motion` respect.',
      },
    ],
    softwareClickMap: [
      { tool: 'VS Code Terminal', action: 'Install modern Motion package', shortcut: 'Run `npm install motion` (import from `motion/react`)' },
      { tool: 'GMNI PRSM AI Copilots', action: 'Preview live spring & bezier curves', shortcut: 'AI Copilots -> Interactive Easing & Physics Translator' },
    ],
    jargonDecoder: [
      { term: 'Motion (`motion/react`)', plainEnglish: 'The modern 2025/2026 name and package for Framer Motion: the standard React library for springs, gestures, and layout transitions.' },
      { term: 'LazyMotion & Bundle Size', plainEnglish: 'Loading only the tiny ~6KB core Motion shell up front instead of the full ~50KB package so your site hits Lighthouse 90+.' },
      { term: 'Hydration & `"use client"`', plainEnglish: 'In Next.js App Router, server HTML is static; adding `"use client"` at the top of an animated component tells React to attach live browser events cleanly without mismatch errors.' },
      { term: 'Stiffness & Damping', plainEnglish: 'Spring controls: higher stiffness = faster snap; higher damping = firmer braking with less bounce.' },
      { term: 'prefers-reduced-motion', plainEnglish: 'An OS accessibility setting for users who get motion sick; pro websites honor it automatically.' },
    ],
    workedExample: {
      title: 'Spring-Gliding Navigation Tabs',
      scenario: 'Build a tactile 4-tab bar where the glowing active pill glides between tabs.',
      stepByStepBreakdown: [
        'Render `<motion.div layoutId="navPill" transition={{ type: "spring", stiffness: 380, damping: 32 }} />` inside the active tab button.',
        'Click rapidly between Tab 1 and Tab 4: watch the pill redirect smoothly mid-flight without glitching.',
      ],
    },
  },

  'cd-4-1': {
    estimatedReadMinutes: 12,
    whyThisGetsYouHired:
      'Interactive 3D web experiences (Three.js + React Three Fiber) immediately set Creative Developers apart in agency portfolios. Shipping fast-loading (<1.5MB) Draco-compressed 3D proves you know performance, not just flashy demos.',
    chapters: [
      {
        heading: '1. The 3 Rules of Fast Production Web 3D',
        body: 'Rule 1 (Tiny Assets): Always export `.glb` models with Draco compression enabled and keep total model weight under 1.5MB (compress textures to 1024px WebP/KTX2). Rule 2 (Clamp Pixel Ratio): Set `<Canvas dpr={[1, 2]}>` so 3x Retina iPhones do not burn 9x GPU power rendering invisible extra pixels. Rule 3 (Suspense & Lazy Loading): Lazy-load the 3D scene inside `React.Suspense` so the hero headline paints in under 1 second while 3D streams in.',
        keyTakeaway: 'Draco `.glb` < 1.5MB + `dpr={[1, 2]}` + `React.Suspense` keeps 3D sites fast on both desktops and iPhones.',
      },
      {
        heading: '2. Draw Calls (<100), `InstancedMesh`, KTX2 & Studio Lighting',
        body: 'Every separate 3D object sends a Draw Call from CPU to GPU. Keep total scene draw calls under ~100: whenever you render 50+ repeated objects (particles, floating cards, tiles), use `InstancedMesh` so the GPU draws all of them in 1 single draw call, and compress textures with KTX2/Basis so they stay tiny in GPU memory. For instant photorealistic lighting in `@react-three/drei`, add `<Environment preset="studio" />` and `<ContactShadows opacity={0.4} blur={2} />`.',
        keyTakeaway: 'Keep draw calls under 100 with `InstancedMesh`, compress textures with KTX2, and light products cleanly with `<Environment preset="studio" />`.',
      },
      {
        heading: '3. WebGL vs. WebGPU & TSL (2026 Agency Literacy)',
        body: 'WebGPU is now supported across most modern browsers, and newer Three.js releases introduce `WebGPURenderer` and TSL (Three.js Shading Language, which compiles one node graph to both WebGPU WGSL and WebGL GLSL). However, real-world production adoption is still early and WebGL fallback remains mandatory. As a first-time Creative Dev, master clean WebGL/R3F performance first, and know what WebGPU and TSL mean so you sound sharp in agency technical screens.',
        keyTakeaway: 'Build production scenes with WebGL fallback first; know WebGPU and TSL as the forward direction of Three.js.',
      },
    ],
    softwareClickMap: [
      { tool: 'Blender (Free)', action: 'Export Draco-compressed .glb', shortcut: 'File -> Export -> glTF 2.0 (.glb) -> Check Compression' },
      { tool: 'VS Code Terminal', action: 'Install React Three Fiber stack', shortcut: 'Run `npm install three @react-three/fiber @react-three/drei`' },
    ],
    jargonDecoder: [
      { term: 'GLB / Draco Compression', plainEnglish: 'Compact 3D model format (`glb`) shrunk 5x to 10x smaller via Google Draco geometry compression.' },
      { term: 'Draw Calls & InstancedMesh', plainEnglish: 'A draw call is one instruction to the GPU to paint an object. `InstancedMesh` draws hundreds of repeated objects in 1 draw call so scenes stay at 60fps.' },
      { term: 'KTX2 Texture Compression', plainEnglish: 'A GPU-ready image format that stays compressed inside video memory, preventing mobile Safari crashes.' },
      { term: 'WebGPU & TSL', plainEnglish: 'WebGPU is the next-gen successor to WebGL; TSL (Three.js Shading Language) writes shaders once in JavaScript and compiles them for both WebGPU and WebGL.' },
      { term: 'DPR (Device Pixel Ratio)', plainEnglish: 'Screen pixel density multiplier. Clamping `dpr={[1, 2]}` keeps WebGL sharp without melting mobile GPUs.' },
    ],
    workedExample: {
      title: 'Interactive 3D Headphone Product Hero',
      scenario: 'Mount a rotatable 3D product hero that loads in under 1.5 seconds.',
      stepByStepBreakdown: [
        'Compress model to 900KB `.glb` in Blender and place in `public/models/headphones.glb`.',
        'Render `<Canvas dpr={[1, 2]} camera={{ position: [0, 0, 4], fov: 40 }}>` inside `Suspense` with a clean poster fallback.',
        'Add `<Environment preset="studio" />` and subtle mouse-follow tilt damped with `MathUtils.lerp`.',
      ],
    },
  },

  'cd-4-2': {
    estimatedReadMinutes: 11,
    whyThisGetsYouHired:
      'Custom GLSL fragment shaders and live Rive embeds let you create signature visual effects (liquid aurora backdrops, interactive ripples, responsive mascots) at tiny kilobyte file sizes.',
    chapters: [
      {
        heading: '1. How Fragment Shaders Work in Plain English',
        body: 'A GLSL Fragment Shader is a tiny math function that runs simultaneously on every pixel of a canvas on the GPU. You pass in live variables called Uniforms (`uTime` for animation clock, `uMouse` for cursor coordinates, `uResolution` for canvas size), and the shader returns an RGBA color for each pixel at 60-120fps.',
        keyTakeaway: 'A 30-line GLSL shader replaces a 40MB background video with a live, mouse-reactive canvas under 2KB.',
      },
      {
        heading: '2. Smooth Mouse Inertia & Off-Screen GPU Pausing',
        body: 'Always smooth `uMouse` using linear interpolation (`current += (target - current) * 0.08`) so ripples glide softly instead of jittering. Even more important: attach an `IntersectionObserver` to pause the `requestAnimationFrame` loop whenever the canvas scrolls off-screen so battery and fan noise drop to zero.',
        keyTakeaway: 'Lerp mouse uniforms for silky inertia and pause off-screen WebGL loops with `IntersectionObserver`.',
      },
    ],
    softwareClickMap: [
      { tool: 'GMNI PRSM AI Copilots', action: 'Generate custom GLSL / Three.js code', shortcut: 'AI Copilots -> GSAP / Motion / Three.js Code Generator' },
      { tool: 'Chrome DevTools', action: 'Check FPS & GPU usage', shortcut: 'Rendering panel -> Check "Frame Rendering Stats"' },
    ],
    jargonDecoder: [
      { term: 'GLSL Shader', plainEnglish: 'Graphics language code running directly on the GPU to calculate live pixel colors or 3D vertex waves.' },
      { term: 'Uniform', plainEnglish: 'A live input variable (like time or mouse X/Y) sent from JavaScript into a GPU shader every frame.' },
      { term: 'Lerp (Linear Interpolation)', plainEnglish: 'Moving a value 8% closer to its target every frame (`cur += (target - cur) * 0.08`) to create smooth weighted follow.' },
    ],
    workedExample: {
      title: 'Battery-Safe Interactive Aurora Hero Canvas',
      scenario: 'Create a subtle violet obsidian aurora background that reacts to mouse movement.',
      stepByStepBreakdown: [
        'Pass `uTime` and lerped `uMouse` uniforms into a lightweight fragment shader.',
        'Attach `IntersectionObserver` to pause `requestAnimationFrame` when the hero scrolls out of view.',
        'Disable shader motion automatically if `prefers-reduced-motion: reduce` is active.',
      ],
    },
  },

  'cd-5-1': {
    estimatedReadMinutes: 12,
    whyThisGetsYouHired:
      'Engineering managers immediately check 3 things on every candidate portfolio: Lighthouse score (90+), keyboard Tab accessibility, and 390px mobile responsiveness. Passing all 3 beats 90% of flashy-but-broken creative portfolios.',
    chapters: [
      {
        heading: '1. Semantic HTML & Keyboard Accessibility in 5 Minutes',
        body: 'Never put `onClick` on a `<div>` for interactive actions; always use `<button type="button">` (for actions) or `<a href="...">` (for navigation). Native buttons automatically work with Tab, Enter, Space, and screen readers. Add a crisp `:focus-visible { outline: 2px solid #A78BFA; outline-offset: 2px; }` ring so keyboard users always see where they are.',
        keyTakeaway: 'Use real `<button>` and `<a>` tags, visible `:focus-visible` rings, and Escape-to-close on every modal.',
      },
      {
        heading: '2. Hitting 90+ Lighthouse & 0.00 Cumulative Layout Shift (CLS)',
        body: 'Convert heavy PNGs to WebP (often 70% smaller), give every image and video an explicit `width`/`height` or `aspect-ratio` so the page never jumps while loading (0.00 CLS), lazy-load below-the-fold media (`loading="lazy"`), and wrap hover lifts in `@media (hover: hover)` so touch phones never get stuck.',
        keyTakeaway: 'Explicit aspect ratios + WebP images + `@media (hover: hover)` guarantee crisp mobile & Lighthouse 90+ scores.',
      },
    ],
    softwareClickMap: [
      { tool: 'Chrome DevTools', action: 'Run official Lighthouse Audit', shortcut: 'Inspect -> Lighthouse tab -> Analyze page load' },
      { tool: 'GMNI PRSM AI Copilots', action: 'Audit component for Perf & A11y', shortcut: 'AI Copilots -> 60fps Performance & Accessibility Auditor' },
    ],
    jargonDecoder: [
      { term: 'CLS (Cumulative Layout Shift)', plainEnglish: 'How much elements jump around while a page loads. Giving images explicit aspect ratios keeps CLS at 0.00.' },
      { term: 'A11y (Accessibility)', plainEnglish: 'Ensuring people using keyboards, screen readers, or reduced-motion settings can use your site effortlessly.' },
    ],
    workedExample: {
      title: 'Pre-Deploy 3-Minute Quality Gate',
      scenario: 'Audit any portfolio site right before sending it to a hiring manager.',
      stepByStepBreakdown: [
        'Unplug your mouse and Tab through every button, link, and modal from top to bottom.',
        'Switch DevTools to 390x844 mobile view and confirm zero horizontal scroll.',
        'Run Lighthouse in Incognito and verify Performance, Accessibility, and Best Practices are 90+.',
      ],
    },
  },

  'cd-5-2': {
    estimatedReadMinutes: 13,
    whyThisGetsYouHired:
      'An interactive 8-to-10-widget Micro-Interaction Lab backed by semantic Design/Motion Tokens and clean keyboard states lets founders and Design Engineering leads literally test your tactile craft and systems thinking in 30 seconds.',
    chapters: [
      {
        heading: '1. Designing a Playground That Proves Senior Taste',
        body: 'Put 8 to 10 original micro-components on one clean bento grid: Magnetic CTA Button, Spring Tab Switcher, Tactile Audio/Volume Slider, Morphing Status Pill, 3D Tilt Card, Interactive Command Menu, Live Easing Curve Explorer, and a Rive Toggle. Give each widget its own isolated `.tsx` file in `src/lab/` with clean TypeScript props and 1-2 live controls so visitors can tweak spring stiffness, speed, or reduced-motion state.',
        keyTakeaway: 'Clean isolated `.tsx` component files + live interactive tweak controls make your GitHub repo unforgettable.',
      },
      {
        heading: '2. Design Systems, Motion Tokens & Storybook Readiness',
        body: 'Remote Product Design Engineer teams do not hire one-off demo builders; they hire systems thinkers. Centralize your colors, radii, durations (`--motion-fast: 150ms`), and spring configs in one `tokens.ts` / CSS variable sheet, document every component state (default, hover, focus-visible, disabled, reduced-motion), and optionally expose a Storybook preview or live state switcher. Showing Figma variables mapped 1:1 to live code tokens is one of the highest-signal portfolio proofs in 2026.',
        keyTakeaway: 'Centralizing semantic Design & Motion Tokens + documenting all interactive states turns a cool playground into a hireable Design System.',
      },
    ],
    softwareClickMap: [
      { tool: 'VS Code', action: 'Organize modular Lab & Token files', shortcut: 'Create `src/tokens.ts` + `src/lab/MagneticButton.tsx`, `src/lab/SpringTabs.tsx`' },
      { tool: 'Storybook (Optional Bonus)', action: 'Launch isolated component workshop', shortcut: 'Run `npx storybook@latest init` to document component variants & a11y' },
    ],
    jargonDecoder: [
      { term: 'Micro-Interaction', plainEnglish: 'A small, focused tactile animation (button press, toggle snap, hover glint) that makes software feel alive.' },
      { term: 'Design & Motion Tokens', plainEnglish: 'Named, reusable variables (like `--ease-snap` or `--radius-card`) shared between Figma and code so every screen moves and looks consistent.' },
      { term: 'Storybook', plainEnglish: 'An industry-standard workshop tool that displays every UI component in isolation across all states (hover, error, keyboard focus, reduced motion).' },
      { term: 'Component API / Variants', plainEnglish: 'The clean TypeScript props (like `size="sm" | "lg"` or `variant="primary"`) that make a component easy for teammates to reuse.' },
    ],
    workedExample: {
      title: '8-Widget Design Engineering Playground + Token Sheet',
      scenario: 'Structure Deliverable 4 cleanly so it impresses both Agencies and SaaS Product teams.',
      stepByStepBreakdown: [
        'Define shared spacing, radius, and spring tokens in `src/tokens.ts` and `tokens.css`.',
        'Build a clean 2-column responsive bento grid where every card showcases one live playable widget + a Reduce Motion toggle.',
        'Include a small "Inspect Code" GitHub link on each card pointing directly to that clean `.tsx` file.',
      ],
    },
  },

  'cd-5-3': {
    estimatedReadMinutes: 12,
    whyThisGetsYouHired:
      'Flashy animations get you noticed; a real API-driven Production Frontend App proves to engineering managers that you can ship real software features (fetching, search, filtering, loading skeletons, error recovery) on Day 1.',
    chapters: [
      {
        heading: '1. The 4 Mandatory States of Real Frontend Software',
        body: 'Whenever your app fetches live data from an API (`fetch(url)`), you MUST handle all 4 states cleanly: (1) Loading State (animated skeleton shimmer cards, never a blank white screen), (2) Populated Data State (typed TypeScript items with instant `useMemo` search + filter pills), (3) Empty State (friendly message + "Reset Filters" button when a search matches 0 results), and (4) Error State (clear plain-English message + working "Retry" button if the network hiccups).',
        keyTakeaway: 'Handling Loading, Data, Empty, and Error states cleanly proves production engineering readiness.',
      },
    ],
    softwareClickMap: [
      { tool: 'Chrome DevTools', action: 'Test your Error & Loading states', shortcut: 'Network tab -> Switch "No throttling" to "Slow 3G" or "Offline"' },
    ],
    jargonDecoder: [
      { term: 'Skeleton Loader', plainEnglish: 'Soft pulsing placeholder boxes matching the shape of incoming cards while API data is loading.' },
      { term: 'useMemo', plainEnglish: 'A React hook that caches filtered/sorted list results so typing in a search box stays instant at 60fps.' },
    ],
    workedExample: {
      title: 'Live API Explorer App (Deliverable 5)',
      scenario: 'Build a sleek music, movie, weather, or design-resource explorer backed by a real free public API.',
      stepByStepBreakdown: [
        'Define strict TypeScript interfaces for the API JSON response.',
        'Implement `loading`, `error`, `query`, and `selectedCategory` state with `useMemo` instant filtering.',
        'Test Offline mode in DevTools to verify your Error state and Retry button work cleanly.',
      ],
    },
  },

  'cd-6-1': {
    estimatedReadMinutes: 13,
    whyThisGetsYouHired:
      'In 2026, remote Design Engineer interviews increasingly let you use Cursor, Claude Code, or v0 during live UI-rebuild tests and then grade what AI slop YOU catch and fix. Clean GitHub READMEs, PR discipline, and Loom walkthroughs close offers fast.',
    chapters: [
      {
        heading: '1. The 30-Second Agency-Grade GitHub README & PR Etiquette',
        body: 'Delete the default Vite boilerplate README immediately. Put these 5 elements at the top of every repo: (1) Bold clickable Live Demo URL, (2) A 10-second 60fps GIF/MP4 preview clip, (3) Tech Stack & Key Architecture Decisions, (4) Performance & Accessibility notes (Lighthouse score, `useGSAP` / `ctx.revert()` cleanup, `prefers-reduced-motion`), and (5) 2-line local run command. Work in clean feature branches and Pull Requests (PRs) with concise commit messages because remote teams inspect your commit history.',
        keyTakeaway: 'A live link + 10-second preview GIF at the top of your README + clean commits turn GitHub visitors into interviews.',
      },
      {
        heading: '2. Acing 2026 AI-Assisted Live UI-Rebuild Interviews & Take-Home Boundaries',
        body: 'Modern remote interviews often ask you to build an interactive component (like a searchable dropdown or animated modal) with AI tools allowed. Interviewers ignore the boilerplate AI writes and specifically grade YOUR engineering judgment: Did you catch layout thrashing (`width`/`top` animations)? Did you fix broken keyboard Tab/Escape focus traps? Did you strip unused libraries, add `"use client"` cleanly, and respect `prefers-reduced-motion`? For take-home tests, remember the boundary: 1 to 4 hours unpaid max on a generic prompt; larger full-day builds should be compensated.',
        keyTakeaway: 'AI writes the first 70%; you get hired for catching the last 30% (60fps GPU compositing, keyboard a11y, edge states, and clean TypeScript).',
      },
    ],
    softwareClickMap: [
      { tool: 'GMNI PRSM AI Copilots', action: 'Generate agency-grade README.md', shortcut: 'AI Copilots -> GitHub README & Live Demo Polish Generator' },
      { tool: 'GMNI PRSM AI Copilots', action: 'Practice timed 90-min take-home tests', shortcut: 'AI Copilots -> Timed Take-Home Test Simulator & Grader' },
    ],
    jargonDecoder: [
      { term: 'Technical Case Note', plainEnglish: 'A crisp 3-bullet summary explaining the architecture, motion/GPU choice, and measurable performance outcome of a project.' },
      { term: 'AI Slop Audit', plainEnglish: 'Reviewing AI-generated React/CSS line by line to remove bloated wrappers, layout-thrashing animations, and missing keyboard accessibility.' },
      { term: 'Pull Request (PR)', plainEnglish: 'A clean code-change proposal on GitHub where remote teammates review your code, screenshots, or Loom preview before merging.' },
      { term: 'Layout Thrashing', plainEnglish: 'A performance bug caused by animating layout properties (`width`, `height`, `top`) or reading/writing DOM sizes inside a loop, causing choppy frames.' },
    ],
    workedExample: {
      title: 'Repo & AI-Code Polish Checklist Before Sharing',
      scenario: 'Audit a finished React/TS project or live interview build in 3 minutes.',
      stepByStepBreakdown: [
        'Run `npx tsc --noEmit && npm run build` and confirm 0 errors and 0 console warnings.',
        'Audit every animation for `transform`/`opacity`-only GPU compositing, keyboard Tab/Escape support, and `prefers-reduced-motion`.',
        'Paste your generated README.md with live Vercel URL, 10-second clip, and attach a 90-second Loom on take-home submissions.',
      ],
    },
  },

  'cd-6-2': {
    estimatedReadMinutes: 12,
    whyThisGetsYouHired:
      'Hiring managers skim portfolios in 5 seconds and rarely click past project #2 or #3. A fast, decision-first Portfolio Hub showcasing 5 live Vercel builds proves both visual taste and real engineering depth immediately.',
    chapters: [
      {
        heading: '1. The 5-Second First-Fold Skim Rule (Zero Slow Intro Loaders)',
        body: 'Do NOT bury your work behind a 4-second loading spinner or cute "Hi, welcome to my portfolio!" screen. Above the fold, show: (1) Crisp role headline ("Alex Pham | Creative Developer & Design Engineer"), (2) One concrete credibility line, and (3) Your top 2 flagship projects immediately clickable. Link all 5 builds cleanly: #0 Hub Portfolio, #1 Award Scroll Launch Site, #2 3D/WebGL Experience, #3 8-10 Component UI Lab, and #4 API-Driven Full-Frontend App.',
        keyTakeaway: 'Zero slow intro loaders: put your role headline and top 2 live Vercel projects immediately visible in the first 5 seconds.',
      },
      {
        heading: '2. Decision-First Case Studies (Proof of Thinking, Not Just Pixels)',
        body: 'Under every project, skip generic fluff and write a tight 4-part Technical Case Note: (1) The Problem in one sentence, (2) Constraints & what failed initially, (3) Technical trade-offs you chose (e.g., "Used CSS Scroll-Driven + `LazyMotion` to keep JS under 40KB and hit 98 Lighthouse"), and (4) Live Vercel URL + public GitHub repo link. Honestly label self-directed builds.',
        keyTakeaway: 'Explaining one real performance or accessibility trade-off per project separates hireable Design Engineers from tutorial copiers.',
      },
    ],
    softwareClickMap: [
      { tool: 'GMNI PRSM AI Copilots', action: 'Run 0-100 Hiring-Manager Portfolio Audit', shortcut: 'AI Copilots -> Portfolio & GitHub Hiring-Manager Audit' },
    ],
    jargonDecoder: [
      { term: 'Hub Portfolio', plainEnglish: 'Your main personal website that showcases your best interactive builds with instant live previews and GitHub links.' },
      { term: 'First-Fold Skim Rule', plainEnglish: 'The reality that recruiters judge your portfolio in 5 seconds without scrolling: role headline and top 2 projects must be visible instantly.' },
      { term: 'Technical Trade-Off Note', plainEnglish: 'A 2-sentence explanation of WHY you picked a specific library, compression method, or fallback to protect 60fps and mobile speed.' },
    ],
    workedExample: {
      title: 'Final 5-Link Recruiter Smoke Test',
      scenario: 'Verify every single link on mobile and desktop before launching outreach.',
      stepByStepBreakdown: [
        'Open your Portfolio #0 on your phone over cellular data and confirm zero intro lag and zero sideways scroll.',
        'Tap all 4 project live Vercel links and GitHub links to guarantee zero 404s, zero console errors, and crisp 390px layouts.',
        'Verify every project card has a concise Decision-First Technical Trade-Off Note.',
      ],
    },
  },

  'cd-6-3': {
    estimatedReadMinutes: 13,
    whyThisGetsYouHired:
      'Your older Animation degree + modern React/TypeScript/60fps engineering makes you a rare Design Engineer hybrid. Startups actively hunt for engineers who already have an animator eye for timing and visual polish.',
    chapters: [
      {
        heading: '1. Positioning Your Animation Degree as a Design Engineering Advantage',
        body: 'Most CS juniors build stiff, ugly apps because they never studied staging, timing, or visual hierarchy. Frame your story clearly: "I trained in classical animation and visual timing, then built modern production frontend skills (React, TypeScript, GSAP, Three.js) so I can design AND ship 60fps interactive products end-to-end." List your Animation degree cleanly at the bottom of your resume with NO graduation year.',
        keyTakeaway: 'Never apologize for no CS degree or an older graduation date: own the Design Engineer hybrid advantage.',
      },
      {
        heading: '2. The 70/20/10 Remote-First Outreach & Weekly 10-Second Demo Engine',
        body: 'Focus 70% of outreach on Remote-First AI/SaaS startups and creative agencies (Design Engineer, Creative Developer, Junior Frontend UI), 20% on Hybrid-Second regional studios, and 10% on In-Person-Last roles. Post one crisp 10-second 60fps UI clip per week on X/LinkedIn, and send 2 custom 30-minute Vercel micro-prototypes directly to startup Founders or Heads of Design every week.',
        keyTakeaway: 'One live 30-minute Vercel micro-prototype sent to a startup Founder beats 200 cold job-board applications.',
      },
    ],
    softwareClickMap: [
      { tool: 'GMNI PRSM AI Copilots', action: 'Build your Animation-to-Hire Story', shortcut: 'AI Copilots -> Animation-Degree-to-Modern-Hire Story Builder' },
      { tool: 'GMNI PRSM AI Copilots', action: 'Turn weekly clips into LinkedIn/X posts', shortcut: 'AI Copilots -> Proof-of-Work LinkedIn & X Post Generator' },
    ],
    jargonDecoder: [
      { term: 'Design Engineer', plainEnglish: 'A high-demand hybrid role combining strong visual/motion taste with production React/TypeScript frontend engineering.' },
      { term: 'Micro-Prototype Outreach', plainEnglish: 'Coding a crisp 30-minute interactive upgrade of a target startup hero section and sending them the live Vercel link.' },
    ],
    workedExample: {
      title: 'Weekly Inbound + Outbound Remote Dev Playbook',
      scenario: 'Generate real interviews without prior W-2 titles.',
      stepByStepBreakdown: [
        'Monday: Post 1 crisp 10-second clip of a UI widget or scroll effect on LinkedIn & X using the Proof-of-Work Post Generator.',
        'Tuesday-Wednesday: Tailor and send 8 Remote-First / Hybrid applications using the ATS Scanner & Job-Post Tailor.',
        'Thursday: Code 2 tiny 30-minute hero prototypes on Vercel for dream startups and DM the Founder / Head of Design.',
        'Friday: Run 1 Full-Loop Live AI Voice Interview inside GMNI PRSM.',
      ],
    },
  },
};
