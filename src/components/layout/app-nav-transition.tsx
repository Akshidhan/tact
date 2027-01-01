"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  getNavIndex,
  NAV_ITEMS,
  type AppTabHref,
} from "@/components/layout/nav-items";
import { RoutePageSkeleton } from "@/components/layout/page-skeletons";
import { cn } from "@/lib/utils";

type NavDirection = "forward" | "backward";

type NavTransitionContextValue = {
  activeIndex: number;
  activeHref: string;
  direction: NavDirection;
  isTransitioning: boolean;
  isSkeletonVisible: boolean;
  swipeKey: number;
  beginNavigation: (href: AppTabHref | string) => void;
};

const NavTransitionContext = createContext<NavTransitionContextValue | null>(
  null,
);

const SKELETON_REVEAL_MS = 220;
const PENDING_TIMEOUT_MS = 1800;

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function hasScrollableHorizontalAncestor(
  target: EventTarget | null,
  boundary: HTMLElement | null,
): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest("[data-no-page-swipe='true']")) return true;

  let node: Element | null = target;
  while (node && node !== boundary) {
    if (node instanceof HTMLElement) {
      const style = window.getComputedStyle(node);
      const overflowX = style.overflowX;
      if (
        (overflowX === "auto" || overflowX === "scroll") &&
        node.scrollWidth > node.clientWidth + 4
      ) {
        return true;
      }
    }
    node = node.parentElement;
  }

  return false;
}

