import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BookOpen,
  Briefcase,
  Bug,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clapperboard,
  Code2,
  Copy,
  Download,
  Eye,
  FileCode2,
  FileText,
  Film,
  Flame,
  Gauge,
  Image as ImageIcon,
  Layers,
  Loader2,
  Mail,
  MessageSquare,
  Mic,
  Monitor,
  Palette,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  Sliders,
  Sparkles,
  Target,
  Upload,
  Volume2,
  Wand2,
  Zap,
} from 'lucide-react';
import {
  ArsenalToolResult,
  generateStoryboardImage,
  runArsenalTool,
  synthesizeCloudVoice,
} from '../lib/api';
import { neuralVoice } from '../lib/voicePlayer';
import { CareerModule, StudioProgressState } from '../types/studio';

interface AIArsenalStudioProps {
  activeModule: CareerModule;
  progress: StudioProgressState;
  candidateScore: number;
  onStartLiveInterview: () => void;
}

type CopilotGoal = 'all' | 'watch_fix' | 'create' | 'practice' | 'hired';

interface CopilotToolDef {
  id: string;
  goal: Exclude<CopilotGoal, 'all'>;
  title: string;
  shortDesc: string;
  badge: string;
  icon: React.FC<{ className?: string }>;
  acceptsImage?: boolean;
  acceptsVideo?: boolean;
  supportsScreenCapture?: boolean;
  inputLabel: string;
  inputPlaceholder: string;
  secondaryLabel?: string;
  secondaryPlaceholder?: string;
  options?: string[];
  samplePrompt: string;
}

