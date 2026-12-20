import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Book } from '../../types';
import { getFallbackCoverUrl } from '../../utils/coverUtils';
import styles from './FeaturedPosterCarousel.module.css';

export interface FeaturedPosterCarouselProps {
  books: Book[];
  onReadBook: (book: Book) => void;
  /** Scroll speed in pixels per second (default: 28) */
  speed?: number;
  /** Scroll direction: 'left' moves posters right-to-left (default: 'left') */
  direction?: 'left' | 'right';
  /** Pause auto-scroll on desktop hover (default: true) */
  pauseOnHover?: boolean;
  /** Duplicate sequence for seamless infinite looping (default: true) */
  infiniteLoop?: boolean;
  /** Start scrolling automatically when visible (default: true) */
  autoStart?: boolean;
}

export const FeaturedPosterCarousel: React.FC<FeaturedPosterCarouselProps> = ({
  books,
  onReadBook,
  speed = 28,
  direction = 'left',
  pauseOnHover = true,
  infiniteLoop = true,
  autoStart = true,
}) => {
  const navigate = useNavigate();
  const trackRef = useRef<HTMLDivElement>(null);
  const firstPrimaryRef = useRef<HTMLAnchorElement | null>(null);
  const firstDuplicateRef = useRef<HTMLElement | null>(null);

  const dragRef = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    hasDragged: false,
  });

  const interactionRef = useRef({
    hovered: false,
    dragging: false,
    touching: false,
    wheeling: false,
    focused: false,
  });

  const virtualScrollRef = useRef(0);
  const resumeTimerRef = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const clearResumeTimer = () => {
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  };

  const scheduleInteractionResume = (
    key: 'touching' | 'wheeling',
    delayMs = 1100,
  ) => {
    clearResumeTimer();
    resumeTimerRef.current = window.setTimeout(() => {
      interactionRef.current[key] = false;
      if (trackRef.current) {
        virtualScrollRef.current = trackRef.current.scrollLeft;
      }
      resumeTimerRef.current = null;
    }, delayMs);
  };

  useEffect(() => {
    if (!autoStart || books.length === 0) return;
    const track = trackRef.current;
    if (!track) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) return;

    let reducedMotion: boolean = motionQuery.matches;
    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    motionQuery.addEventListener('change', handleMotionChange);

    let isVisible = true;
    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries[0]?.isIntersecting ?? true;
            },
            { threshold: 0.05 },
          )
        : null;
    observer?.observe(track);

    virtualScrollRef.current = track.scrollLeft;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const { hovered, dragging, touching, wheeling, focused } =
        interactionRef.current;
      const isPaused =
        reducedMotion ||
        !isVisible ||
        document.hidden ||
        (pauseOnHover && hovered) ||
        dragging ||
        touching ||
        wheeling ||
        focused;

      if (!isPaused && track.scrollWidth > track.clientWidth + 2) {
        const loopWidth =
          infiniteLoop && firstPrimaryRef.current && firstDuplicateRef.current
            ? firstDuplicateRef.current.offsetLeft -
              firstPrimaryRef.current.offsetLeft
            : 0;

        // Sync virtual cursor if user scrolled manually
        if (Math.abs(track.scrollLeft - virtualScrollRef.current) > 2) {
          virtualScrollRef.current = track.scrollLeft;
        }

        const delta = speed * dt * (direction === 'left' ? 1 : -1);
        virtualScrollRef.current += delta;

        if (loopWidth > 0) {
          if (virtualScrollRef.current >= loopWidth) {
            virtualScrollRef.current -= loopWidth;
          } else if (virtualScrollRef.current < 0) {
            virtualScrollRef.current += loopWidth;
          }
        } else {
          const maxScroll = track.scrollWidth - track.clientWidth;
          if (virtualScrollRef.current >= maxScroll) {
            virtualScrollRef.current = 0;
          } else if (virtualScrollRef.current < 0) {
            virtualScrollRef.current = maxScroll;
          }
        }

        track.scrollLeft = virtualScrollRef.current;
      } else {
        virtualScrollRef.current = track.scrollLeft;
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(rafId);
      clearResumeTimer();
      observer?.disconnect();
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, [autoStart, books.length, direction, infiniteLoop, pauseOnHover, speed]);

  if (books.length === 0) {
    return null;
  }

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    if (!track || e.button !== 0) return;
    interactionRef.current.dragging = true;
    dragRef.current = {
      isDown: true,
      startX: e.pageX - track.offsetLeft,
      scrollLeft: track.scrollLeft,
      hasDragged: false,
    };
    setIsDragging(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    if (!track || !dragRef.current.isDown) return;
    const x = e.pageX - track.offsetLeft;
    const delta = x - dragRef.current.startX;
    if (Math.abs(delta) > 6) {
      dragRef.current.hasDragged = true;
    }
    if (dragRef.current.hasDragged) {
      e.preventDefault();
      track.scrollLeft = dragRef.current.scrollLeft - delta;
      virtualScrollRef.current = track.scrollLeft;
    }
  };

  const stopDragging = () => {
    if (!dragRef.current.isDown) return;
    dragRef.current.isDown = false;
    interactionRef.current.dragging = false;
    if (trackRef.current) {
      virtualScrollRef.current = trackRef.current.scrollLeft;
    }
    setIsDragging(false);
    window.setTimeout(() => {
      dragRef.current.hasDragged = false;
    }, 0);
  };

  const handleTouchStart = () => {
    clearResumeTimer();
    interactionRef.current.touching = true;
  };

  const handleTouchEnd = () => {
    scheduleInteractionResume('touching', 1200);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) > 0 || e.shiftKey) {
      interactionRef.current.wheeling = true;
      scheduleInteractionResume('wheeling', 900);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    if (!track) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      track.scrollBy({ left: track.clientWidth * 0.55, behavior: 'smooth' });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      track.scrollBy({ left: -track.clientWidth * 0.55, behavior: 'smooth' });
    }
  };

  const handleCardActivate = (book: Book) => {
    if (dragRef.current.hasDragged) return;
    onReadBook(book);
    navigate(`/book/${book.slug || book.id}`);
  };

  const repeatCount = !infiniteLoop
    ? 1
    : books.length >= 6
      ? 2
      : Math.max(2, Math.ceil(12 / books.length));

  const renderPosterCard = (book: Book, idx: number, copyIdx: number) => {
    const isDuplicate = copyIdx > 0;
    const coverSrc =
      book.coverUrl ||
      book.cover_image ||
      getFallbackCoverUrl(book.title, 'Book');

    const posterImg = (
      <img
        src={coverSrc}
        alt={isDuplicate ? '' : book.title}
        className={styles.posterImage}
        loading={!isDuplicate && idx < 6 ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = getFallbackCoverUrl(book.title, 'Book');
        }}
      />
    );

    if (isDuplicate) {
      return (
        <article
          key={`dup-${copyIdx}-${book.id}`}
          ref={idx === 0 && copyIdx === 1 ? firstDuplicateRef : undefined}
          className={styles.posterCard}
          aria-hidden="true"
          onClick={() => handleCardActivate(book)}
        >
          {posterImg}
        </article>
      );
    }

    return (
      <Link
        key={book.id}
        ref={idx === 0 && copyIdx === 0 ? firstPrimaryRef : undefined}
        to={`/book/${book.slug || book.id}`}
        className={styles.posterCard}
        aria-label={`Open ${book.title}`}
        style={{ display: 'block', textDecoration: 'none' }}
        onClick={(e) => {
          if (dragRef.current.hasDragged) {
            e.preventDefault();
            return;
          }
          onReadBook(book);
        }}
      >
        {posterImg}
      </Link>
    );
  };

  return (
    <section
      className={styles.carouselSection}
      aria-label="Featured manga posters"
    >
      <div
        ref={trackRef}
        className={`${styles.carouselTrack} ${isDragging ? styles.dragging : ''}`}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured manga carousel"
        onMouseEnter={() => {
          if (pauseOnHover) interactionRef.current.hovered = true;
        }}
        onMouseLeave={() => {
          if (pauseOnHover) interactionRef.current.hovered = false;
          stopDragging();
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopDragging}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onWheel={handleWheel}
        onFocus={() => {
          interactionRef.current.focused = true;
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            interactionRef.current.focused = false;
          }
        }}
        onKeyDown={handleKeyDown}
      >
        {Array.from({ length: repeatCount }, (_, copyIdx) =>
          books.map((book, idx) => renderPosterCard(book, idx, copyIdx)),
        )}
      </div>
    </section>
  );
};
