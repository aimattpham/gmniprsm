import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        alabaster: {
          DEFAULT: '#42315E',
          canvas: '#342650',
          well: '#342650',
          subtle: '#624D82',
          raised: '#574374',
          hover: '#624D82',
        },
        champagne: {
          DEFAULT: '#C4B5FD',
          hover: '#E2D8F2',
          soft: 'rgba(139, 92, 246, 0.12)',
          border: 'rgba(232,200,126, 0.9)',
          glow: 'rgba(139, 92, 246, 0.25)',
        },
        gold: {
          DEFAULT: '#E8C87E',
          light: '#E8C87E',
          pale: '#FDE68A',
          deep: '#F0D49A',
        },
        prism: {
          violet: '#8B5CF6',
          amethyst: '#7C3AED',
          bright: '#6D28D9',
          indigo: '#6D28D9',
          mint: '#34D399',
        },
        ink: {
          DEFAULT: '#F7F1E5',
          secondary: '#E2D8F2',
          muted: '#C4B6DE',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'Sora', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains)', 'JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      letterSpacing: {
        display: '-0.025em',
        hud: '0.13em',
      },
      transitionTimingFunction: {
        spring: 'cubic-bezier(0.22, 1, 0.36, 1)',
        snappy: 'cubic-bezier(0.16, 1, 0.3, 1)',
        bouncy: 'cubic-bezier(0.34, 1.4, 0.64, 1)',
      },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(6px) scale(0.99)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 220ms cubic-bezier(0.22, 1, 0.36, 1) both',
      },
      borderRadius: {
        island: '1.5rem',
        deck: '1.25rem',
        well: '0.875rem',
      },
      boxShadow: {
        island:
          'inset 0 1px 0 rgba(255,255,255,0.28), inset 0 0 0 2px rgba(232,200,126,0.72), 0 24px 56px -20px rgba(10,5,20, 0.25)',
        'island-hover':
          'inset 0 1px 0 rgba(255,255,255,0.34), inset 0 0 0 2px rgba(232,200,126,0.8), 0 0 26px rgba(232,200,126,0.43), 0 20px 44px -20px rgba(10,5,20, 0.25)',
        deck: 'inset 0 1px 0 rgba(255,255,255,0.28), inset 0 0 0 2px rgba(232,200,126,0.72), 0 14px 36px -18px rgba(10,5,20, 0.21)',
        float: 'inset 0 1px 0 rgba(255,255,255,0.34), inset 0 0 0 2px rgba(232,200,126,0.78), 0 32px 72px -20px rgba(10,5,20, 0.25)',
        gold: 'inset 0 1px 0 rgba(255,255,255,0.34), 0 0 0 1px rgba(232,200,126,0.25), 0 0 18px rgba(232,200,126,0.36)',
        champagne: '0 0 0 3px rgba(139, 92, 246, 0.22), 0 10px 24px -8px rgba(109, 40, 217, 0.4)',
      },
    },
  },
  plugins: [],
};

export default config;