const COPILOT_TOOLS: CopilotToolDef[] = [
  // =========================================================================
  // 1. WATCH MY SCREEN & FIX MY WORK (7)
  // =========================================================================
  {
    id: 'screen_copilot',
    goal: 'watch_fix',
    title: 'Live Screen Co-Pilot',
    shortDesc: 'Capture your Resolve, Figma, VS Code, or browser window right now for instant click-by-click fixes.',
    badge: 'Live Screen',
    icon: Monitor,
    acceptsImage: true,
    supportsScreenCapture: true,
    inputLabel: 'What are you stuck on or trying to improve on your screen?',
    inputPlaceholder: 'Example: My text reveal in DaVinci Resolve Fusion feels stiff, or my Tailwind hero looks off-center.',
    options: ['DaVinci Resolve / AE', 'Figma Layout', 'VS Code / Browser UI', 'Portfolio Review'],
    samplePrompt: 'Inspect my current workspace and tell me the exact top 3 visual or technical fixes to make this look agency-grade.',
  },
  {
    id: 'reel_teardown',
    goal: 'watch_fix',
    title: 'Frame-by-Frame Reel & Ad Tear-Down',
    shortDesc: 'Upload an MP4/MOV or keyframes for an agency Creative Director critique of your 0-3s hook, easing, and CTA.',
    badge: 'Video Vision',
    icon: Film,
    acceptsVideo: true,
    acceptsImage: true,
    inputLabel: 'Describe your video or what role this ad/reel is for',
    inputPlaceholder: 'Example: 15s 9:16 TikTok ad for an iced coffee brand built in Figma + DaVinci Resolve.',
    options: ['Paid Social Ad (9:16)', 'Showreel Cut (30-45s)', 'SaaS UI Product Launch', 'Logo & Brand Motion'],
    samplePrompt: '15s vertical paid ad for a cold-brew brand. First 2 seconds fade in from black, then product pops in with default easing.',
  },
  {
    id: 'safezone_inspector',
    goal: 'watch_fix',
    title: 'Safe-Zone & Mobile Legibility Inspector',
    shortDesc: 'Check if TikTok, Reels, or Shorts UI buttons cover your headlines or CTAs on a 390px phone screen.',
    badge: 'Phone Safe',
    icon: Eye,
    acceptsImage: true,
    inputLabel: 'Upload your 9:16 or 4:5 frame (or describe where your text sits)',
    inputPlaceholder: 'Example: Headline sits near the bottom-left and CTA button sits near the right edge.',
    options: ['TikTok 9:16', 'Instagram Reels 9:16', 'YouTube Shorts 9:16', 'Meta Feed 4:5'],
    samplePrompt: 'Check my 9:16 vertical ad frame for TikTok/Reels button overlap, font contrast, and thumb-scroll readability.',
  },
  {
    id: 'eye_tracking',
    goal: 'watch_fix',
    title: '3-Second Recruiter Eye-Tracking Heatmap',
    shortDesc: 'Upload any ad frame or portfolio screenshot to see numbered fixation pins predicting where eyes land in 0-3s.',
    badge: 'Heatmap Pins',
    icon: Target,
    acceptsImage: true,
    inputLabel: 'Upload your ad or portfolio screenshot and state what viewers MUST notice first',
    inputPlaceholder: 'Example: I want recruiters to see my Showreel play button and value headline in under 2 seconds.',
    options: ['Paid Social Ad', 'Portfolio Above-the-Fold', 'SaaS Landing Hero', 'YouTube / Reel Thumbnail'],
    samplePrompt: 'Predict the exact 3-second eye fixation order on my hero layout and flag if visual clutter steals focus from my CTA.',
  },
  {
    id: 'ui_visual_critic',
    goal: 'watch_fix',
    title: 'Screenshot-to-Fix Visual Design Critic',
    shortDesc: 'Upload a screenshot of your website or app for a 0-100 craft score plus exact copy-paste CSS/Tailwind fixes.',
    badge: 'Design Critic',
    icon: Layers,
    acceptsImage: true,
    inputLabel: 'Upload your website screenshot (or describe the section)',
    inputPlaceholder: 'Example: Dark-mode hero section for my Creative Developer portfolio. Feels flat and generic.',
    options: ['Portfolio Hero', 'Interactive Bento Grid', 'SaaS Dashboard UI', 'Mobile 390px View'],
    samplePrompt: 'Audit my dark-mode portfolio hero for spacing rhythm, concentric radii, contrast, and typography scale, and give exact Tailwind fixes.',
  },
  {
    id: 'bug_debugger',
    goal: 'watch_fix',
    title: 'Plain-English Bug & Error Debugger',
    shortDesc: 'Paste any confusing TypeScript, React, Vite, GSAP, or CSS error and get the exact fix with zero jargon.',
    badge: 'Instant Fix',
    icon: Bug,
    inputLabel: 'Paste the exact error message or describe what broke',
    inputPlaceholder: 'Example: ScrollTrigger jumps when navigating back in React 18 StrictMode.',
    secondaryLabel: 'Paste the broken code snippet (optional)',
    secondaryPlaceholder: 'useEffect(() => { gsap.to(...) }, []);',
    options: ['React / TypeScript', 'GSAP / Framer Motion', 'Three.js / WebGL', 'CSS / Tailwind'],
    samplePrompt: 'My GSAP ScrollTrigger markers duplicate and jump on reload in React 18 Vite TypeScript.',
  },
  {
    id: 'perf_a11y_audit',
    goal: 'watch_fix',
    title: '60fps Performance & Accessibility Auditor',
    shortDesc: 'Catch layout-thrashing animations, memory leaks, missing keyboard focus, and reduced-motion gaps before deploying.',
    badge: 'Lighthouse 95+',
    icon: Gauge,
    inputLabel: 'Paste your React/CSS/JS component to audit',
    inputPlaceholder: 'Paste component code here...',
    options: ['60fps GPU Check', 'Accessibility & Keyboard', 'Mobile Safari Check', 'Full Pre-Deploy Audit'],
    samplePrompt: 'Audit my scroll-animated pricing cards for GPU compositing, prefers-reduced-motion, and keyboard Tab focus.',
  },

  // =========================================================================
  // 2. CREATE ADS, MOTION & CODE FASTER (8)
  // =========================================================================
  {
    id: 'easing_translator',
    goal: 'create',
    title: 'Interactive Easing & Physics Translator',
    shortDesc: 'Describe any motion feel in plain English and get a LIVE animated preview + exact Resolve/AE % + CSS/GSAP/Spring code.',
    badge: 'Live Preview',
    icon: Sliders,
    inputLabel: 'Describe the motion feel you want in plain English',
    inputPlaceholder: 'Example: Luxury Swiss watch glide that snaps in fast and settles smoothly with zero bounce.',
    options: ['Luxury Editorial Glide', 'Snappy Paid-Ad Pop', 'Tactile Spring Button', 'Fast Whip Exit'],
    samplePrompt: 'Apple keynote style headline entrance: explosive fast launch, silky magnetic settle, zero cartoon bounce.',
  },
  {
    id: 'competitor_ad_spy',
    goal: 'create',
    title: 'Competitor Ad Spy & Reverse-Engineer',
    shortDesc: 'Upload a screenshot or describe a winning ad from Meta Ad Library to extract its exact hook formula and beat it.',
    badge: 'Ad Teardown',
    icon: Search,
    acceptsImage: true,
    inputLabel: 'Upload a competitor ad frame or describe what the ad does in seconds 0-15',
    inputPlaceholder: 'Example: Skincare brand opens with a split-screen before/after and huge yellow captions.',
    options: ['DTC Ecommerce Ad', 'SaaS / AI App Ad', 'UGC Creator Mashup', 'Static-to-Motion Upgrade'],
    samplePrompt: 'Reverse-engineer a minimalist coffee brand static ad and give me a 15-second animated motion upgrade blueprint for my portfolio.',
  },
  {
    id: 'ad_storyboard',
    goal: 'create',
    title: 'Paid-Ad Hook, Script & Storyboard Studio',
    shortDesc: 'Generate 3 scroll-stopping 15s ad concepts + 1-click visual Storyboard Frame renders.',
    badge: 'Storyboards',
    icon: Clapperboard,
    inputLabel: 'Product, brand, or portfolio spec concept',
    inputPlaceholder: 'Example: Ergonomic wireless mouse ($79) for remote creatives.',
    options: ['DTC Physical Product', 'AI / SaaS App Launch', 'Fitness / Beverage Brand', 'Spec Portfolio Upgrade'],
    samplePrompt: 'Ergonomic 54g wireless mouse for remote designers and developers who work 8 hours a day.',
  },
  {
    id: 'voiceover_sfx',
    goal: 'create',
    title: 'Commercial Voiceover & SFX Cue Studio',
    shortDesc: 'Write punchy 15s/30s ad scripts, listen & download neural voiceover audio, and get a -14 LUFS SFX cue sheet.',
    badge: 'Voice + SFX',
    icon: Volume2,
    inputLabel: 'What is the ad or video promoting?',
    inputPlaceholder: 'Example: 15-second launch video for a sleek AI focus timer app.',
    options: ['15s Paid Social Ad', '30s SaaS Product Launch', '45s Showreel Intro', 'UGC Hook Variations'],
    samplePrompt: '15-second vertical ad for a sleek desktop focus timer built for creative teams.',
  },
  {
    id: 'art_direction',
    goal: 'create',
    title: 'Art Direction & Motion System Generator',
    shortDesc: 'Generate a complete agency brand kit: 5 copyable hex swatches, font pairings, and motion curve rules.',
    badge: 'Brand Kit',
    icon: Palette,
    inputLabel: 'Brand name, niche, and visual vibe',
    inputPlaceholder: 'Example: Obsidian luxury audio brand, moody lighting, editorial typography.',
    options: ['Luxury Minimalist', 'High-Energy DTC Ad', 'Dark SaaS / AI Tech', 'Playful Consumer App'],
    samplePrompt: 'High-craft dark obsidian studio audio brand targeting film editors and music producers.',
  },
  {
    id: 'showreel_planner',
    goal: 'create',
    title: 'Showreel Cut & Music Sync Planner',
    shortDesc: 'Sequence your projects into an unstoppable 45-second hiring-manager reel with exact BPM cut beats.',
    badge: 'Reel Pacing',
    icon: Sparkles,
    inputLabel: 'List your current projects/clips and your target track BPM',
    inputPlaceholder: 'Example: 1) Cold-brew 9:16 ad, 2) SaaS 60fps UI launch, 3) Rive toggle, 4) Logo loop. 122 BPM track.',
    options: ['45s Motion & Ad Reel', '30s Fast Agency Reel', 'Creative Dev Clip Reel'],
    samplePrompt: '1) Cold-brew 9:16 ad, 2) SaaS 60fps dashboard launch, 3) Interactive Rive toggle, 4) Before/After ad upgrade, 5) Brand logo loop. 122 BPM.',
  },
  {
    id: 'motion_code_gen',
    goal: 'create',
    title: 'GSAP / Motion / Three.js Code Generator',
    shortDesc: 'Describe any interactive web effect in plain English and get clean, 60fps React + TypeScript code.',
    badge: 'Code Gen',
    icon: Code2,
    inputLabel: 'Describe the web animation or 3D interaction you want to build',
    inputPlaceholder: 'Example: 3-column feature grid that staggers upward on scroll with GSAP and cleans up cleanly in React.',
    options: ['GSAP ScrollTrigger', 'Framer Motion Spring', 'React Three Fiber 3D', 'Pure CSS Micro-UI'],
    samplePrompt: 'Build a magnetic hover CTA button with smooth damped cursor follow and automatic prefers-reduced-motion fallback.',
  },
  {
    id: 'readme_polish',
    goal: 'create',
    title: 'GitHub README & Live Demo Polish Generator',
    shortDesc: 'Turn raw project notes into a crisp, recruiter-ready GitHub README.md with live link and architecture bullets.',
    badge: 'GitHub Pro',
    icon: FileCode2,
    inputLabel: 'Describe your project, tech stack, and live Vercel URL',
    inputPlaceholder: 'Example: Interactive 3D headphone launch page using React, TypeScript, R3F, and GSAP.',
    options: ['Flagship Portfolio Site', 'Interactive UI Lab', 'API Frontend App', '3D / WebGL Experience'],
    samplePrompt: 'Built an interactive 8-widget micro-interaction lab in React, TypeScript, Tailwind, and Framer Motion with 98 Lighthouse score.',
  },

  // =========================================================================
  // 3. PORTFOLIO & AGENCY PRACTICE (7)
  // =========================================================================
  {
    id: 'case_study_exporter',
    goal: 'practice',
    title: '1-Click Portfolio Case Study HTML Exporter',
    shortDesc: 'Generate and download a complete, responsive standalone `.html` case study page ready to drop straight onto Vercel.',
    badge: 'HTML Export',
    icon: Download,
    inputLabel: 'Project title, your role, tools used, and what you built',
    inputPlaceholder: 'Example: Aura Cold Brew 9:16 Paid Social Ad Pack. Built in Figma + DaVinci Resolve + Rive.',
    secondaryLabel: 'Key results, specs, or behind-the-scenes details (optional)',
    secondaryPlaceholder: '3 hook variations, 9:16 + 4:5 exports, -14 LUFS mix, custom 85% snap-in curves.',
    options: ['Motion & Paid-Ad Case Study', 'Creative Dev Case Study', 'Before/After Upgrade Page'],
    samplePrompt: 'Aura Cold Brew 9:16 + 4:5 Paid Ad Pack: Designed 3 modular hooks, custom 85% speed-graph reveals, and -14 LUFS sound mix.',
  },
  {
    id: 'eye_trainer_game',
    goal: 'practice',
    title: 'Daily Pro vs. Amateur Visual Eye-Trainer',
    shortDesc: 'Train senior design & engineering taste in 2 minutes a day with interactive A/B craft challenges.',
    badge: 'Daily Quiz',
    icon: Award,
    inputLabel: 'Pick a focus area for today’s 4-round taste challenge',
    inputPlaceholder: 'Example: Paid-ad hooks, easing curves, typography hierarchy, or React 60fps polish.',
    options: ['Mixed Pro Taste', 'Motion & Paid-Ad Hooks', 'Typography & Layout', 'Creative Dev 60fps & UI'],
    samplePrompt: 'Give me 4 tough Pro vs. Amateur craft challenges that hiring managers actually care about.',
  },
  {
    id: 'agency_brief_gen',
    goal: 'practice',
    title: 'Fake-Agency Ticket & Client Brief Generator',
    shortDesc: 'Generate realistic Jira/Linear agency briefs with real specs, deadlines, and tricky client notes to build portfolio heat.',
    badge: 'Real Briefs',
    icon: ClipboardCheck,
    inputLabel: 'What industry or project type do you want a client brief for?',
    inputPlaceholder: 'Example: DTC energy drink paid-ad pack, or AI startup interactive pricing hero.',
    options: ['Paid Social Ad Sprint', 'SaaS Product Launch', 'Interactive UI Widget', 'Brand Identity Reveal'],
    samplePrompt: 'Generate a realistic remote agency ticket for a modern DTC coffee brand launching a 9:16 + 4:5 paid social campaign.',
  },
  {
    id: 'async_remote_sim',
    goal: 'practice',
    title: 'Async Remote-Team Simulator (Slack & Loom)',
    shortDesc: 'Practice handling messy Slack feedback, Figma handoffs, and crisp async status updates like a seasoned remote hire.',
    badge: 'Remote Pro',
    icon: MessageSquare,
    inputLabel: 'Paste a tricky Slack/client message (or ask for a realistic scenario to practice)',
    inputPlaceholder: 'Example: Client says "Can we make the logo 3x bigger and add 20 more words to the 3-second hook?"',
    options: ['Handle Scope Creep', 'Daily Async Update', 'Figma Dev Handoff', '60s Loom Review'],
    samplePrompt: 'Simulate a busy remote Creative Director pinging me on Slack with vague feedback ("it feels flat, fix by 4pm") and coach my reply.',
  },
  {
    id: 'takehome_sim',
    goal: 'practice',
    title: 'Timed 90-Min Take-Home Test Simulator',
    shortDesc: 'Generate a realistic hiring take-home test OR submit your finished work/screenshot for strict hiring-panel grading.',
    badge: 'Hire Test',
    icon: Zap,
    acceptsImage: true,
    inputLabel: 'Ask for a new 90-min test brief OR paste/upload your test submission for grading',
    inputPlaceholder: 'Example: Give me a 90-minute remote Junior Motion Designer paid-ad test brief.',
    options: ['Generate 90-Min Brief', 'Grade My Submission'],
    samplePrompt: 'Generate a realistic 90-minute remote hiring take-home test with clear constraints and a 100-point rubric.',
  },
  {
    id: 'cd_revisions',
    goal: 'practice',
    title: 'Picky Creative Director Revision Simulator',
    shortDesc: 'Practice receiving sharp agency revision notes on your work and replying cleanly without getting defensive.',
    badge: 'CD Critique',
    icon: Flame,
    acceptsImage: true,
    inputLabel: 'Describe your current draft (or upload a frame) for realistic agency revision notes',
    inputPlaceholder: 'Example: 20s SaaS feature ad with 4 animated cards and dark purple background.',
    options: ['Strict Agency CD', 'Startup Founder', 'Performance Media Buyer'],
    samplePrompt: 'Give me 3 tough, realistic Creative Director revision notes on my 15s product launch video and show me how to respond on Slack.',
  },
  {
    id: 'deep_lesson_explainer',
    goal: 'practice',
    title: 'Infinite Deep-Dive Lesson Explainer',
    shortDesc: 'Confused by any concept? Get a zero-jargon plain-English explanation, everyday analogy, and 15-min custom drill.',
    badge: 'Zero-to-Pro',
    icon: BookOpen,
    inputLabel: 'What concept, tool panel, or code pattern feels confusing right now?',
    inputPlaceholder: 'Example: I still do not understand Speed Graph vs Value Graph, or React useEffect cleanup.',
    options: ['Explain Like I Am 12', 'Real-World Analogy', '15-Min Custom Drill', 'Software Click Steps'],
    samplePrompt: 'Explain Speed Graph vs. Value Graph from absolute zero with an everyday analogy and a 10-minute practice drill.',
  },

  // =========================================================================
  // 4. GET HIRED: REMOTE & HYBRID (8)
  // =========================================================================
  {
    id: 'ats_scanner',
    goal: 'hired',
    title: 'Resume ATS Keyword Scanner (0-100)',
    shortDesc: 'Paste any job post + your resume text to get an exact 0-100 ATS match score, missing keyword pills, and rewritten bullets.',
    badge: 'ATS Match',
    icon: FileText,
    inputLabel: 'Paste the Target Job Description',
    inputPlaceholder: 'Paste the full job requirements here...',
    secondaryLabel: 'Paste your current resume bullets / skills',
    secondaryPlaceholder: 'Motion & Paid-Ad Designer, Figma, DaVinci Resolve, Rive, 9:16 social ads...',
    options: ['Remote-First Role', 'Hybrid Role', 'In-Person Backup'],
    samplePrompt: 'Junior Motion Designer (Remote US): Must build 9:16 TikTok/Reels paid ads, iterate fast on hooks, know Figma, After Effects/Resolve, and basic sound design.',
  },
  {
    id: 'recruiter_redflag',
    goal: 'hired',
    title: 'Recruiter BS & Junior Red-Flag Detector',
    shortDesc: 'Paste a job post, DM, or unpaid spec-test ask to catch scam signals, free-labor traps, or ghost jobs instantly.',
    badge: 'Scam Shield',
    icon: ShieldAlert,
    inputLabel: 'Paste the job description, recruiter DM, or unpaid test request',
    inputPlaceholder: 'Example: "Before an interview, please design and animate 3 full custom ads for our live client by tomorrow."',
    options: ['Check Job Post', 'Check Unpaid Test', 'Check Recruiter DM', 'Check Offer Terms'],
    samplePrompt: 'An agency emailed asking for 4 full 30-second animated ads for their real client unpaid before even doing a 15-minute intro call. Is this normal and how do I reply?',
  },
  {
    id: 'job_tailor',
    goal: 'hired',
    title: 'Job-Post Tailor Engine (Resume + Cover + DM)',
    shortDesc: 'Paste any job listing to generate tailored resume bullets, a crisp 5-sentence cover note, and a recruiter DM.',
    badge: '1-Click Apply',
    icon: Briefcase,
    inputLabel: 'Paste the Job Description',
    inputPlaceholder: 'Paste the target role title, company, and requirements...',
    options: ['Remote-First', 'Hybrid-Second', 'In-Person-Last'],
    samplePrompt: 'Remote Junior Performance Motion Designer at a fast-growing DTC creative agency. Focus on 9:16 TikTok/Meta hooks, Figma, and fast turnarounds.',
  },
  {
    id: 'portfolio_audit',
    goal: 'hired',
    title: 'Portfolio & GitHub Hiring-Manager Audit',
    shortDesc: 'Simulate a busy hiring manager spending 15 seconds on your portfolio and get exact headline + project-order fixes.',
    badge: '15s Audit',
    icon: Activity,
    acceptsImage: true,
    inputLabel: 'Paste your portfolio headline, project list, or upload a screenshot',
    inputPlaceholder: 'Example: Headline says "Hi I am Alex, a passionate creative." 5 projects listed oldest first.',
    options: ['Motion Portfolio', 'Creative Dev Portfolio', 'Hybrid Portfolio'],
    samplePrompt: 'Audit my 1-page motion portfolio: Showreel at top, followed by 9:16 cold-brew ad, SaaS 60fps UI launch, Rive interactive widget, and Before/After ad upgrade.',
  },
  {
    id: 'story_builder',
    goal: 'hired',
    title: 'Animation-Degree-to-Modern-Hire Story Builder',
    shortDesc: 'Turn an older animation degree and zero prior W-2 titles into an unforgettable hiring advantage for interviews & LinkedIn.',
    badge: 'Your Story',
    icon: Wand2,
    inputLabel: 'Any personal details or target role notes you want woven in',
    inputPlaceholder: 'Example: Targeting remote US DTC agencies and AI startups; love clean timing and visual craft.',
    options: ['30s Spoken Pitch', 'Gap / Zero-W2 Answer', 'LinkedIn About', 'Full Story Pack'],
    samplePrompt: 'Build my 30-second pitch, zero-prior-title answer, and LinkedIn About turning my animation degree + modern portfolio proof into a strength.',
  },
  {
    id: 'outreach_salary',
    goal: 'hired',
    title: 'Loom Pitch, Cold Outreach & Salary Coach',
    shortDesc: 'Generate 60s Loom pitch scripts, warm cold DMs with Day-3/7 follow-ups, and confident salary negotiation lines.',
    badge: 'Close Offers',
    icon: Mail,
    inputLabel: 'Target company, contact role (e.g. Creative Director), or offer details',
    inputPlaceholder: 'Example: Reaching out to Creative Director at a remote DTC agency with a 10-second spec hook.',
    options: ['Spec-Hook Cold DM', '60s Loom Walkthrough', 'Follow-Up Sequence', 'Salary Negotiation'],
    samplePrompt: 'Write a 4-line cold email + 60-second Loom script pitching a 10-second animated ad upgrade to a remote DTC agency Creative Director.',
  },
  {
    id: 'proof_of_work_post',
    goal: 'hired',
    title: 'Proof-of-Work LinkedIn & X Post Generator',
    shortDesc: 'Turn any finished clip, micro-interaction, or lesson build into high-signal posts that attract inbound recruiters.',
    badge: 'Inbound Leads',
    icon: Sparkles,
    inputLabel: 'Describe the clip, animation, or UI widget you just built',
    inputPlaceholder: 'Example: Built a 10-second Before & After upgrade of a boring static coffee ad in Figma + Resolve.',
    options: ['Before & After Upgrade', '60fps UI Micro-Widget', 'Showreel Launch', 'Weekly Progress Clip'],
    samplePrompt: 'Just turned a cluttered static headphone ad into a 10-second 9:16 motion upgrade with custom 85% snap-in easing and -14 LUFS sound design.',
  },
  {
    id: 'adaptive_plan',
    goal: 'hired',
    title: 'Adaptive Weak-Spot Coach & 60-Min Daily Plan',
    shortDesc: 'Get a focused, minute-by-minute 60-minute daily plan attacking the exact gaps holding your readiness below 100.',
    badge: 'Daily Plan',
    icon: RefreshCw,
    inputLabel: 'How much time do you have today and what feels hardest right now?',
    inputPlaceholder: 'Example: 60 minutes tonight; easing graphs still feel tricky and I need to finish Deliverable 2.',
    options: ['60-Min Focused Sprint', '30-Min Quick Win', '2-Hour Weekend Deep Build'],
    samplePrompt: 'Give me a sharp 60-minute daily training schedule based on my current track progress to push my readiness score toward 100.',
  },
];