export function NavTransitionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [direction, setDirection] = useState<NavDirection>("forward");
  const [isSkeletonVisible, setIsSkeletonVisible] = useState(false);
  const [isBubbleMorphing, setIsBubbleMorphing] = useState(false);
  const [swipeKey, setSwipeKey] = useState(0);

  const skeletonTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const morphTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastPathnameRef = useRef(pathname);

  const clearTimers = useCallback(() => {
    if (skeletonTimerRef.current) clearTimeout(skeletonTimerRef.current);
    if (pendingTimerRef.current) clearTimeout(pendingTimerRef.current);
    if (morphTimerRef.current) clearTimeout(morphTimerRef.current);
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const activeHref = pendingHref ?? pathname;
  const activeIndex = getNavIndex(activeHref);

  const triggerTransitionState = useCallback(
    (nextHref: string, nextDir: NavDirection) => {
      clearTimers();
      setDirection(nextDir);
      setPendingHref(nextHref);
      setSwipeKey((prev) => prev + 1);

      const reduced = prefersReducedMotion();
      setIsBubbleMorphing(!reduced);
      setIsSkeletonVisible(!reduced);

      if (!reduced) {
        morphTimerRef.current = setTimeout(() => {
          setIsBubbleMorphing(false);
        }, 160);

        skeletonTimerRef.current = setTimeout(() => {
          setIsSkeletonVisible(false);
        }, SKELETON_REVEAL_MS);
      }

      pendingTimerRef.current = setTimeout(() => {
        setPendingHref(null);
      }, PENDING_TIMEOUT_MS);
    },
    [clearTimers],
  );

  const beginNavigation = useCallback(
    (href: string) => {
      const currentIndex = getNavIndex(pendingHref ?? pathname);
      const nextIndex = getNavIndex(href);
      if (nextIndex === currentIndex && href === pathname) return;

      const nextDir: NavDirection =
        nextIndex >= currentIndex ? "forward" : "backward";
      triggerTransitionState(href, nextDir);
    },
    [pathname, pendingHref, triggerTransitionState],
  );

  useEffect(() => {
    if (pathname === lastPathnameRef.current) return;
    const prevIndex = getNavIndex(lastPathnameRef.current);
    const nextIndex = getNavIndex(pathname);
    lastPathnameRef.current = pathname;

    // Defer state sync to avoid cascading synchronous updates inside effect.
    const rafId = requestAnimationFrame(() => {
      if (pendingHref === pathname || (pendingHref && pathname.startsWith(pendingHref))) {
        setPendingHref(null);
        return;
      }

      if (nextIndex !== prevIndex) {
        triggerTransitionState(
          pathname,
          nextIndex >= prevIndex ? "forward" : "backward",
        );
        setPendingHref(null);
      }
    });

    return () => cancelAnimationFrame(rafId);
  }, [pathname, pendingHref, triggerTransitionState]);

  const value = useMemo<NavTransitionContextValue>(
    () => ({
      activeIndex,
      activeHref,
      direction,
      isTransitioning: isBubbleMorphing,
      isSkeletonVisible,
      swipeKey,
      beginNavigation,
    }),
    [
      activeIndex,
      activeHref,
      direction,
      isBubbleMorphing,
      isSkeletonVisible,
      swipeKey,
      beginNavigation,
    ],
  );

  return (
    <NavTransitionContext.Provider value={value}>
      {children}
    </NavTransitionContext.Provider>
  );
}

export function useNavTransition() {
  const ctx = useContext(NavTransitionContext);
  if (!ctx) {
    throw new Error(
      "useNavTransition must be used within NavTransitionProvider.",
    );
  }
  return ctx;
}

export function SwipePageViewport({ children }: { children: ReactNode }) {
  const router = useRouter();
  const {
    activeIndex,
    activeHref,
    direction,
    isSkeletonVisible,
    swipeKey,
    beginNavigation,
  } = useNavTransition();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const gestureRef = useRef<{
    active: boolean;
    lockedAxis: "x" | "y" | null;
    startX: number;
    startY: number;
    lastX: number;
    startTime: number;
  }>({
    active: false,
    lockedAxis: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    startTime: 0,
  });

  const resetDragTransform = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    el.style.transition = "transform 200ms var(--ease-snappy)";
    el.style.transform = "translate3d(0, 0, 0)";
  }, []);

  const handleTouchStart = useCallback(
    (e: ReactTouchEvent<HTMLDivElement>) => {
      if (e.touches.length !== 1) return;
      if (hasScrollableHorizontalAncestor(e.target, containerRef.current)) {
        gestureRef.current.active = false;
        return;
      }

      const touch = e.touches[0];
      gestureRef.current = {
        active: true,
        lockedAxis: null,
        startX: touch.clientX,
        startY: touch.clientY,
        lastX: touch.clientX,
        startTime: Date.now(),
      };
    },
    [],
  );

  const handleTouchMove = useCallback(
    (e: ReactTouchEvent<HTMLDivElement>) => {
      const gesture = gestureRef.current;
      if (!gesture.active || e.touches.length !== 1) return;

      const touch = e.touches[0];
      const dx = touch.clientX - gesture.startX;
      const dy = touch.clientY - gesture.startY;
      gesture.lastX = touch.clientX;

      if (!gesture.lockedAxis) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.25) {
          gesture.lockedAxis = "x";
        } else {
          gesture.lockedAxis = "y";
          gesture.active = false;
          return;
        }
      }

      if (gesture.lockedAxis !== "x" || prefersReducedMotion()) return;

      const atLeftBoundary = activeIndex === 0 && dx > 0;
      const atRightBoundary = activeIndex === NAV_ITEMS.length - 1 && dx < 0;
      const resistance = atLeftBoundary || atRightBoundary ? 0.16 : 0.35;
      const offset = Math.max(-44, Math.min(44, dx * resistance));

      const el = containerRef.current;
      if (el) {
        el.style.transition = "none";
        el.style.transform = `translate3d(${offset}px, 0, 0)`;
      }
    },
    [activeIndex],
  );

  const handleTouchEnd = useCallback(() => {
    const gesture = gestureRef.current;
    if (!gesture.active) return;

    const wasHorizontal = gesture.lockedAxis === "x";
    const dx = gesture.lastX - gesture.startX;
    const elapsed = Math.max(1, Date.now() - gesture.startTime);
    const velocity = Math.abs(dx) / elapsed;
    gesture.active = false;
    gesture.lockedAxis = null;

    resetDragTransform();

    if (!wasHorizontal) return;
    if (Math.abs(dx) < 56 && !(Math.abs(dx) >= 32 && velocity >= 0.32)) {
      return;
    }

    const delta = dx < 0 ? 1 : -1;
    const target = NAV_ITEMS[activeIndex + delta];
    if (!target) return;

    beginNavigation(target.href);
    router.push(target.href);
  }, [activeIndex, beginNavigation, resetDragTransform, router]);

  const swipeAnimClass =
    swipeKey > 0
      ? direction === "forward"
        ? "animate-[nav-swipe-in-forward_220ms_var(--ease-snappy)]"
        : "animate-[nav-swipe-in-backward_220ms_var(--ease-snappy)]"
      : "";

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className="relative min-h-[55dvh] overflow-x-clip"
      style={{ touchAction: "pan-y" }}
    >
      {isSkeletonVisible ? (
        <div
          key={`skeleton-${swipeKey}`}
          className={cn("w-full", swipeAnimClass)}
        >
          <RoutePageSkeleton pathname={activeHref} />
        </div>
      ) : null}

      <div
        className={cn(
          isSkeletonVisible
            ? "hidden"
            : swipeKey > 0
              ? "animate-[nav-content-reveal_180ms_var(--ease-snappy)]"
              : "",
        )}
      >
        {children}
      </div>
    </div>
  );
}
