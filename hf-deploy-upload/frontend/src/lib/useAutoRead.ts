import { useEffect, RefObject } from 'react';
import { neuralVoice } from './voicePlayer';

const CARD_SELECTOR = [
  '[data-autoread="true"]',
  '.studio-deck',
  '.lux-card',
  '.quest-scroll',
  '.tooltip-card',
  '.pouch-cell',
  '.hero-card',
  '[class*="rounded-xl"][class*="border-2"]',
  '[class*="rounded-2xl"][class*="border-2"]',
].join(', ');

const INTERACTIVE_CLICK_SELECTOR = [
  'button',
  'a',
  'input',
  'textarea',
  'select',
  'option',
  'label',
  'audio',
  'video',
  'iframe',
  '[role="button"]',
  '[role="option"]',
  '[contenteditable="true"]',
  '[data-no-autoread]',
].join(', ');

const IGNORED_HOVER_SELECTOR = 'input, textarea, select, pre, code';
const SKIP_TEXT_TAGS = new Set(['SVG', 'PATH', 'PRE', 'SCRIPT', 'STYLE', 'INPUT', 'TEXTAREA', 'SELECT', 'OPTION', 'AUDIO', 'VIDEO', 'IFRAME']);
const UTILITY_BUTTON_WORDS = /^(copy|copied|copied!|listen|expand|focus|clear|close|remove|delete|replay|stop|send|ask|try|add)$/i;

const BLOCK_TAGS = new Set([
  'DIV', 'P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'UL', 'OL', 'SECTION', 'ARTICLE', 'TR', 'TD', 'TH', 'BR',
]);

let lastHoveredCard: HTMLElement | null = null;

function isExcludedContainer(el: HTMLElement): boolean {
  const tag = el.tagName;
  if (tag === 'MAIN' || tag === 'HEADER' || tag === 'ASIDE' || tag === 'NAV' || tag === 'FORM' || tag === 'HTML' || tag === 'BODY') {
    return true;
  }
  if (el.hasAttribute('data-autoread-scope')) return true;
  if (el.hasAttribute('data-no-autoread')) return true;
  return false;
}