async function extractVideoKeyframes(file: File): Promise<string[]> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.src = url;
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';

    const frames: string[] = [];
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    video.onloadedmetadata = async () => {
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 6;
      const stamps = [0.2, Math.min(2.2, dur * 0.25), dur * 0.55, Math.max(0.5, dur - 0.5)];
      const scale = Math.min(1, 720 / Math.max(video.videoWidth || 720, 1));
      canvas.width = Math.max(320, Math.round((video.videoWidth || 720) * scale));
      canvas.height = Math.max(180, Math.round((video.videoHeight || 405) * scale));

      for (const t of stamps) {
        await new Promise<void>((resSeek) => {
          const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked);
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              frames.push(canvas.toDataURL('image/jpeg', 0.78));
            }
            resSeek();
          };
          video.addEventListener('seeked', onSeeked);
          try {
            video.currentTime = Math.min(Math.max(0, t), Math.max(0, dur - 0.05));
          } catch {
            resSeek();
          }
        });
      }
      URL.revokeObjectURL(url);
      resolve(frames);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      resolve([]);
    };
  });
}

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const AIArsenalStudio: React.FC<AIArsenalStudioProps> = ({
  activeModule,
  progress,
  candidateScore,
  onStartLiveInterview,
}) => {
  const [activeGoal, setActiveGoal] = useState<CopilotGoal>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedToolId, setSelectedToolId] = useState<string>(
    activeModule === 'motion' ? 'screen_copilot' : 'easing_translator'
  );

  const [userInput, setUserInput] = useState('');
  const [secondaryInput, setSecondaryInput] = useState('');
  const [optionValue, setOptionValue] = useState('');
  const [attachedImages, setAttachedImages] = useState<string[]>([]);
  const [uploadNote, setUploadNote] = useState('');
  const [isCapturingScreen, setIsCapturingScreen] = useState(false);

  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<ArsenalToolResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Storyboard image generation state
  const [storyboardImages, setStoryboardImages] = useState<Record<number, string>>({});
  const [loadingFrameIdx, setLoadingFrameIdx] = useState<number | null>(null);

  // Voiceover audio state
  const [voLoading, setVoLoading] = useState(false);
  const [voAudioUrl, setVoAudioUrl] = useState<string | null>(null);
  const voAudioRef = useRef<HTMLAudioElement | null>(null);

  const stopVoAudio = () => {
    if (voAudioRef.current) {
      try {
        voAudioRef.current.pause();
        voAudioRef.current.currentTime = 0;
      } catch {
        // ignore
      }
      voAudioRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopVoAudio();
    };
  }, []);

  // Interactive Easing Preview animation state
  const [easingPreviewRun, setEasingPreviewRun] = useState(false);

  // Interactive Eye-Trainer Game quiz answers
  const [eyeAnswers, setEyeAnswers] = useState<Record<number, 'A' | 'B'>>({});



  const selectedTool = useMemo(
    () => COPILOT_TOOLS.find((t) => t.id === selectedToolId) || COPILOT_TOOLS[0],
    [selectedToolId]
  );

  const filteredTools = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return COPILOT_TOOLS.filter((t) => {
      if (activeGoal !== 'all' && t.goal !== activeGoal) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.shortDesc.toLowerCase().includes(q) ||
        t.badge.toLowerCase().includes(q)
      );
    });
  }, [activeGoal, searchTerm]);

  const counts = useMemo(
    () => ({
      all: COPILOT_TOOLS.length,
      watch_fix: COPILOT_TOOLS.filter((t) => t.goal === 'watch_fix').length,
      create: COPILOT_TOOLS.filter((t) => t.goal === 'create').length,
      practice: COPILOT_TOOLS.filter((t) => t.goal === 'practice').length,
      hired: COPILOT_TOOLS.filter((t) => t.goal === 'hired').length,
    }),
    []
  );

  const handleSelectTool = (tool: CopilotToolDef) => {
    stopVoAudio();
    setSelectedToolId(tool.id);
    setResult(null);
    setErrorMsg('');
    setAttachedImages([]);
    setUploadNote('');
    setStoryboardImages({});
    setVoAudioUrl(null);
    setEyeAnswers({});
    setEasingPreviewRun(false);
    setOptionValue(tool.options?.[0] || '');
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    if (file.type.startsWith('video/')) {
      setUploadNote('Extracting 4 key video frames...');
      const frames = await extractVideoKeyframes(file);
      if (frames.length) {
        setAttachedImages(frames);
        setUploadNote(`Extracted ${frames.length} keyframes from ${file.name}`);
      } else {
        setUploadNote('Could not decode video frames. Try uploading a PNG/JPG frame instead.');
      }
    } else if (file.type.startsWith('image/')) {
      const dataUrl = await readImageAsDataUrl(file);
      setAttachedImages((prev) => [...prev.slice(0, 3), dataUrl]);
      setUploadNote(`Attached ${file.name}`);
    }
    e.target.value = '';
  };

  const handleCaptureLiveScreen = async () => {
    setErrorMsg('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      setErrorMsg('Screen capture is not supported in this browser window. Upload a screenshot instead.');
      return;
    }
    setIsCapturingScreen(true);
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 10 },
        audio: false,
      });
      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      await video.play();
      await new Promise((r) => setTimeout(r, 250));
      const canvas = document.createElement('canvas');
      const w = video.videoWidth || 1280;
      const h = video.videoHeight || 720;
      const scale = Math.min(1, 1280 / Math.max(w, 1));
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const snap = canvas.toDataURL('image/jpeg', 0.85);
        setAttachedImages([snap]);
        setUploadNote('Captured live window screenshot. Click Run AI Copilot to inspect!');
      }
      stream.getTracks().forEach((tr) => tr.stop());
    } catch {
      setErrorMsg('Screen capture was cancelled or blocked. You can also upload any screenshot below.');
    } finally {
      setIsCapturingScreen(false);
    }
  };

  const handleRunTool = async (overrideInput?: string) => {
    const promptText = (overrideInput ?? userInput).trim() || selectedTool.samplePrompt;
    if (!userInput.trim() && !overrideInput) {
      setUserInput(selectedTool.samplePrompt);
    }
    setIsRunning(true);
    setErrorMsg('');
    setResult(null);
    setStoryboardImages({});
    setVoAudioUrl(null);
    setEyeAnswers({});
    setEasingPreviewRun(false);

    const extraContext =
      selectedTool.id === 'adaptive_plan'
        ? `Candidate Readiness Score: ${candidateScore}/100. Completed Lessons: ${progress.completedLessonIds.length}. Graded Submissions: ${progress.gradeReports.length}. Job Applications: ${progress.jobApplications.length}. ${secondaryInput}`
        : secondaryInput;

    try {
      const res = await runArsenalTool({
        tool_id: selectedTool.id,
        module: activeModule,
        user_input: promptText,
        secondary_input: extraContext,
        option_value: optionValue || selectedTool.options?.[0] || '',
        images_base64:
          selectedTool.acceptsImage ||
          selectedTool.acceptsVideo ||
          selectedTool.supportsScreenCapture
            ? attachedImages
            : [],
      });
      setResult(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not run AI Copilot.');
    } finally {
      setIsRunning(false);
    }
  };

  const handleRenderStoryboardFrame = async (idx: number, prompt: string, label: string) => {
    setLoadingFrameIdx(idx);
    setErrorMsg('');
    try {
      const res = await generateStoryboardImage({ prompt, frame_label: label });
      if (res.ok && res.image_data_url) {
        setStoryboardImages((prev) => ({ ...prev, [idx]: res.image_data_url }));
      } else {
        setErrorMsg('Could not render storyboard frame. Please try again.');
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Storyboard image generation failed.'
      );
    } finally {
      setLoadingFrameIdx(null);
    }
  };

  const handleSynthesizeVoiceover = async (scriptText: string) => {
    stopVoAudio();
    neuralVoice.stop();
    setVoLoading(true);
    setErrorMsg('');
    try {
      const res = await synthesizeCloudVoice({ text: scriptText, voice: 'narrator_anime_girl' });
      if (res.ok && res.audio_base64 && res.mime_type) {
        const dataUrl = `data:${res.mime_type};base64,${res.audio_base64}`;
        setVoAudioUrl(dataUrl);
        const audio = new Audio(dataUrl);
        voAudioRef.current = audio;
        audio.play().catch(() => {});
      } else {
        setErrorMsg('Voiceover synthesis did not return audio. Check your connection and retry.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Voiceover synthesis failed.');
    } finally {
      setVoLoading(false);
    }
  };

  const handleDownloadCaseStudyHtml = (htmlCode: string) => {
    const blob = new Blob([htmlCode], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio-case-study-${Date.now()}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };



  const goalTabs: Array<{ id: CopilotGoal; label: string; count: number }> = [
    { id: 'all', label: 'All Copilots', count: counts.all },
    { id: 'watch_fix', label: 'Watch & Fix My Work', count: counts.watch_fix },
    { id: 'create', label: 'Create Ads, Motion & Code', count: counts.create },
    { id: 'practice', label: 'Portfolio & Agency Practice', count: counts.practice },
    { id: 'hired', label: 'Get Hired: Remote & Hybrid', count: counts.hired },
  ];

  const eyeScore = useMemo(() => {
    if (!result?.eye_trainer_questions?.length) return 0;
    return result.eye_trainer_questions.filter((q, idx) => eyeAnswers[idx] === q.pro_choice).length;
  }, [result, eyeAnswers]);

  return (
    <div className="space-y-5">
      {/* HEADER BANNER */}
      <div className="lux-card rounded-2xl bg-[#42315E] border-2 border-[#E8C87E]/85 p-5 sm:p-6 shadow-deck space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Copilots · 30 Practical Studio Tools</span>
            </div>
            <h2 className="text-[1.35rem] font-display font-bold text-ink tracking-tight">
              Pick What You Need Help With Right Now
            </h2>
            <p className="text-[0.84375rem] text-ink-secondary max-w-2xl leading-relaxed">
              Every tool below solves a real bottleneck between starting from zero and landing a remote or hybrid offer: live screen critique, easing math, ad storyboards, case-study HTML export, ATS resume scanning, and daily taste training.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">

            <button
              type="button"
              onClick={onStartLiveInterview}
              className="champagne-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[0.78125rem] font-semibold"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Live AI Voice Interview</span>
            </button>
          </div>
        </div>

        {/* GOAL TABS + SEARCH */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E8C87E]/38">
          <div className="flex flex-1 flex-wrap gap-1.5 min-w-[280px]">
            {goalTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveGoal(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-[0.75rem] font-semibold border-2 transition-all ${
                  activeGoal === tab.id
                    ? 'bg-[#8B5CF6]/15 text-[#C4B5FD] border-[#8B5CF6]/55'
                    : 'bg-[#4A3866] text-ink-secondary border-[#E8C87E]/85 hover:text-ink'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          <div className="relative flex-1 min-w-[220px] max-w-[420px]">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search 30 copilots..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 text-[0.78125rem] text-ink placeholder:text-ink-muted focus:outline-none focus:border-[#8B5CF6]"
            />
          </div>
        </div>
      </div>

      {/* MAIN 2-COLUMN WORKBENCH */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT TOOL PICKER */}
        <div className="xl:col-span-5 space-y-2 max-h-[760px] overflow-y-auto pr-1">
          {filteredTools.map((tool) => {
            const Icon = tool.icon;
            const active = tool.id === selectedTool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => handleSelectTool(tool)}
                className={`pouch-cell w-full text-left p-3.5 rounded-xl border-2 transition-all flex items-start gap-3 ${
                  active
                    ? 'bg-[#8B5CF6]/15 border-[#8B5CF6]/55 shadow-sm'
                    : 'bg-[#42315E] border-[#E8C87E]/85 hover:border-[#8B5CF6]/55'
                }`}
              >
                <div
                  className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                    active
                      ? 'bg-[#8B5CF6]/25 text-[#C4B5FD]'
                      : 'bg-[#2E2247] text-[#C4B5FD]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-col items-start gap-1.5">
                    <span className="text-[0.84375rem] font-bold text-ink leading-snug">
                      {tool.title}
                    </span>
                    <span className="font-mono text-[0.625rem] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#2E2247] border-2 border-[#E8C87E]/85 text-[#C4B5FD] shrink-0">
                      {tool.badge}
                    </span>
                  </div>
                  <p className="text-[0.75rem] text-ink-secondary leading-snug">
                    {tool.shortDesc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* RIGHT ACTIVE COPILOT WORKSPACE */}
        <div className="xl:col-span-7 space-y-4">
          <div className="lux-card rounded-2xl bg-[#42315E] border-2 border-[#E8C87E]/85 p-5 space-y-4 shadow-deck">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#E8C87E]/38">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                  <selectedTool.icon className="w-3.5 h-3.5" />
                  <span>{selectedTool.badge}</span>
                </div>
                <h3 className="text-[1.125rem] font-display font-bold text-ink">
                  {selectedTool.title}
                </h3>
                <p className="text-[0.8125rem] text-ink-secondary">{selectedTool.shortDesc}</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setUserInput(selectedTool.samplePrompt);
                  handleRunTool(selectedTool.samplePrompt);
                }}
                className="text-[0.75rem] font-semibold px-3 py-1.5 rounded-xl bg-[#4A3866] border-2 border-[#8B5CF6]/55 text-[#C4B5FD] hover:bg-[#8B5CF6]/15 shrink-0"
              >
                Try Sample Instant Run
              </button>
            </div>

            {/* MODE OPTIONS */}
            {selectedTool.options && selectedTool.options.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedTool.options.map((opt) => {
                  const chosen = (optionValue || selectedTool.options?.[0]) === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setOptionValue(opt)}
                      className={`px-3 py-1 rounded-lg text-[0.75rem] font-semibold border-2 ${
                        chosen
                          ? 'bg-[#8B5CF6]/18 border-[#8B5CF6]/55 text-[#C4B5FD]'
                          : 'bg-[#4A3866] border-[#E8C87E]/85 text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}

            {/* SCREEN CAPTURE / FILE UPLOAD ZONE */}
            {(selectedTool.supportsScreenCapture ||
              selectedTool.acceptsImage ||
              selectedTool.acceptsVideo) && (
              <div className="p-3.5 rounded-xl bg-[#4A3866] border-2 border-dashed border-[#8B5CF6]/55 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {selectedTool.supportsScreenCapture && (
                    <button
                      type="button"
                      disabled={isCapturingScreen}
                      onClick={handleCaptureLiveScreen}
                      className="champagne-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[0.78125rem] font-semibold"
                    >
                      {isCapturingScreen ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Camera className="w-3.5 h-3.5" />
                      )}
                      <span>Capture Live App Window</span>
                    </button>
                  )}

                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E2247] border-2 border-[#E8C87E]/85 text-[0.78125rem] font-semibold text-ink cursor-pointer hover:border-[#8B5CF6]">
                    <Upload className="w-3.5 h-3.5 text-[#C4B5FD]" />
                    <span>
                      {selectedTool.acceptsVideo
                        ? 'Upload Video (MP4/MOV) or Image'
                        : 'Upload Screenshot / Frame'}
                    </span>
                    <input
                      type="file"
                      accept={selectedTool.acceptsVideo ? 'video/*,image/*' : 'image/*'}
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>

                  {attachedImages.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setAttachedImages([]);
                        setUploadNote('');
                      }}
                      className="text-[0.71875rem] font-semibold text-red-300 hover:underline ml-auto"
                    >
                      Clear ({attachedImages.length})
                    </button>
                  )}
                </div>

                {uploadNote && (
                  <div className="font-mono text-[0.71875rem] text-[#C4B5FD]">{uploadNote}</div>
                )}

                {attachedImages.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {attachedImages.map((src, i) => (
                      <img
                        key={i}
                        src={src}
                        alt={`Upload ${i + 1}`}
                        className="h-20 w-auto rounded-lg border-2 border-[#E8C87E]/85 object-cover"
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* PRIMARY INPUT */}
            <div className="space-y-1.5">
              <label className="block font-mono text-[0.71875rem] uppercase tracking-wider text-ink-muted font-semibold">
                {selectedTool.inputLabel}
              </label>
              <textarea
                rows={4}
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder={selectedTool.inputPlaceholder}
                className="w-full p-3.5 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 text-[0.84375rem] text-ink placeholder:text-ink-muted focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>

            {/* OPTIONAL SECONDARY INPUT */}
            {selectedTool.secondaryLabel && (
              <div className="space-y-1.5">
                <label className="block font-mono text-[0.71875rem] uppercase tracking-wider text-ink-muted font-semibold">
                  {selectedTool.secondaryLabel}
                </label>
                <textarea
                  rows={3}
                  value={secondaryInput}
                  onChange={(e) => setSecondaryInput(e.target.value)}
                  placeholder={selectedTool.secondaryPlaceholder}
                  className="w-full p-3 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 text-[0.8125rem] font-mono text-ink placeholder:text-ink-muted focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-[#4D2A24] border-2 border-red-500/40 text-[0.8125rem] text-red-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="button"
              disabled={isRunning}
              onClick={() => handleRunTool()}
              className="champagne-btn w-full py-2.5 px-4 rounded-xl text-[0.875rem] font-bold inline-flex items-center justify-center gap-2"
            >
              {isRunning ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Running {selectedTool.title}...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Run {selectedTool.title}</span>
                </>
              )}
            </button>
          </div>

          {/* ================================================================= */}
          {/* RICH OUTPUT PANEL                                                 */}
          {/* ================================================================= */}
          {result && (
            <div className="lux-card rounded-2xl bg-[#42315E] border-2 border-[#8B5CF6]/55 p-5 space-y-5 shadow-deck spring-enter">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#E8C87E]/40">
                <div className="space-y-1">
                  <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                    Result · {result.provider_used}
                  </div>
                  <h4 className="text-[1.125rem] font-display font-bold text-ink">
                    {result.headline}
                  </h4>
                  <p className="text-[0.84375rem] text-ink-secondary leading-relaxed">
                    {result.summary}
                  </p>
                </div>

                {typeof result.score === 'number' && (
                  <div className="px-3.5 py-2 rounded-xl bg-[#8B5CF6]/15 border-2 border-[#8B5CF6]/55 text-center shrink-0">
                    <div className="font-mono text-[0.625rem] uppercase tracking-wider text-[#C4B5FD]">
                      Score
                    </div>
                    <div className="font-display text-[1.35rem] font-bold text-[#C4B5FD]">
                      {Math.round(result.score)}/100
                    </div>
                  </div>
                )}
              </div>

              {/* 1. LIVE ANIMATED EASING PREVIEW WIDGET */}
              {result.easing_spec && (
                <div className="p-4 rounded-xl bg-[#4A3866] border-2 border-[#8B5CF6]/55 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                        Live Animated Motion Preview
                      </div>
                      <div className="text-[0.9375rem] font-bold text-ink">
                        {result.easing_spec.name} ({result.easing_spec.duration_ms}ms)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEasingPreviewRun((v) => !v)}
                      className="champagne-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[0.75rem] font-semibold"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Replay Curve</span>
                    </button>
                  </div>

                  <div className="relative h-14 rounded-xl bg-[#2A1745] border-2 border-[#8B5CF6]/55 overflow-hidden flex items-center px-3">
                    <div
                      style={{
                        transform: easingPreviewRun ? 'translateX(calc(100% + 180px))' : 'translateX(0px)',
                        transition: `transform ${result.easing_spec.duration_ms}ms cubic-bezier(${result.easing_spec.cubic_bezier})`,
                      }}
                      className="px-4 py-2 rounded-lg bg-[#8B5CF6] text-white font-mono text-[0.75rem] font-bold shadow-md"
                    >
                      HERO MOTION
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[0.75rem] font-mono">
                    <div className="p-2.5 rounded-lg bg-[#2E2247] border-2 border-[#E8C87E]/85">
                      <span className="text-ink-muted block text-[0.65625rem]">RESOLVE / AE SPEED GRAPH</span>
                      <span className="font-bold text-ink">{result.easing_spec.resolve_ae_influence}</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#2E2247] border-2 border-[#E8C87E]/85">
                      <span className="text-ink-muted block text-[0.65625rem]">CSS CUBIC-BEZIER</span>
                      <span className="font-bold text-ink">cubic-bezier({result.easing_spec.cubic_bezier})</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#2E2247] border-2 border-[#E8C87E]/85">
                      <span className="text-ink-muted block text-[0.65625rem]">GSAP EASE</span>
                      <span className="font-bold text-ink">{result.easing_spec.gsap_ease}</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#2E2247] border-2 border-[#E8C87E]/85">
                      <span className="text-ink-muted block text-[0.65625rem]">FRAMER SPRING</span>
                      <span className="font-bold text-ink">
                        stiffness: {result.easing_spec.spring_stiffness}, damping: {result.easing_spec.spring_damping}
                      </span>
                    </div>
                  </div>
                  <p className="text-[0.8125rem] text-ink-secondary">{result.easing_spec.feel_note}</p>
                </div>
              )}

              {/* 2. EYE-TRACKING HEATMAP PIN OVERLAY */}
              {result.heatmap_pins && result.heatmap_pins.length > 0 && (
                <div className="p-4 rounded-xl bg-[#4A3866] border-2 border-[#8B5CF6]/55 space-y-3">
                  <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                    Predicted 0-3s Eye Fixation Sequence
                  </div>
                  {attachedImages[0] && (
                    <div className="relative rounded-xl overflow-hidden border-2 border-[#E8C87E]/85">
                      <img
                        src={attachedImages[0]}
                        alt="Analyzed frame"
                        className="w-full h-auto block"
                      />
                      {result.heatmap_pins.map((pin, idx) => (
                        <div
                          key={idx}
                          style={{
                            left: `${Math.min(92, Math.max(8, pin.x_pct))}%`,
                            top: `${Math.min(92, Math.max(8, pin.y_pct))}%`,
                          }}
                          className="absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#8B5CF6] text-white font-mono text-[0.75rem] font-bold flex items-center justify-center ring-4 ring-[#8B5CF6]/35 shadow-lg"
                          title={`${pin.order}. ${pin.label}: ${pin.note}`}
                        >
                          {pin.order}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="space-y-1.5">
                    {result.heatmap_pins.map((pin, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#2E2247] border-2 border-[#E8C87E]/85 text-[0.8125rem]"
                      >
                        <span className="w-6 h-6 rounded-full bg-[#8B5CF6] text-white font-mono text-[0.71875rem] font-bold flex items-center justify-center shrink-0">
                          {pin.order}
                        </span>
                        <div>
                          <strong className="text-ink">{pin.label}:</strong>{' '}
                          <span className="text-ink-secondary">{pin.note}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. ATS MISSING KEYWORD PILLS */}
              {result.missing_keywords && result.missing_keywords.length > 0 && (
                <div className="p-4 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 space-y-2.5">
                  <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-amber-200 font-semibold">
                    Missing High-Value ATS Keywords to Weave Into Your Resume
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {result.missing_keywords.map((kw, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleCopy(kw, `kw-${i}`)}
                        className="px-2.5 py-1 rounded-lg bg-[#4D3D17] border-2 border-amber-700/40 text-[0.75rem] font-mono font-semibold text-ink hover:border-[#8B5CF6]"
                      >
                        {copiedKey === `kw-${i}` ? 'Copied!' : `+ ${kw}`}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. 1-CLICK PORTFOLIO CASE STUDY HTML DOWNLOAD */}
              {result.case_study_html && (
                <div className="p-4 rounded-xl bg-[#1F4A3A] border-2 border-emerald-600/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-emerald-200 font-bold">
                      Standalone Portfolio Case Study Ready
                    </div>
                    <p className="text-[0.8125rem] text-ink mt-0.5">
                      Download this complete responsive `.html` page and drag it straight into Vercel or open it in any browser.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadCaseStudyHtml(result.case_study_html!)}
                    className="champagne-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[0.8125rem] font-bold shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download .HTML Page</span>
                  </button>
                </div>
              )}

              {/* 5. INTERACTIVE VISUAL EYE-TRAINER QUIZ */}
              {result.eye_trainer_questions && result.eye_trainer_questions.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                      Interactive Craft Taste Challenge (Pick the Pro Choice)
                    </div>
                    <span className="font-mono text-[0.75rem] font-bold px-2.5 py-0.5 rounded-full champagne-pill">
                      Score: {eyeScore}/{result.eye_trainer_questions.length}
                    </span>
                  </div>
                  {result.eye_trainer_questions.map((q, idx) => {
                    const picked = eyeAnswers[idx];
                    const answered = Boolean(picked);
                    const right = picked === q.pro_choice;
                    return (
                      <div
                        key={idx}
                        className="p-4 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 space-y-2.5"
                      >
                        <div className="text-[0.875rem] font-bold text-ink">
                          Round {idx + 1}: {q.scenario}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {(['A', 'B'] as const).map((choice) => {
                            const text = choice === 'A' ? q.option_a : q.option_b;
                            let cls = 'bg-[#2E2247] border-[#E8C87E]/85 text-ink hover:border-[#8B5CF6]';
                            if (answered) {
                              if (choice === q.pro_choice) {
                                cls = 'bg-[#1F4A3A] border-emerald-600/55 text-ink font-semibold';
                              } else if (picked === choice) {
                                cls = 'bg-[#4D2A24] border-red-600/50 text-ink';
                              }
                            }
                            return (
                              <button
                                key={choice}
                                type="button"
                                onClick={() => setEyeAnswers((prev) => ({ ...prev, [idx]: choice }))}
                                className={`text-left p-3 rounded-xl border-2 text-[0.8125rem] leading-snug ${cls}`}
                              >
                                <span className="font-mono font-bold mr-1.5">Option {choice}:</span>
                                {text}
                              </button>
                            );
                          })}
                        </div>
                        {answered && (
                          <div
                            className={`p-2.5 rounded-lg text-[0.78125rem] ${
                              right
                                ? 'bg-[#1F4A3A] border-2 border-emerald-600/35 text-ink'
                                : 'bg-[#4D3D17] border-2 border-amber-600/35 text-ink'
                            }`}
                          >
                            <strong className="mr-1">{right ? 'Sharp eye!' : 'Pro insight:'}</strong>
                            {q.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 6. VOICEOVER PLAYER + SFX TABLE */}
              {result.voiceover_script && (
                <div className="p-4 rounded-xl bg-[#4A3866] border-2 border-[#8B5CF6]/55 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                      Commercial Voiceover Script (Neural Audio Ready)
                    </div>
                    <button
                      type="button"
                      disabled={voLoading}
                      onClick={() => handleSynthesizeVoiceover(result.voiceover_script!)}
                      className="champagne-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[0.75rem] font-semibold"
                    >
                      {voLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      <span>Generate &amp; Play Voiceover</span>
                    </button>
                  </div>
                  <p className="text-[0.875rem] text-ink leading-relaxed italic">
                    &ldquo;{result.voiceover_script}&rdquo;
                  </p>
                  {voAudioUrl && (
                    <div className="flex items-center gap-3">
                      <audio controls src={voAudioUrl} className="h-9 flex-1" />
                      <a
                        href={voAudioUrl}
                        download="commercial-voiceover.mp3"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2E2247] border-2 border-[#E8C87E]/85 text-[0.75rem] font-semibold text-ink"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </a>
                    </div>
                  )}
                </div>
              )}

              {result.sfx_cues && result.sfx_cues.length > 0 && (
                <div className="space-y-2">
                  <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted font-semibold">
                    SFX &amp; Sound Design Cue Sheet (-14 LUFS Target)
                  </div>
                  <div className="space-y-1.5">
                    {result.sfx_cues.map((cue, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-[#4A3866] border-2 border-[#E8C87E]/85 flex flex-wrap items-center gap-2 text-[0.8125rem]"
                      >
                        <span className="font-mono font-bold text-[#C4B5FD] px-2 py-0.5 rounded bg-[#2E2247]">
                          {cue.time}
                        </span>
                        <span className="font-semibold text-ink">{cue.sound}</span>
                        <span className="text-ink-secondary">({cue.purpose})</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 7. COLOR SWATCHES */}
              {result.swatches && result.swatches.length > 0 && (
                <div className="space-y-2">
                  <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted font-semibold">
                    Brand Color Swatches (Click Hex to Copy)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {result.swatches.map((sw, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleCopy(sw.hex, `sw-${idx}`)}
                        className="p-2.5 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 text-left space-y-1.5 hover:border-[#8B5CF6]"
                      >
                        <div
                          className="h-10 w-full rounded-lg border-2 border-[#E8C87E]/85"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <div className="font-mono text-[0.71875rem] font-bold text-ink">
                          {copiedKey === `sw-${idx}` ? 'Copied!' : sw.hex}
                        </div>
                        <div className="text-[0.6875rem] text-ink-secondary truncate">{sw.name}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 8. STORYBOARD FRAME RENDERERS */}
              {result.storyboard_prompts && result.storyboard_prompts.length > 0 && (
                <div className="space-y-2.5">
                  <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted font-semibold">
                    Visual Storyboard Frames (Click to Render)
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {result.storyboard_prompts.map((sp, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 space-y-2 flex flex-col justify-between"
                      >
                        <div className="space-y-1.5">
                          <div className="font-mono text-[0.6875rem] font-bold text-[#C4B5FD]">
                            {sp.frame_label}
                          </div>
                          {storyboardImages[idx] ? (
                            <img
                              src={storyboardImages[idx]}
                              alt={sp.frame_label}
                              className="w-full rounded-lg border-2 border-[#E8C87E]/85"
                            />
                          ) : (
                            <p className="text-[0.75rem] text-ink-secondary leading-snug">
                              {sp.prompt}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={loadingFrameIdx === idx}
                          onClick={() => handleRenderStoryboardFrame(idx, sp.prompt, sp.frame_label)}
                          className="w-full py-1.5 px-2.5 rounded-lg bg-[#8B5CF6]/15 border-2 border-[#8B5CF6]/55 text-[0.75rem] font-semibold text-[#C4B5FD] inline-flex items-center justify-center gap-1.5"
                        >
                          {loadingFrameIdx === idx ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <ImageIcon className="w-3.5 h-3.5" />
                          )}
                          <span>{storyboardImages[idx] ? 'Regenerate' : 'Render Frame'}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 9. ACTIONABLE SECTIONS */}
              {result.sections && result.sections.length > 0 && (
                <div className="space-y-3">
                  {result.sections.map((sec, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-[#4A3866] border-2 border-[#E8C87E]/85 space-y-2"
                    >
                      <div className="text-[0.875rem] font-bold text-ink">{sec.title}</div>
                      <ul className="space-y-1.5">
                        {sec.items.map((item, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2 text-[0.8125rem] text-ink-secondary leading-relaxed"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0 mt-1" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              {/* 10. COPY-PASTE SCRIPTS / BULLETS */}
              {result.copy_blocks && result.copy_blocks.length > 0 && (
                <div className="space-y-2.5">
                  {result.copy_blocks.map((cb, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-[#4A3866] border-2 border-[#8B5CF6]/55 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD] font-semibold">
                          {cb.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(cb.text, `cb-${idx}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2E2247] border-2 border-[#E8C87E]/85 text-[0.71875rem] font-semibold text-ink"
                        >
                          {copiedKey === `cb-${idx}` ? (
                            <Check className="w-3 h-3 text-emerald-300" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copiedKey === `cb-${idx}` ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <p className="text-[0.8125rem] text-ink leading-relaxed whitespace-pre-wrap">
                        {cb.text}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* 11. CODE BLOCK */}
              {result.code_block && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-ink-muted font-semibold">
                      Ready-to-Paste Production Code
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(result.code_block!, 'code-main')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2E2247] border-2 border-[#E8C87E]/85 text-[0.71875rem] font-semibold text-ink"
                    >
                      {copiedKey === 'code-main' ? (
                        <Check className="w-3 h-3 text-emerald-300" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedKey === 'code-main' ? 'Copied' : 'Copy Code'}</span>
                    </button>
                  </div>
                  <pre className="code-dark p-4 rounded-xl bg-[#2A1745] border-2 border-[#E8C87E]/85 font-mono text-[0.75rem] text-[#EDE9FE] overflow-x-auto leading-relaxed">
                    <code>{result.code_block}</code>
                  </pre>
                </div>
              )}

              {/* NEXT 5-MINUTE MOVE */}
              {result.next_move && (
                <div className="p-3.5 rounded-xl bg-[#8B5CF6]/12 border-2 border-[#8B5CF6]/55 flex items-start gap-2.5">
                  <Zap className="w-4 h-4 text-[#C4B5FD] shrink-0 mt-0.5" />
                  <div className="text-[0.8125rem] text-ink">
                    <strong className="text-[#C4B5FD] mr-1.5">Next 5-Minute Move:</strong>
                    {result.next_move}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
