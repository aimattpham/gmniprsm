export interface LessonCareerWisdom {
  /** Connects an older Animation degree (12 principles, staging, timing, arcs) directly to this modern skill */
  animationDegreeBridge: string;
  /** Insider remote-first, hybrid-second, in-person-last junior workplace & hiring wisdom */
  remoteJobWisdom: string;
  /** Real hiring-manager interview question + winning S-Rank junior answer */
  interviewQA: {
    question: string;
    winningAnswer: string;
  };
}

export const LESSON_CAREER_WISDOM: Record<string, LessonCareerWisdom> = {
  // ==================== MOTION & PAID-AD TRACK (17 LESSONS) ====================
  'm-1-1': {
    animationDegreeBridge:
      'In animation school you learned Staging and Silhouette: if a pose does not read in silhouette in half a second, it fails. Mobile ad typography is the exact same rule applied to words on a 6-inch phone screen.',
    remoteJobWisdom:
      'Remote Creative Directors review 30+ ads a day on Slack on their phones. Sending a 9:16 layout that already respects TikTok/Reels safe zones without needing a single revision immediately signals you can work unsupervised.',
    interviewQA: {
      question: 'You have an animation background, not a graphic design agency background. How do you handle ad typography?',
      winningAnswer:
        'My animation degree drilled staging and visual hierarchy into me. On mobile paid ads I apply that same staging discipline: 1 bold font, 2-level hierarchy, 7:1 contrast, and strict TikTok/Reels safe zones so the message reads in 1.5 seconds with sound off.',
    },
  },
  'm-1-2': {
    animationDegreeBridge:
      'Parenting chains and Null controllers work just like character rigging hierarchies (pelvis -> torso -> arm). Track Mattes work like traditional cel animation mattes and camera masks.',
    remoteJobWisdom:
      'In remote teams, another designer WILL open your project file while you are asleep. Cleanly named layers, grouped precomps/compound clips, and 1 Master Null make remote teammates love working with you.',
    interviewQA: {
      question: 'How do you keep project files clean when working remotely with a creative team?',
      winningAnswer:
        'I treat every timeline like a shared rig: numbered folders, zero unnamed layers, Track Mattes instead of destructive masks, and Master Nulls for global moves so any teammate can swap a headline in 30 seconds.',
    },
  },
  'm-1-3': {
    animationDegreeBridge:
      'This is where your animation degree is an UNFAIR ADVANTAGE. Slow-in / slow-out, spacing charts, and anticipation from classical animation are literally the Speed Graph and Spline Editor. Most self-taught marketers only press F9; you already feel weight.',
    remoteJobWisdom:
      'Creative Directors spot amateur easing in 2 seconds flat. Mastering the 85% incoming deceleration curve alone puts your junior reel above 80% of applicants competing for remote roles.',
    interviewQA: {
      question: 'What makes commercial motion feel expensive versus cheap?',
      winningAnswer:
        'Intentional spacing and deceleration. Default Easy Ease feels floaty because the velocity curve is symmetrical. I shape asymmetric 80-88% incoming curves over tight 10-16 frame commercial beats with subtle 2% settle so every card feels weighty and deliberate.',
    },
  },
  'm-2-1': {
    animationDegreeBridge:
      'Classical storyboarding taught you how to hook an audience visually without dialogue. Direct-response paid ads are 25-second visual stories where Frame 1 is the inciting incident.',
    remoteJobWisdom:
      'Performance Paid-Ad Motion Designer is the single highest-volume REMOTE-FIRST junior job lane right now. DTC agencies hire juniors with zero prior agency titles the moment their portfolio proves they understand 3-second hooks and A/B hook swaps.',
    interviewQA: {
      question: 'Have you ever worked with paid media buyers before, and how do you use ad metrics to revise an edit?',
      winningAnswer:
        'While I am stepping into my first W-2 role, I build every ad for media-buyer testing: 1 core body paired with 3 swappable 3-second hooks, and I diagnose edits by metric. Low Hook Rate means rebuilding seconds 0-3; high Hook Rate with low Hold Rate means tightening 3-15s pacing; high Hold Rate with low CTR means sharpening the offer and CTA to lift ROAS and lower CPA.',
    },
  },
  'm-2-2': {
    animationDegreeBridge:
      'Think of 9:16 vs 4:5 like framing for cinema Academy ratio vs widescreen pan-and-scan. Keeping your focal action inside the central safe stage lets you recompose cleanly without amputating the hero.',
    remoteJobWisdom:
      'Remote DTC teams constantly hand juniors raw iPhone UGC footage from creators. Being the junior who turns shaky creator clips into crisp, captioned, multi-format 9:16 + 4:5 winners makes you indispensable in week one.',
    interviewQA: {
      question: 'How do you handle fast resizing across TikTok, Reels, and Meta Feed without things getting cut off?',
      winningAnswer:
        'I design my 9:16 master around a centered 1080x1350 (4:5) action-safe inner frame and bind layout elements to a Master Null, so adapting to Feed takes minutes and both aspect ratios feel custom-composed.',
    },
  },
  'm-2-3': {
    animationDegreeBridge:
      'In animation you learned that sound leads picture by 1-2 frames (pre-lap). Syncing your visual snap 1 frame ahead of a soft whoosh or beat transient uses that exact same perceptual trick.',
    remoteJobWisdom:
      'Most junior motion designers submit silent reels or deafening stock SFX. Delivering clean -14 LUFS mixes with ducked music immediately makes remote Creative Directors assume you have years of agency experience.',
    interviewQA: {
      question: 'Do you do your own sound design or wait for an audio engineer?',
      winningAnswer:
        'I always deliver sound-designed cuts with subtle pitched whooshes (-14dB), crisp UI clicks, music ducked under voiceover, and normalized to -14 LUFS so the client can run the ad immediately.',
    },
  },
  'm-3-1': {
    animationDegreeBridge:
      'UI choreography is just staging and overlapping action applied to buttons, charts, and cards. Staggering elements by 2-4 frames creates follow-through so interfaces feel alive instead of robotic.',
    remoteJobWisdom:
      'Remote Series A-C SaaS and AI startups pay significantly higher W-2 salaries than generic video-editing gigs. Knowing how to pull clean vector layers from Figma and animate them at 60fps opens that entire tech tier.',
    interviewQA: {
      question: 'How do you animate product UI when the app is still changing in Figma?',
      winningAnswer:
        'I never zoom into flat PNG screenshots. I separate the card shell, icons, and text from Figma as crisp vectors with Continuously Rasterize enabled and rebuild key numbers natively so copy updates take seconds.',
    },
  },
  'm-3-2': {
    animationDegreeBridge:
      'Camera arcs, ease-in push-ins, and anticipation before a click come straight from cinematography and classical animation arcs. Real cursors move in gentle arcs, never ruler-straight lines.',
    remoteJobWisdom:
      'When applying to remote AI/tech startups, include a 30-second UI launch video right after your showreel. Founders immediately visualize you animating their next Product Hunt or X launch announcement.',
    interviewQA: {
      question: 'How do you keep 3D/2.5D UI launch videos readable while still feeling cinematic?',
      winningAnswer:
        'Restraint: I cap 3D tilt at 8-14 degrees, parent a 35mm camera to separate Position and Orbit Nulls for smooth glides, and pair every curved cursor click with a 4-frame scale dip and instant UI feedback.',
    },
  },
  'm-4-1': {
    animationDegreeBridge:
      'Lottie is pure vector keyframe interpolation (like Flash/Animate tweens reborn for modern apps). Clean bezier paths with minimal vertices keep files ultra-light and silky smooth.',
    remoteJobWisdom:
      'Knowing Lottie export hygiene + developer handoff specs separates you from traditional video editors and makes remote product/design teams eager to hire you even as a junior.',
    interviewQA: {
      question: 'What is your workflow for handing off UI animations to frontend engineers?',
      winningAnswer:
        'I build strictly with Lottie-safe vector shapes and Trim Paths, verify the JSON stays under 60KB on both dark and light backgrounds, and include a 3-line handoff spec with trigger events, loop rules, and frame segments.',
    },
  },
  'm-4-2': {
    animationDegreeBridge:
      'Rive State Machines work just like 3D/2D game character animation blend trees (Idle -> Run -> Jump). Your animation intuition for smooth pose-to-pose transitions translates directly here.',
    remoteJobWisdom:
      'Very few junior motion designers know Rive yet, while top remote startups actively search for it. Having 1 live clickable Rive embed on your portfolio is a massive interview cheat code.',
    interviewQA: {
      question: 'Why did you learn Rive when After Effects is still the industry standard?',
      winningAnswer:
        'After Effects is unbeatable for linear films and paid ads, while Rive ships binary .riv files (10-15x smaller than JSON) with real-time State Machines and live Data Binding so engineers can feed live app text, numbers, and colors directly into the animation without re-exports.',
    },
  },
  'm-5-1': {
    animationDegreeBridge:
      'Studio animation pipelines rely on strict naming and scene-folder discipline so dozens of artists never break a shot. Agency motion templates use that exact same production mindset.',
    remoteJobWisdom:
      'Remote teams live and die by file hygiene and turnaround speed. Naming exports `Brand_AngleA_9x16_v02.mp4` and delivering clean H.264 12-16 Mbps files proves you are ready for real W-2 production.',
    interviewQA: {
      question: 'How do you handle high-volume ad variations under tight remote deadlines?',
      winningAnswer:
        'I use a strict 5-folder structure and bind headlines, colors, and hook swaps to reusable controllers/templates so producing 3 to 5 clean variations takes minutes instead of rebuilding from scratch.',
    },
  },
  'm-5-2': {
    animationDegreeBridge:
      'Think of AI prep tools like reference footage and rough animatics: they speed up blocking and timing, while your trained animator eye still governs composition, typography, and motion curves.',
    remoteJobWisdom:
      'Hiring managers love juniors who embrace modern AI prep tools for speed while demonstrating strict taste and zero tolerance for cheap AI glitches.',
    interviewQA: {
      question: 'How do you use AI in your motion and paid-ad workflow?',
      winningAnswer:
        'I treat modern AI tools (Veo 3.1, Kling, Runway Gen-4.5, ElevenLabs, Firefly) as a high-speed prep and B-roll layer: generating scratch/final voiceovers to lock pacing early and tight 2-second B-roll hook plates, while keeping 100% human control over native Figma typography, custom Speed/Value Graph curves, compositing, and -14 LUFS sound design.',
    },
  },
  'm-5-3': {
    animationDegreeBridge:
      'Seamless loops are classic animation cycles (walk cycles, looping FX) where the last frame bridges invisibly back into Frame 1 with continuous momentum.',
    remoteJobWisdom:
      'A crisp 4-second looping motion poster auto-playing on LinkedIn or X attracts inbound DMs from remote Creative Directors without you even filling out an application portal.',
    interviewQA: {
      question: 'How do you define a brand motion identity rather than just making one-off animations?',
      winningAnswer:
        'I tie easing curves and timing to brand personality, build a clean masked logo reveal, and document 3 repeatable motion rules (curve, grid rhythm, and reveal behavior) so every social post feels unmistakably on-brand.',
    },
  },
  'm-6-1': {
    animationDegreeBridge:
      'In animation school they told you: cut your darlings. A 45-second showreel of pure 10/10 shots will ALWAYS beat a 2-minute reel padded with old school exercises.',
    remoteJobWisdom:
      'Never include old student animation assignments from years ago in your commercial showreel unless they look genuinely agency-grade today. Lead at 00:00.00 with your #1 fresh commercial shot.',
    interviewQA: {
      question: 'Walk me through how you approach a 48-hour creative test project.',
      winningAnswer:
        'I read the brief carefully, deliver the exact requested format first, add one smart bonus hook variation if time allows, and include a 60-second Loom walking through my easing, safe zones, and conversion logic.',
    },
  },
  'm-6-2': {
    animationDegreeBridge:
      'Presentation is staging for your career. A fast, clean portfolio site with auto-playing muted loops lets hiring managers feel your taste in 5 seconds flat.',
    remoteJobWisdom:
      'Remote recruiters screen 100+ applicants in 20 minutes. If your videos take 10 seconds to buffer in Google Drive, they close the tab. A fast Framer/custom portfolio with compressed loops wins interviews.',
    interviewQA: {
      question: 'What was your exact role on each piece in your portfolio?',
      winningAnswer:
        'Every piece in my portfolio lists my exact role right below the video in 3 lines: Role (design + motion + sound), Pipeline, and Commercial Goal, so there is zero ambiguity about what I built.',
    },
  },
  'm-6-3': {
    animationDegreeBridge:
      'Critique and revision are core to animation training. Auditing a real ad from Meta Ad Library and animating a side-by-side upgrade proves you can diagnose visual problems like a senior.',
    remoteJobWisdom:
      'Sending a remote Creative Director a custom 6-second Before & After upgrade of one of their own brand ads has a 10x higher reply rate than cold-applying through LinkedIn Easy Apply.',
    interviewQA: {
      question: 'Since you do not have prior agency experience, how do we know you can solve real client briefs?',
      winningAnswer:
        'I built a Before & After conversion upgrade using a real live ad from Meta Ad Library, diagnosing why the static original lost thumb-stop retention and rebuilding it with clear mobile hierarchy, snappy curves, and safe-zone compliance.',
    },
  },
  'm-6-4': {
    animationDegreeBridge:
      'An older animation degree is NOT a liability. Omit the graduation year on your resume, frame it as your classical foundation in timing, staging, and visual storytelling, and let your fresh commercial portfolio do the talking.',
    remoteJobWisdom:
      'Work the priority ladder intentionally: 70% effort on Remote-First roles (DTC agencies, Series A-C startups, distributed studios), 20% on Hybrid-Second (regional agencies/in-house brands), and 10% on In-Person-Last (local stepping-stone studios if needed to land W-2 experience fast).',
    interviewQA: {
      question: 'I see your animation degree is from a while ago and you have not held a motion design job yet. Why now?',
      winningAnswer:
        'My animation degree gave me a permanent eye for timing, weight, and staging. I went all-in translating that foundation into modern commercial pipelines: paid social systems, Figma-to-motion SaaS launches, and interactive Rive, building 6 production-grade pieces from scratch to prove I can ship on Day 1.',
    },
  },

  // ==================== CREATIVE DEVELOPER TRACK (14 LESSONS) ====================
  'cd-1-1': {
    animationDegreeBridge:
      'Fluid CSS `clamp()` and Grid are digital layout staging. Just like framing a shot so the subject breathes inside the aspect ratio, fluid typography scales your visual hierarchy seamlessly from phone to ultrawide.',
    remoteJobWisdom:
      'Remote startups and agencies test every candidate portfolio on their own iPhone during screening. Zero horizontal scroll and `100dvh` mobile hero polish immediately separate you from coding-bootcamp juniors.',
    interviewQA: {
      question: 'How do you make typography and layouts feel consistent across mobile and ultrawide monitors?',
      winningAnswer:
        'I use fluid CSS `clamp()` tokens paired with CSS Grid/Subgrid and `100dvh` hero heights so typography scales proportionally without awkward breakpoint jumps or iOS Safari bottom-bar clipping.',
    },
  },
  'cd-1-2': {
    animationDegreeBridge:
      'Animators notice 1-pixel tangents and sloppy spacing instantly. That visual sensitivity is why designers-turned-Creative-Developers outperform pure CS grads on Design Engineer interviews.',
    remoteJobWisdom:
      'In remote product teams, designers LOVE engineers who match Figma specs down to concentric border radii and hairline borders without needing 12 rounds of QA tickets.',
    interviewQA: {
      question: 'How do you bridge the gap between a designer Figma file and production code?',
      winningAnswer:
        'I audit computed styles against Figma inspect tokens, apply concentric border-radius math (outer minus padding), layer crisp 1px specular borders, and record a quick 30-second Loom preview on my pull request for the designer.',
    },
  },
  'cd-2-1': {
    animationDegreeBridge:
      'Think of React components as reusable symbols/rigs, TypeScript as your pre-flight render check, and `requestAnimationFrame` as your 60fps animation timeline clock.',
    remoteJobWisdom:
      'Remote engineering managers inspect your GitHub code before offering a junior interview. Clean TypeScript interfaces, zero `any` leaks, and proper `useEffect` cleanup immediately signal production readiness.',
    interviewQA: {
      question: 'How do you build interactive mouse effects in React without tanking performance?',
      winningAnswer:
        'I never call `setState` on every `pointermove` pixel. Instead I throttle updates inside `requestAnimationFrame`, write directly to CSS custom properties or refs, and clean up every listener and RAF ID on unmount.',
    },
  },
  'cd-2-2': {
    animationDegreeBridge:
      'Shipping a live Vercel link is like rendering and uploading your film to Vimeo so anyone can press Play instantly, never sending raw unrendered project files.',
    remoteJobWisdom:
      'Every remote engineering team uses GitHub Pull Requests + Vercel Preview URLs. Practicing clean commits and live deploys from Day 1 makes your first remote week feel completely natural.',
    interviewQA: {
      question: 'Walk me through how you deploy and share your frontend projects.',
      winningAnswer:
        'I work in feature branches in VS Code with strict TypeScript checks (`tsc --noEmit`), push clean commits to GitHub, and connect every repo to Vercel so every commit generates a live shareable preview URL.',
    },
  },
  'cd-3-1': {
    animationDegreeBridge:
      'Your animation degree shines here: GSAP timelines work like After Effects timelines in code, and sticking to GPU `transform` + `opacity` is the web equivalent of keeping playback locked at real-time 60fps.',
    remoteJobWisdom:
      'Agency Technical Directors ALWAYS check if a junior remembered `gsap.context()` and `ctx.revert()` in React. Getting that right puts you ahead of candidates with 2 years of experience.',
    interviewQA: {
      question: 'How do you guarantee smooth 60fps scroll animations in React without StrictMode bugs?',
      winningAnswer:
        'I animate strictly GPU-composited `transform` and `opacity` properties, verify zero Paint Flashing in Chrome DevTools, and scope every GSAP ScrollTrigger inside `gsap.context()` with `ctx.revert()` cleanup.',
    },
  },
  'cd-3-2': {
    animationDegreeBridge:
      'Spring physics (stiffness + damping) is literally follow-through and overlapping action calculated live in real time so interrupted clicks never snap unnaturally.',
    remoteJobWisdom:
      'Respecting `prefers-reduced-motion` automatically is a huge green flag for senior remote hiring managers because it shows empathy and real-world product maturity.',
    interviewQA: {
      question: 'When do you choose spring physics in Motion (`motion/react`) over CSS or GSAP?',
      winningAnswer:
        'I use 0 KB native CSS View Transitions or Scroll-Driven Animations for simple reveals, GSAP (`useGSAP`) for complex pinned scroll timelines, and Motion (`motion/react` with `LazyMotion`) springs (stiffness ~380, damping ~32) for interruptible UI like tabs and drawers so rapid clicks preserve velocity while honoring `prefers-reduced-motion`.',
    },
  },
  'cd-4-1': {
    animationDegreeBridge:
      'Your animation training in 3D lighting, camera lenses, and staging makes Three.js / React Three Fiber scenes look like real art direction instead of default developer cubes.',
    remoteJobWisdom:
      'Most juniors tank their own portfolio by embedding a 25MB 3D model that freezes the recruiter laptop. Draco compression (<1.5MB), clamped `dpr={[1, 2]}`, and lazy loading prove engineering judgment.',
    interviewQA: {
      question: 'How do you keep a Three.js / React Three Fiber hero fast on mobile devices?',
      winningAnswer:
        'I compress GLB assets with Draco under 1.5MB, cap textures at 1024px, clamp Canvas `dpr={[1, 2]}`, lazy-load the 3D bundle inside `Suspense`, and serve an instant static poster fallback on reduced-motion or low-power screens.',
    },
  },
  'cd-4-2': {
    animationDegreeBridge:
      'GLSL shaders are procedural effects (like procedural noise and lighting passes in 3D/compositing) running live on the GPU at a few kilobytes instead of heavy video files.',
    remoteJobWisdom:
      'Pausing off-screen WebGL loops with `IntersectionObserver` is the exact detail senior Creative Developers look for when reviewing a junior shader repo.',
    interviewQA: {
      question: 'How do you prevent WebGL shaders from draining laptop batteries on a long landing page?',
      winningAnswer:
        'I attach an `IntersectionObserver` to the canvas container so the `requestAnimationFrame` loop pauses automatically the moment the shader scrolls off-screen, and I lerp pointer uniforms smoothly rather than recalculating heavy geometry.',
    },
  },
  'cd-5-1': {
    animationDegreeBridge:
      'Think of Lighthouse and keyboard accessibility like broadcast-safe quality control before delivery: great visual polish only counts if it passes technical QC cleanly.',
    remoteJobWisdom:
      'Passing Lighthouse 90+ and full keyboard navigation (Tab, Enter, Escape) lets you apply not only to creative agencies, but also to high-paying remote Design Engineer roles at SaaS and AI startups.',
    interviewQA: {
      question: 'How do you balance expressive web motion with accessibility and Core Web Vitals?',
      winningAnswer:
        'I reserve explicit aspect ratios for 0.00 CLS, use semantic `<button>` elements with visible `:focus-visible` rings, test full keyboard-only navigation, and honor `prefers-reduced-motion` globally.',
    },
  },
  'cd-5-2': {
    animationDegreeBridge:
      'A micro-interaction lab is your character acting reel in UI form: 8 to 10 short, unforgettable moments of weight, anticipation, and tactile feedback.',
    remoteJobWisdom:
      'Sharing 10-second screen recordings of your UI Lab components on X and LinkedIn is the single highest-ROI way for a zero-experience junior Creative Dev to get inbound remote interview invites.',
    interviewQA: {
      question: 'Why did you build a standalone Interactive UI Lab in your portfolio?',
      winningAnswer:
        'It lets hiring managers test my taste, spring calibration, keyboard accessibility, and clean TypeScript component isolation firsthand in 30 seconds.',
    },
  },
  'cd-5-3': {
    animationDegreeBridge:
      'Every state transition (Loading -> Data -> Empty -> Error) is a mini scene change. Designing smooth transitions between all 4 states turns utilitarian software into a pleasure to use.',
    remoteJobWisdom:
      'This single project removes the #1 objection to hiring Creative Developers: "Can they build real software, or only flashy marketing pages?" Handling real APIs + error recovery wins full-time remote W-2 offers.',
    interviewQA: {
      question: 'How do you structure a data-driven React app so it stays fast and resilient?',
      winningAnswer:
        'I define strict TypeScript interfaces for API payloads, handle all 4 UI states explicitly (skeleton loading, populated data, empty state, and error with retry), and memoize multi-facet search/filter state so typing stays at 60fps.',
    },
  },
  'cd-6-1': {
    animationDegreeBridge:
      'A GitHub README with a 10-second looping clip at the top is your title card + trailer: it hooks visual thinkers and engineers before they read a single line of code.',
    remoteJobWisdom:
      'Remote teams hire people who communicate clearly in writing and video. Adding a 90-second Loom walkthrough to every take-home UI test makes you stand out immediately.',
    interviewQA: {
      question: 'How do you approach a live AI-assisted UI-rebuild interview or take-home challenge?',
      winningAnswer:
        'When AI tools like Cursor or Claude are allowed, I use them to scaffold boilerplate fast and spend my energy auditing what AI usually gets wrong: removing layout-thrashing animations, fixing keyboard Tab/Escape focus traps, isolating Next.js `"use client"` boundaries, honoring `prefers-reduced-motion`, and shipping a clean live Vercel link with a 90-second Loom walkthrough.',
    },
  },
  'cd-6-2': {
    animationDegreeBridge:
      'Your 5 flagship projects act like a balanced studio portfolio: Taste (#0), Choreography (#2), Spatial 3D (#3), Micro-Craft (#4), and Real Engineering (#5).',
    remoteJobWisdom:
      'Keep every single live project deployed, fast, and bug-free. Never leave a broken demo link on your portfolio while actively applying for remote roles.',
    interviewQA: {
      question: 'Which project in your portfolio are you proudest of and why?',
      winningAnswer:
        'Pick one that combines visual taste AND technical discipline: walk through the exact problem, one GPU/performance optimization you made, and how you tested mobile and keyboard accessibility.',
    },
  },
  'cd-6-3': {
    animationDegreeBridge:
      'Your older animation degree is your superpower in tech: thousands of junior devs can copy a Tailwind navbar, almost NONE have formal training in timing, staging, and visual storytelling. Omit the old graduation year and position yourself as an Animation-Trained Design Engineer.',
    remoteJobWisdom:
      'Target Priority Order: (1) Remote-First Design Engineer, Brand Frontend Engineer, and Creative Dev roles at AI/SaaS startups and Awwwards agencies; (2) Hybrid-Second digital agencies and e-commerce brands; (3) In-Person-Last local creative shops as a fast W-2 launchpad if needed.',
    interviewQA: {
      question: 'You have an older animation degree and no prior software engineering job title. Why should we hire you over a CS new grad?',
      winningAnswer:
        'CS grads usually learn visual craft and motion feel years later, if ever. My animation degree gave me an instinctive eye for timing, hierarchy, and polish, and my 5 live TypeScript/React/GSAP/Three.js apps (all Lighthouse 90+ and keyboard-accessible) prove I back that visual taste with clean production engineering.',
    },
  },
};
