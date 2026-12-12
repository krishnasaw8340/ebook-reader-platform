import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';

export interface UseReaderControlsVisibilityOptions {
  scrollContainerRef: React.RefObject<HTMLElement | null>;
  /** Inactivity timeout before auto-hiding controls (default: 1000ms) */
  inactivityDelayMs?: number;
  /** Minimum accumulated scroll distance in px before fast scroll reveals controls (default: 40px) */
  minScrollDistance?: number;
  /** Minimum scroll velocity in px/ms to reveal controls on scroll (default: 0.5px/ms) */
  fastScrollVelocity?: number;
  /** Keep controls visible and pause auto-hide (e.g., locked state or open modal/drawer) */
  disabled?: boolean;
  /** Reset visibility to VISIBLE when this key changes (e.g., chapterId) */
  resetKey?: string | number;
}

export interface UseReaderControlsVisibilityResult {
  controlsVisible: boolean;
  showControls: () => void;
  hideControls: () => void;
  toggleControls: () => void;
  resetHideTimer: () => void;
}

export function useReaderControlsVisibility({
  scrollContainerRef,
  inactivityDelayMs = 1000,
  minScrollDistance = 40,
  fastScrollVelocity = 0.5,
  disabled = false,
  resetKey,
}: UseReaderControlsVisibilityOptions): UseReaderControlsVisibilityResult {
  const [controlsVisible, setControlsVisible] = useState(true);

  const visibleRef = useRef(true);
  const timerRef = useRef<number | null>(null);
  const lastScrollTopRef = useRef(0);
  const lastScrollTimeRef = useRef(0);
  const accumulatedDistanceRef = useRef(0);
  const lastDirectionRef = useRef<'up' | 'down' | null>(null);
  const lastMouseMoveRef = useRef(0);
  const lastMousePosRef = useRef<{ x: number; y: number } | null>(null);

  const clearHideTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const hideControls = useCallback(() => {
    if (disabled) return;
    clearHideTimer();
    visibleRef.current = false;
    setControlsVisible(false);
  }, [clearHideTimer, disabled]);

  const resetHideTimer = useCallback(() => {
    clearHideTimer();
    if (disabled) return;
    timerRef.current = window.setTimeout(() => {
      visibleRef.current = false;
      setControlsVisible(false);
      timerRef.current = null;
    }, inactivityDelayMs);
  }, [clearHideTimer, disabled, inactivityDelayMs]);

  const showControls = useCallback(() => {
    if (!visibleRef.current) {
      visibleRef.current = true;
      setControlsVisible(true);
    }
    resetHideTimer();
  }, [resetHideTimer]);

  const toggleControls = useCallback(() => {
    if (disabled) {
      showControls();
      return;
    }
    if (visibleRef.current) {
      hideControls();
    } else {
      showControls();
    }
  }, [disabled, hideControls, showControls]);

  // Initialize / reset on chapter change or disabled toggle
  useEffect(() => {
    visibleRef.current = true;
    setControlsVisible(true);
    accumulatedDistanceRef.current = 0;
    lastDirectionRef.current = null;

    if (disabled) {
      clearHideTimer();
    } else {
      resetHideTimer();
    }

    return clearHideTimer;
  }, [resetKey, disabled, clearHideTimer, resetHideTimer]);

  // Passive scroll listener: hide controls when the user scrolls
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    lastScrollTopRef.current = container.scrollTop;
    lastScrollTimeRef.current = performance.now();

    const handleScroll = () => {
      const now = performance.now();
      const currentTop = container.scrollTop;
      const dy = currentTop - lastScrollTopRef.current;
      const absDy = Math.abs(dy);

      lastScrollTopRef.current = currentTop;
      lastScrollTimeRef.current = now;

      if (disabled) return;

      if (visibleRef.current && absDy >= 6) {
        accumulatedDistanceRef.current = 0;
        hideControls();
      }
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      container.removeEventListener('scroll', handleScroll);
    };
  }, [scrollContainerRef, disabled, hideControls]);

  // Desktop mousemove reveal (fine pointer only, throttled & distance-gated)
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const finePointer = window.matchMedia('(pointer: fine)');
    if (!finePointer.matches) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (disabled) return;
      const now = performance.now();
      if (now - lastMouseMoveRef.current < 220) return;

      const prev = lastMousePosRef.current;
      lastMousePosRef.current = { x: e.clientX, y: e.clientY };
      if (!prev) return;

      const dist = Math.hypot(e.clientX - prev.x, e.clientY - prev.y);
      if (dist >= 14) {
        lastMouseMoveRef.current = now;
        showControls();
      }
    };

    container.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      container.removeEventListener('mousemove', handleMouseMove);
    };
  }, [scrollContainerRef, disabled, showControls]);

  // Keyboard shortcut: 'H' toggles controls without hijacking browser shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        toggleControls();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleControls]);

  return {
    controlsVisible,
    showControls,
    hideControls,
    toggleControls,
    resetHideTimer,
  };
}