function findReadableCard(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  if (target.closest('[data-no-autoread]')) return null;

  const scope = target.closest('[data-autoread-scope]');
  if (!scope) return null;

  const explicit = target.closest('[data-autoread="true"]');
  if (explicit instanceof HTMLElement && scope.contains(explicit)) {
    return explicit;
  }

  let cur: Element | null = target;
  while (cur && cur !== scope) {
    if (cur instanceof HTMLElement && cur.matches(CARD_SELECTOR) && !isExcludedContainer(cur)) {
      // Skip tiny icon/toggle buttons unless explicitly marked data-autoread="true"
      if (cur.tagName === 'BUTTON' && (cur.innerText || '').trim().length < 24) {
        cur = cur.parentElement;
        continue;
      }
      // Skip giant wrapper panels that wrap multiple cards unless cursor is directly on its own header text
      const nestedCount = cur.querySelectorAll('.studio-deck, .lux-card, .pouch-cell, [data-autoread="true"]').length;
      if (nestedCount >= 4 && cur.getBoundingClientRect().height > 520) {
        return null;
      }
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

function normalizeSpokenText(raw: string): string {
  return raw
    .replace(/\u2192|->/g, ' to ')
    .replace(/[·•★✦♊]/g, '. ')
    .replace(/[\r\n]+/g, '. ')
    .replace(/\s*\.\s*\.\s*/g, '. ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractReadableText(el: HTMLElement): string {
  const custom = el.getAttribute('data-autoread-text');
  if (custom && custom.trim()) {
    return normalizeSpokenText(custom);
  }

  const parts: string[] = [];

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = node.textContent?.trim();
      if (txt) parts.push(txt);
      return;
    }
    if (!(node instanceof Element)) return;
    if (SKIP_TEXT_TAGS.has(node.tagName)) return;
    if (node.getAttribute('aria-hidden') === 'true') return;
    if (node.hasAttribute('data-autoread-skip')) return;
    if (node.tagName === 'BUTTON') {
      const btnTxt = (node.textContent || '').trim();
      // Skip small utility buttons (Copy, Listen, Expand) inside cards
      if (node !== el && (btnTxt.length <= 16 || UTILITY_BUTTON_WORDS.test(btnTxt))) {
        return;
      }
    }

    const isBlock = BLOCK_TAGS.has(node.tagName);
    if (isBlock && parts.length > 0 && !/[.!?:]$/.test(parts[parts.length - 1])) {
      parts.push('.');
    }
    for (let i = 0; i < node.childNodes.length; i += 1) {
      walk(node.childNodes[i]);
    }
    if (isBlock && parts.length > 0 && !/[.!?:]$/.test(parts[parts.length - 1])) {
      parts.push('.');
    }
  };

  walk(el);
  return normalizeSpokenText(parts.join(' '));
}

export function readFocusedOrActiveSection(mainEl: HTMLElement | null): void {
  if (!neuralVoice.getState().enabled) return;

  let target: HTMLElement | null = null;
  if (lastHoveredCard && document.body.contains(lastHoveredCard)) {
    target = lastHoveredCard;
  } else if (mainEl) {
    const activeEl = document.activeElement;
    if (activeEl instanceof HTMLElement && mainEl.contains(activeEl)) {
      target = findReadableCard(activeEl);
    }
    if (!target) {
      const candidates = mainEl.querySelectorAll<HTMLElement>(
        '[data-autoread="true"], .hero-card, .studio-deck, .lux-card, h1, h2'
      );
      for (const el of Array.from(candidates)) {
        if (isExcludedContainer(el)) continue;
        const txt = extractReadableText(el);
        if (txt.length >= 16) {
          target = el;
          break;
        }
      }
    }
  }

  if (target) {
    const text = extractReadableText(target);
    if (text) {
      void neuralVoice.speak(text, {
        voice: 'narrator_anime_girl',
        force: false,
        respectToggle: true,
        sourceEl: target,
      });
    }
  }
}

export function useGlobalAutoRead(mainRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    let hoverTimer: number | null = null;
    let currentHovered: HTMLElement | null = null;
    let highlightedEl: HTMLElement | null = null;
    let prevOutline = '';
    let prevOutlineOffset = '';
    let prevTransition = '';

    const clearHighlight = () => {
      if (!highlightedEl) return;
      highlightedEl.style.outline = prevOutline;
      highlightedEl.style.outlineOffset = prevOutlineOffset;
      highlightedEl.style.transition = prevTransition;
      highlightedEl = null;
    };

    const applyHighlight = (el: HTMLElement | null) => {
      if (el === highlightedEl) return;
      clearHighlight();
      if (!el || !document.body.contains(el)) return;
      prevOutline = el.style.outline;
      prevOutlineOffset = el.style.outlineOffset;
      prevTransition = el.style.transition;
      highlightedEl = el;
      el.style.outline = '2px solid rgba(196, 181, 253, 0.85)';
      el.style.outlineOffset = '2px';
    };

    const unsubscribeVoice = neuralVoice.subscribe((st) => {
      if ((st.isSpeaking || st.isLoading) && st.activeElement) {
        applyHighlight(st.activeElement);
      } else {
        clearHighlight();
      }
    });

    const cancelHover = () => {
      if (hoverTimer !== null) {
        window.clearTimeout(hoverTimer);
        hoverTimer = null;
      }
    };

    const onMouseOver = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target || target.closest(IGNORED_HOVER_SELECTOR)) {
        cancelHover();
        return;
      }
      const card = findReadableCard(target);
      if (!card) {
        cancelHover();
        currentHovered = null;
        return;
      }
      lastHoveredCard = card;
      if (!neuralVoice.getState().enabled) return;
      if (card === currentHovered) return;
      currentHovered = card;
      cancelHover();

      hoverTimer = window.setTimeout(() => {
        hoverTimer = null;
        if (!neuralVoice.getState().enabled) return;
        const text = extractReadableText(card);
        if (!text) return;
        const isExplicit = card.getAttribute('data-autoread') === 'true';
        if (!isExplicit && text.length < 24) return;
        void neuralVoice.speak(text, {
          voice: 'narrator_anime_girl',
          force: false,
          respectToggle: true,
          sourceEl: card,
        });
      }, 180);
    };

    const onMouseOut = (e: MouseEvent) => {
      const related = e.relatedTarget as Node | null;
      if (currentHovered && related && currentHovered.contains(related)) return;
      cancelHover();
      if (!related) {
        currentHovered = null;
      }
    };

    const onClick = (e: MouseEvent) => {
      if (!neuralVoice.getState().enabled) return;
      const target = e.target as Element | null;
      if (!target) return;
      // Never hijack interactive controls or text selection
      if (target.closest(INTERACTIVE_CLICK_SELECTOR)) return;
      const sel = window.getSelection();
      if (sel && sel.toString().trim().length > 0) return;

      const card = findReadableCard(target);
      if (!card) return;
      lastHoveredCard = card;
      cancelHover();

      const text = extractReadableText(card);
      if (!text || text.length < 8) return;
      void neuralVoice.speak(text, {
        voice: 'narrator_anime_girl',
        force: true,
        respectToggle: true,
        sourceEl: card,
      });
    };

    document.addEventListener('mouseover', onMouseOver, { passive: true });
    document.addEventListener('mouseout', onMouseOut, { passive: true });
    document.addEventListener('click', onClick);

    return () => {
      cancelHover();
      clearHighlight();
      unsubscribeVoice();
      document.removeEventListener('mouseover', onMouseOver);
      document.removeEventListener('mouseout', onMouseOut);
      document.removeEventListener('click', onClick);
      void mainRef;
    };
  }, [mainRef]);
}
