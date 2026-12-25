import { GroundUpLessonContent } from './groundUpMotion';

export const GROUND_UP_CREATIVE_DEV: Record<string, GroundUpLessonContent> = {
  'cd-1-1': {
    zeroKnowledgeIntro:
      'If you have never written a line of website code before, here is the simplest truth: HTML is the skeleton (headings, buttons, boxes), and CSS is the styling & layout (fonts, spacing, colors, grid). Today you learn how pros make text and layouts automatically fit EVERY screen from an iPhone to a huge monitor.',
    everydayAnalogy:
      'Think of CSS `clamp()` like elastic tailoring: instead of sewing 5 different shirts for different sizes, one smart rule stretches smoothly between a minimum and maximum size.',
    amateurVsHired: {
      amateur: 'Hardcodes giant 90px text that overflows off the right side of an iPhone screen and causes ugly sideways scrolling.',
      hired: 'Uses `clamp(2.2rem, 5vw, 4.8rem)` + CSS Grid + `100dvh` so the layout looks like a bespoke magazine on every device.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Understand What `clamp(min, ideal, max)` Actually Does',
        explanation: 'Write `font-size: clamp(2.2rem, 5vw, 4.8rem);`. The first number (2.2rem) is the smallest it ever gets on phones. The middle (5vw = 5% of screen width) scales smoothly as you resize. The last (4.8rem) stops it from getting absurdly huge on ultrawide monitors.',
        exactActionFreeStack: 'Open our built-in Live Code Sandbox (Tools & Motion Lab -> Live Code Sandbox) -> Load "Fluid clamp() Hero" and change the middle `5vw` number to see it respond live!',
      },
      {
        stepTitle: 'Step 2: Build a Clean CSS Grid Layout',
        explanation: '`display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));` automatically arranges cards into 3 columns on desktop, 2 on tablet, and 1 stacked column on phones with ZERO extra media queries.',
        exactActionFreeStack: 'Type `display: grid; gap: 16px;` on a parent container `<div>` so all child cards snap into crisp aligned rows.',
      },
      {
        stepTitle: 'Step 3: Use `100dvh` Instead of `100vh` for Full-Screen Heroes',
        explanation: 'On iPhone Safari, the bottom URL bar covers part of `100vh`, hiding your main button. `100dvh` (Dynamic Viewport Height) automatically adjusts to the exact visible screen height.',
        exactActionFreeStack: 'Always write `min-height: 100dvh;` on hero sections instead of `100vh`.',
      },
    ],
    quiz: [
      {
        question: 'What do the 3 numbers inside CSS `clamp(2rem, 5vw, 4.5rem)` stand for?',
        options: [
          'Red, Green, Blue color values',
          'Minimum size, flexible scaling size, and maximum size',
          'Top, Left, and Bottom padding',
        ],
        correctIndex: 1,
        whyItMatters: 'Fluid clamp() typography gives your sites an editorial agency feel on every viewport.',
      },
      {
        question: 'Why do modern Creative Developers use `100dvh` instead of `100vh`?',
        options: [
          'So iPhone/mobile browser address bars do not cut off the bottom of a full-screen hero',
          'Because 100vh does not work on laptops',
          'To make images load faster',
        ],
        correctIndex: 0,
        whyItMatters: 'Tiny mobile polish details like `100dvh` instantly show senior frontend care.',
      },
    ],
  },

  'cd-1-2': {
    zeroKnowledgeIntro:
      'What makes a website look like it was built by a $150k Design Engineer instead of a generic coding bootcamp student? Three visual details: hairline borders (`1px`), concentric rounded corners (outer radius = inner radius + padding), and subtle layered lighting.',
    everydayAnalogy:
      'Think of luxury hardware like a MacBook or PlayStation controller: the seams are razor-thin, every corner curves harmoniously, and shadows feel soft rather than muddy.',
    amateurVsHired: {
      amateur: 'Heavy dark blurry drop shadows, random mismatched corner rounding, and cramped text touching the edges of boxes.',
      hired: 'Consistent 4px/8px spacing rhythm, concentric radii (22px card with 10px padding -> 12px inner button), and crisp 1px specular rim borders.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Apply the Concentric Border Radius Formula',
        explanation: 'If your outer card has `border-radius: 22px` and `padding: 10px`, your inner button should have `border-radius: 12px` (22 - 10 = 12). That makes the curves run parallel instead of looking pinched.',
        exactActionFreeStack: 'Check any card in your Live Code Sandbox: Outer 22px, Padding 10px, Inner Button 12px.',
      },
      {
        stepTitle: 'Step 2: Replace Muddy Shadows with a 1px Rim + Inner Highlight',
        explanation: 'Add `border: 1px solid rgba(255,255,255,0.12)` and `box-shadow: inset 0 1px 0 rgba(255,255,255,0.15)` to catch light on the top edge of glass cards.',
        exactActionFreeStack: 'Inspect computed styles in Chrome DevTools (Right-click -> Inspect) to verify every pixel matches your Figma design.',
      },
    ],
    quiz: [
      {
        question: 'If a card has a 24px border-radius and 8px padding, what inner button border-radius looks optically balanced?',
        options: ['24px', '16px (24 - 8)', '2px'],
        correctIndex: 1,
        whyItMatters: 'Matching concentric radii (Outer - Padding = Inner) is a signature mark of top Design Engineers.',
      },
    ],
  },

  'cd-2-1': {
    zeroKnowledgeIntro:
      'Now we move from static styling to real interactive code with React and TypeScript. Think of React as building a website out of reusable Lego blocks ("Components"), and TypeScript as automatic spellcheck that catches bugs BEFORE your site crashes.',
    everydayAnalogy:
      'A `useEffect` cleanup function is like turning off the lights when you leave a room: if you forget to turn off scroll/mouse listeners, they pile up and lag the computer.',
    amateurVsHired: {
      amateur: 'Calls `setState` on every pixel of mouse movement (causing lag) and forgets to clean up event listeners.',
      hired: 'Uses `requestAnimationFrame` + CSS variables for 60fps pointer tracking, strict TypeScript props, and always cleans up listeners on unmount.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Type Every Component Prop Clearly in TypeScript',
        explanation: 'Before writing a React component, define an `interface` listing every input it accepts (e.g., `label: string; onClick: () => void;`). TypeScript underlines mistakes in red immediately.',
        exactActionFreeStack: 'In VS Code: create `MagneticButton.tsx`, declare `interface MagneticButtonProps { label: string; }`, and run `npx tsc --noEmit` to verify zero errors.',
      },
      {
        stepTitle: 'Step 2: Watch the Screen with IntersectionObserver (Not Scroll Loops)',
        explanation: 'Checking `window.scrollY` 100 times per second slows down pages. `IntersectionObserver` is built into every browser and simply pings you ONCE when a section enters the screen.',
        exactActionFreeStack: 'Create an `IntersectionObserver` inside `useEffect`, observe your `ref.current`, and return `() => observer.disconnect()` at the bottom.',
      },
      {
        stepTitle: 'Step 3: Smooth 60fps Pointer Tracking Without React Re-Renders',
        explanation: 'Never call `useState` inside `pointermove`. Instead update a CSS variable (`el.style.setProperty("--mx", x)`) inside `requestAnimationFrame` so the GPU handles movement at silky 60fps.',
        exactActionFreeStack: 'Return `() => { window.removeEventListener("pointermove", onMove); cancelAnimationFrame(rafId); }` in your `useEffect` cleanup.',
      },
    ],
    quiz: [
      {
        question: 'Why should you NOT call React `setState` on every single `mousemove` pixel?',
        options: [
          'It triggers dozens of expensive React re-renders per second and causes lag',
          'Because React does not support mouse events',
          'Because CSS cannot read mouse positions',
        ],
        correctIndex: 0,
        whyItMatters: 'Updating refs or CSS variables inside `requestAnimationFrame` keeps interactions locked at 60fps.',
      },
    ],
  },

  'cd-2-2': {
    zeroKnowledgeIntro:
      'This is the exact 5-minute pipeline every professional web developer uses to go from code on their laptop to a real live website link anyone on earth can open on their phone. Every single tool here is 100% free.',
    everydayAnalogy:
      'VS Code is your notebook, Node.js is the engine that runs your code, GitHub is your cloud backup locker, and Vercel is the magic publisher that turns your locker into a live website.',
    amateurVsHired: {
      amateur: 'Emails a recruiter a ZIP folder of code files that nobody will ever unzip or run.',
      hired: 'Sends one clickable live `.vercel.app` link paired with a clean public GitHub repository.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Install Your Free Dev Stack in 1 Click',
        explanation: 'You need VS Code, Node.js LTS, and Git/GitHub Desktop. All of these auto-install in 1 click from our Tools & Motion Lab tab!',
        exactActionFreeStack: 'Go to Tools & Motion Lab -> Click "Auto-Download All Free Apps" -> Once installed, open VS Code -> Terminal -> New Terminal.',
      },
      {
        stepTitle: 'Step 2: Create a Fresh React + TypeScript App in 10 Seconds',
        explanation: 'Inside VS Code Terminal, run `npm create vite@latest my-studio -- --template react-ts`, then `cd my-studio`, `npm install`, and `npm run dev`. Click the `localhost` link to see your live site!',
        exactActionFreeStack: 'Edit `src/App.tsx` and press Save (Cmd/Ctrl+S) — your browser updates instantaneously.',
      },
      {
        stepTitle: 'Step 3: Push to GitHub & Publish Live on Vercel (Free)',
        explanation: 'Upload your project folder to a free GitHub repo (using GitHub Desktop in 2 clicks). Then sign into vercel.com with GitHub -> Click "Add New Project" -> Select your repo -> Click "Deploy".',
        exactActionFreeStack: 'In 45 seconds Vercel gives you a permanent live URL like `my-studio.vercel.app`. Every future save you push updates it automatically!',
      },
    ],
    quiz: [
      {
        question: 'What is the right way to share a Creative Developer project with a hiring manager?',
        options: [
          'Attach a ZIP file of your code folder',
          'Send a live deployed Vercel/Netlify URL plus the public GitHub repository link',
          'Send a Word document with screenshots of code',
        ],
        correctIndex: 1,
        whyItMatters: 'Hiring managers want to click your live site immediately and inspect clean code on GitHub.',
      },
    ],
  },

  'cd-3-1': {
    zeroKnowledgeIntro:
      'Browsers paint a webpage in 3 stages: Layout (measuring box sizes), Paint (coloring pixels), and Composite (sliding finished layers on the graphics card/GPU). If you animate `width`, `height`, `top`, or `left`, the browser has to re-measure the whole page 60 times a second and stutters. If you animate ONLY `transform` and `opacity`, it glides on the GPU at silky 60-120fps.',
    everydayAnalogy:
      'Animating `width/top` is like tearing down and rebuilding a wall every frame. Animating `transform` is like sliding a framed photo across a glass table.',
    amateurVsHired: {
      amateur: 'Animates `margin-top` and `height` on scroll, causing choppy stutter and broken React StrictMode scroll positions.',
      hired: 'Animates `transform` and `opacity` strictly, and wraps every GSAP ScrollTrigger inside `gsap.context()` with `ctx.revert()` cleanup.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Install GSAP in Your Project',
        explanation: 'GSAP (GreenSock) is the #1 animation engine behind almost every Awwwards-winning agency website. Install it with `npm install gsap`.',
        exactActionFreeStack: 'Import `gsap` and `ScrollTrigger`, then call `gsap.registerPlugin(ScrollTrigger);` once at the top of your file.',
      },
      {
        stepTitle: 'Step 2: Always Wrap React GSAP Code in `gsap.context()`',
        explanation: 'React 18+ mounts components twice in development to test cleanup. Wrapping animations in `gsap.context(() => { ... }, rootRef)` and returning `() => ctx.revert()` guarantees zero duplicate scroll glitches.',
        exactActionFreeStack: 'Copy the clean `useLayoutEffect` + `gsap.context()` pattern from the Reference Snippet below and test navigating back and forth.',
      },
      {
        stepTitle: 'Step 3: Verify 60fps in Chrome DevTools',
        explanation: 'Open Chrome DevTools -> Press Cmd/Ctrl+Shift+P -> Type "Show Rendering" -> Check "Paint Flashing". Your hero animation should NOT flash green across the whole page!',
        exactActionFreeStack: 'If you see green flashing on scroll, switch that property from `top/left/height` to `transform: translate3d(...)`.',
      },
    ],
    quiz: [
      {
        question: 'Which two CSS properties run smoothly on the GPU without triggering laggy layout recalculations?',
        options: [
          'width and height',
          'transform and opacity',
          'margin-top and border-width',
        ],
        correctIndex: 1,
        whyItMatters: 'Sticking to `transform` and `opacity` is the foundation of 60fps web motion.',
      },
      {
        question: 'Why must you call `ctx.revert()` inside `useLayoutEffect` cleanup when using GSAP in React?',
        options: [
          'To cleanly tear down animations and ScrollTriggers on unmount so React never duplicates or breaks them',
          'To change the font color',
          'To compress images',
        ],
        correctIndex: 0,
        whyItMatters: 'Senior engineers check GSAP cleanup discipline immediately when reading your GitHub repo.',
      },
    ],
  },

  'cd-3-2': {
    zeroKnowledgeIntro:
      'Fixed-timer animations (like "take 0.4s") snap awkwardly if a user clicks a different tab halfway through. Spring Physics uses real momentum (Stiffness + Damping) so if you interrupt an animation mid-flight, it smoothly redirects like a real physical object.',
    everydayAnalogy:
      'Think of flicking a Nintendo Switch menu or Apple iOS card: it feels responsive and alive even when you tap super fast.',
    amateurVsHired: {
      amateur: 'Cartoony boing-boing jelly bounce on every button and heavy hijacked scrolling that breaks accessibility.',
      hired: 'Tactile, restrained spring physics (`stiffness: 380, damping: 32`) + Lenis smooth scroll automatically disabled when `prefers-reduced-motion` is ON.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Dial In Pro Agency Spring Numbers',
        explanation: 'High stiffness (320-400) makes it feel snappy. Solid damping (28-34) stops it from wobbling like cartoon jello.',
        exactActionFreeStack: 'Install Framer Motion (`npm install framer-motion`) -> Add `layoutId="activeTab"` on your active tab pill with `transition={{ type: "spring", stiffness: 380, damping: 32 }}`.',
      },
      {
        stepTitle: 'Step 2: Respect `prefers-reduced-motion` Automatically',
        explanation: 'Some users get dizzy from smooth scroll or parallax. Check `window.matchMedia("(prefers-reduced-motion: reduce)").matches` before initializing Lenis smooth scroll.',
        exactActionFreeStack: 'If reduced motion is true, skip Lenis and keep native instant scrolling.',
      },
    ],
    quiz: [
      {
        question: 'What happens if your spring `damping` value is set too low (like 8 instead of 32)?',
        options: [
          'The UI wobbles back and forth like a cartoon spring instead of settling cleanly',
          'The animation disappears completely',
          'The page turns black',
        ],
        correctIndex: 0,
        whyItMatters: 'Crisp damping (28-34) gives you Apple/Linear tactile polish instead of amateur bounce.',
      },
    ],
  },

  'cd-4-1': {
    zeroKnowledgeIntro:
      'Adding interactive 3D models right inside a webpage (using Three.js & React Three Fiber) is one of the fastest ways to make Creative Directors drop their jaw. The secret is keeping 3D files tiny so phones never overheat or stall.',
    everydayAnalogy:
      'A raw 3D file is like a 50MB raw camera photo. Compressing it with Draco makes it a crisp 800KB image that opens in a blink.',
    amateurVsHired: {
      amateur: 'Drops a 30MB uncompressed 3D model straight onto the homepage, freezing mobile phones for 15 seconds.',
      hired: 'Compresses `.glb` under 1.5MB, clamps `dpr={[1, 2]}`, lazy-loads `<Canvas>`, and shows an instant poster fallback on low-power devices.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Grab or Export a Lightweight `.glb` 3D Model',
        explanation: 'You do not have to sculpt 3D from scratch! Download free CC0 `.glb` models from Poly Pizza or export from free Blender with "Compression (Draco)" checked.',
        exactActionFreeStack: 'In Blender (auto-installed via our Tools tab): File -> Export -> glTF 2.0 (.glb) -> Check "Compression" -> Keep file under 1.5 MB.',
      },
      {
        stepTitle: 'Step 2: Mount React Three Fiber Safely with `dpr={[1, 2]}`',
        explanation: 'Install `three @react-three/fiber @react-three/drei`. Wrap `<Canvas dpr={[1, 2]}>` inside `React.Suspense` so your headline renders immediately while the 3D scene streams in.',
        exactActionFreeStack: 'Add `<Environment preset="studio" />` from drei for instant photorealistic studio reflections with 1 line of code.',
      },
    ],
    quiz: [
      {
        question: 'Why should you clamp `dpr={[1, 2]}` on a React Three Fiber `<Canvas>`?',
        options: [
          'So 3x mobile displays do not waste GPU power rendering 9x unnecessary pixels',
          'Because Three.js only works in black and white otherwise',
          'To disable mouse clicking',
        ],
        correctIndex: 0,
        whyItMatters: 'Clamping DPR keeps 3D web experiences smooth on iPhones and laptops alike.',
      },
    ],
  },

  'cd-4-2': {
    zeroKnowledgeIntro:
      'A GLSL Fragment Shader is a tiny mini-program that runs directly on the graphics card to color every pixel in real time (like liquid aurora glass or hover ripples). And Rive lets you plug interactive vector art straight into React.',
    everydayAnalogy:
      'Instead of downloading a giant 40MB looping background video, a 25-line shader paints silky live aurora colors on the fly at almost zero file size.',
    amateurVsHired: {
      amateur: 'Leaves a heavy WebGL animation loop burning 100% GPU even after the user scrolls past it.',
      hired: 'Lerps `uMouse` smoothly, resizes cleanly with `ResizeObserver`, and pauses the render loop automatically when off-screen.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Pass `uTime` and `uMouse` Uniforms Smoothly',
        explanation: 'Uniforms are live variables React sends to your shader every frame. Use `lerp` (linear interpolation) so mouse ripples glide smoothly instead of jumping.',
        exactActionFreeStack: 'Update `currentX += (targetX - currentX) * 0.08` inside your animation frame for silky inertia.',
      },
      {
        stepTitle: 'Step 2: Pause Off-Screen Loops with IntersectionObserver',
        explanation: 'When the shader or 3D section scrolls out of view, pause `requestAnimationFrame` so the rest of the page stays icy-cool and fast.',
        exactActionFreeStack: 'Connect an `IntersectionObserver` toggle boolean (`isVisible`) to pause rendering whenever `isVisible === false`.',
      },
    ],
    quiz: [
      {
        question: 'What should you do when a WebGL shader or 3D canvas scrolls off-screen?',
        options: [
          'Keep running it at 120fps forever',
          'Pause its render loop via IntersectionObserver so CPU/GPU usage drops near 0%',
          'Delete the entire webpage',
        ],
        correctIndex: 1,
        whyItMatters: 'Pausing off-screen WebGL loops keeps laptops quiet and Lighthouse scores high.',
      },
    ],
  },

  'cd-5-1': {
    zeroKnowledgeIntro:
      'Anyone can make a flashy demo that only works on their own 27-inch monitor. Real hired Creative Developers make sure their site scores 90+ on Google Lighthouse, works flawlessly on a 390px iPhone, and works with a keyboard alone.',
    everydayAnalogy:
      'Think of Lighthouse like a safety inspection on a custom sports car: looking fast is not enough — the brakes and headlights have to pass inspection too.',
    amateurVsHired: {
      amateur: 'Uses `<div onClick>` for buttons (unusable with Tab key), jumps around while images load, and breaks on phones.',
      hired: 'Uses semantic `<button>` elements, crisp `:focus-visible` rings, explicit `aspect-ratio` boxes (0.00 layout shift), and `prefers-reduced-motion`.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Run the 30-Second Keyboard & Mobile Audit',
        explanation: 'Take your hand off the mouse and press `Tab`, `Shift+Tab`, `Enter`, and `Escape` through your entire site. Every interactive control must highlight clearly and work.',
        exactActionFreeStack: 'Always use `<button type="button">` for actions and `<a href="...">` for links — never `<div onClick>`.',
      },
      {
        stepTitle: 'Step 2: Run Chrome Lighthouse & Hit 90+',
        explanation: 'In Chrome: Right-click -> Inspect -> Lighthouse tab -> Analyze page load. Fix any giant uncompressed PNGs by converting them to WebP and giving images explicit width/height.',
        exactActionFreeStack: 'Add `@media (prefers-reduced-motion: reduce)` in your global CSS so motion-sensitive users get clean instant transitions.',
      },
    ],
    quiz: [
      {
        question: 'Why should interactive buttons always use `<button>` instead of `<div onClick>`?',
        options: [
          'Native `<button>` automatically supports keyboard Tab focus, Enter/Space activation, and screen readers',
          'Because `<div>` cannot have a background color',
          'Because buttons load faster over Wi-Fi',
        ],
        correctIndex: 0,
        whyItMatters: 'Clean accessibility hygiene puts you ahead of 90% of frontend applicants.',
      },
    ],
  },

  'cd-5-2': {
    zeroKnowledgeIntro:
      'Deliverable 4 is your Interactive UI & Micro-Interaction Lab (8-10 original tactile components on one playground page). This is where you flex pure Design Engineering creativity — magnetic buttons, spring tabs, custom sliders, morphing cards, and Rive widgets.',
    everydayAnalogy:
      'Think of it like a guitar pedalboard or game dev sandbox: hiring managers get to click, drag, and tweak your custom widgets live and instantly feel your craft.',
    amateurVsHired: {
      amateur: 'Copies 8 boring default Bootstrap/MUI buttons with zero personality or interactivity.',
      hired: 'Builds 8-10 bespoke, tactile components with live tweak controls, keyboard support, and clean isolated TypeScript files.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Build Each Lab Widget in Its Own Clean `.tsx` File',
        explanation: 'Create a folder `src/lab/` with one crisp file per component (`MagneticButton.tsx`, `SpringTabs.tsx`, `PrismSlider.tsx`). That makes your GitHub repo a joy for engineering managers to read.',
        exactActionFreeStack: 'Add 1 or 2 live control sliders/toggles right beside each widget (like "Spring Speed" or "Glow Mode") so visitors can play with it.',
      },
      {
        stepTitle: 'Step 2: Guard Hover Effects for Mobile Touch Screens',
        explanation: 'Wrap pointer-only hover lifts in `@media (hover: hover)` so phones do not get stuck in a weird half-hovered state after tapping.',
        exactActionFreeStack: 'Test every lab component at 390px width AND with Tab/Arrow keys before shipping.',
      },
    ],
    quiz: [
      {
        question: 'How many original interactive components belong in Deliverable 4 (UI & Micro-Interaction Lab)?',
        options: ['1 static button', '8 to 10 original, keyboard-accessible interactive components', '50 unstyled text inputs'],
        correctIndex: 1,
        whyItMatters: 'An 8-10 piece live playground proves deep craft and original product thinking.',
      },
    ],
  },

  'cd-5-3': {
    zeroKnowledgeIntro:
      'Flashy landing pages get attention, but Deliverable 5 (a Production Full-Frontend App with real live API data) gets you the actual full-time W-2 engineering offer. You are going to learn the 4 UI states every real software app must handle.',
    everydayAnalogy:
      'A real restaurant does not just have a pretty front door — it handles "cooking your order" (Loading), "serving it" (Data), "sold out" (Empty), and "kitchen hiccup, retry?" (Error).',
    amateurVsHired: {
      amateur: 'Hardcodes 4 fake items in an array, or shows a blank white screen when an API takes 1 second to load.',
      hired: 'Fetches real live API JSON with strict TypeScript types, instant search + multi-filter pills, animated loading skeletons, empty states, and a working Retry button.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Fetch Real Live JSON Data into Typed React State',
        explanation: 'Pick a fun free public API (like iTunes Search, PokéAPI, Open-Meteo, or GitHub API). Track 3 state variables: `items`, `loading`, and `error`.',
        exactActionFreeStack: 'Use `try { const res = await fetch(url); ... } catch (err) { setError("Could not load data."); } finally { setLoading(false); }` inside `useEffect`.',
      },
      {
        stepTitle: 'Step 2: Add Instant Search & Category Filter Pills with `useMemo`',
        explanation: 'Derive `filteredItems` using `useMemo` filtering by both search text and active category pill so typing feels instant at 60fps.',
        exactActionFreeStack: 'Render a clean pulsing skeleton card while `loading === true`, a friendly empty state if `filteredItems.length === 0`, and a Retry button if `error` is set.',
      },
    ],
    quiz: [
      {
        question: 'What are the 4 UI states every production API-driven frontend app must handle?',
        options: [
          'Loading, Populated Data, Empty, and Error (with Retry)',
          'Red, Blue, Green, and Yellow',
          'Header, Footer, Sidebar, and Logo',
        ],
        correctIndex: 0,
        whyItMatters: 'Handling all 4 states cleanly proves you can ship real production software on Day 1.',
      },
    ],
  },

  'cd-6-1': {
    zeroKnowledgeIntro:
      'For Creative Developers, your portfolio site IS your technical interview. Before a hiring manager ever asks you a coding question, they click your live link, resize the window, and open your GitHub README for 30 seconds.',
    everydayAnalogy:
      'Your GitHub README is the box art and back cover of a video game: show a 10-second live GIF + playable link right at the top so they are hooked immediately.',
    amateurVsHired: {
      amateur: 'Default Vite/Next.js README text, broken live links, and 20 console errors in DevTools.',
      hired: 'Live Vercel URL at the top of README, 10-second 60fps interaction clip, crisp Architecture & Performance notes, and zero console warnings.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Upgrade Every Project README in 5 Minutes',
        explanation: 'Put 4 things at the top of `README.md`: (1) Clickable Live Demo link, (2) 10-second GIF/video preview, (3) Tech Stack badges, and (4) 3 bullets on Motion/Performance trade-offs.',
        exactActionFreeStack: 'Record a 10-second clip using our built-in Record Screen button, attach it to your GitHub README, and verify `npm run build` passes with zero TypeScript errors.',
      },
      {
        stepTitle: 'Step 2: Run the 60-Second Engineering Manager Repo Audit',
        explanation: 'Delete unused Vite logo files, remove stray `console.log` statements, and make sure `npx tsc --noEmit` passes with zero errors so a senior dev inspecting your repo sees clean habits immediately.',
        exactActionFreeStack: 'Run `npx tsc --noEmit && npm run build` in VS Code Terminal and confirm zero warnings or errors before sharing the link.',
      },
      {
        stepTitle: 'Step 3: Win Take-Home UI Tests with a Live Preview + 90s Loom',
        explanation: 'When a remote company sends a 24-48h UI coding test, deploy it live on Vercel and record a 90-second Loom walking through keyboard access, reduced-motion handling, and one smart architecture choice.',
        exactActionFreeStack: 'Practice with our built-in 48h Hiring Test Mode in Job & Outreach, deploy to Vercel, and submit to the 0-100 Grader.',
      },
    ],
    quiz: [
      {
        question: 'What should appear at the very top of every Creative Developer GitHub README?',
        options: [
          'Default Vite installation boilerplate',
          'Live deployed URL, a 10-second visual preview clip, stack, and brief engineering notes',
          'Only a license file',
        ],
        correctIndex: 1,
        whyItMatters: 'Busy engineering managers decide whether to interview you in under 30 seconds.',
      },
      {
        question: 'What differentiates a winning remote take-home UI test submission from 90% of other junior applicants?',
        options: [
          'Zipping up the folder and emailing it without instructions',
          'Sending a live deployed Vercel link, clean TypeScript build, keyboard/mobile polish, and a 90-second Loom walkthrough',
          'Adding 15 extra unrequested pages with broken mobile layouts',
        ],
        correctIndex: 1,
        whyItMatters: 'Async clarity + deployed proof shows remote engineering leads you require minimal hand-holding.',
      },
    ],
  },

  'cd-6-2': {
    zeroKnowledgeIntro:
      'To graduate at the higher end of hiring standards, your portfolio ships all 5 flagship projects live on Vercel with clean GitHub repos and 100/100 certification in the AI Portfolio Grader.',
    everydayAnalogy:
      'Think of your 5 projects like a balanced RPG party: each one proves a different superpower (Taste, Motion, 3D, Micro-UI, and Real Software Engineering).',
    amateurVsHired: {
      amateur: 'Ships 2 unfinished tutorial clones with broken mobile layouts.',
      hired: 'Ships all 5 original builds live (Portfolio #0, Award Scroll Launch Site, 3D/WebGL Experience, 8-10 Component UI Lab, and Production Full-Frontend App), all linked cleanly from Project #0.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Connect All 4 Flagship Apps Inside Your Signature Portfolio Site (#0)',
        explanation: 'Your Portfolio Site (#0) is the hub. Each of the other 4 projects gets a crisp preview card with a 10-second muted loop, Live URL button, GitHub button, and 3-line technical summary.',
        exactActionFreeStack: 'Open Portfolio Blueprint -> Pick your original concept for each of the 5 builds -> Grade each one to 100/100 to unlock the Job & Outreach Command Center.',
      },
      {
        stepTitle: 'Step 2: Verify Every Live URL on a Real Phone (390px Test)',
        explanation: 'Recruiters and founders often open portfolio links from X or LinkedIn on their phone. Check all 5 live URLs on mobile to guarantee zero horizontal scroll and fast load times.',
        exactActionFreeStack: 'Open all 5 `.vercel.app` links on your phone (or Chrome DevTools 390x844 mode) and tap through every interactive control.',
      },
      {
        stepTitle: 'Step 3: Write a 3-Bullet Technical Case Note Per Build',
        explanation: 'Under each project card, write exactly 3 crisp lines: (1) Stack & Architecture, (2) Motion / GPU Decision, and (3) Performance / A11y Result (e.g., Lighthouse 96, 0.00 CLS).',
        exactActionFreeStack: 'Use the AI Case Study Interviewer in Portfolio Blueprint to turn your project details into concise engineering-manager notes.',
      },
    ],
    quiz: [
      {
        question: 'How many high-end live projects at 100/100 are required to graduate the Creative Developer track?',
        options: ['1 landing page', '5 flagship builds (Portfolio #0 + 4 live interactive apps)', '20 small homework files'],
        correctIndex: 1,
        whyItMatters: 'Those 5 builds prove every single skill studios and startups hire Creative Developers for.',
      },
      {
        question: 'Why is Deliverable 5 (the API-driven Production Full-Frontend App) non-negotiable for Creative Developers?',
        options: [
          'It proves you can handle real software engineering states (loading, filtering, search, error recovery), not just visual animations',
          'Because Vercel only hosts API apps',
          'Because CSS does not work without an API',
        ],
        correctIndex: 0,
        whyItMatters: 'Engineering managers want proof you can ship real product features on Day 1.',
      },
    ],
  },

  'cd-6-3': {
    zeroKnowledgeIntro:
      'Breaking into tech with zero prior dev job titles and an older animation degree feels intimidating until you realize a massive secret: most junior frontend applicants only know boring boilerplate CRUD apps. A junior who combines classical animation timing & visual taste with clean React, TypeScript, and 60fps GPU motion is a unicorn that startups and agencies actively hunt for.',
    everydayAnalogy:
      'Instead of fighting 1,000 generic runners in the standard Computer Science lane, you are entering the Design Engineering lane where your animation eye gives you a 50-yard head start.',
    amateurVsHired: {
      amateur: 'Mass-applies to generic "Junior Software Engineer" postings with an old graduation year at the top, apologizes for no CS degree, and links to unfinished tutorial clones.',
      hired: 'Leads with 5 live deployed builds + GitHub links at the top, omits the graduation year, posts weekly 10-second interaction clips on X/LinkedIn, and runs a 70% Remote-First / 20% Hybrid-Second / 10% In-Person-Last direct outreach engine.',
    },
    walkthrough: [
      {
        stepTitle: 'Step 1: Structure Your Zero-Experience Design Engineer Resume',
        explanation: 'Header: Name, "Creative Developer & Design Engineer", clickable Portfolio URL, GitHub URL, Email. Section 1: "Shipped Production Projects" (your 5 live URLs with React/TS/GSAP/Lighthouse metrics). Section 2: Technical Stack. Section 3 (bottom): "B.F.A. / B.A. in Animation" with NO graduation year.',
        exactActionFreeStack: 'Use the ATS & Bio Optimizer in Job & Outreach to generate your headline and X/LinkedIn bio, then verify every project link on your PDF is clickable.',
      },
      {
        stepTitle: 'Step 2: Execute the 70 / 20 / 10 Priority Funnel (Remote-First -> Hybrid -> In-Person)',
        explanation: 'Spend 70% of your job-hunt energy on Remote-First AI/SaaS startups and digital agencies (targeting Design Engineer, Creative Developer, and Junior Frontend UI roles), 20% on Hybrid-Second regional creative tech studios, and 10% on In-Person-Last local agencies as your backup floor.',
        exactActionFreeStack: 'Open Job & Outreach -> Job-Title Matrix -> Add 10 Remote-First, 3 Hybrid-Second, and 2 In-Person-Last target companies to your Pipeline Tracker.',
      },
      {
        stepTitle: 'Step 3: Combine Weekly 10-Second Public Demos with Direct Spec Prototypes',
        explanation: 'Post one crisp 10-second 60fps clip of a UI widget or scroll interaction every week on X and LinkedIn. Twice a week, pick a Remote-First startup with a stiff hero section, code a 30-minute interactive upgrade on Vercel, and DM the Founder or Head of Design.',
        exactActionFreeStack: 'Use the 10s Public Demo Engine and Cold Outreach templates in Job & Outreach to ship your first weekly clip and 2 direct spec prototypes this week.',
      },
    ],
    quiz: [
      {
        question: 'Why does an older Animation degree become a major advantage in Creative Developer / Design Engineer interviews?',
        options: [
          'Because animators already understand timing, spacing, staging, and visual hierarchy — the exact skills most CS-only junior devs lack',
          'Because React requires an animation degree to install',
          'It is not an advantage and should be hidden completely',
        ],
        correctIndex: 0,
        whyItMatters: 'Bridging visual motion craft with clean TypeScript engineering is the exact definition of a modern Design Engineer.',
      },
      {
        question: 'What is the highest-leverage way to land a Remote-First junior Creative Dev interview with zero prior job titles?',
        options: [
          'Click Easy Apply on 500 generic backend Software Engineer listings',
          'Share weekly 10-second live build clips + send targeted 30-minute live Vercel micro-prototypes directly to startup Founders or Heads of Design',
          'Wait until you have 5 years of unpaid experience before applying',
        ],
        correctIndex: 1,
        whyItMatters: 'One live interactive Vercel preview link proves more in 10 seconds than a 2-page resume ever could.',
      },
    ],
  },
};
