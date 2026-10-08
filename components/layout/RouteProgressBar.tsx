"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function RouteProgressBarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [isVisible, setIsVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isFading, setIsFading] = useState(false);

  // References to keep track of active timers and prevent race conditions
  const trickleIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const finishTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const resetTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const safetyTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isNavigatingRef = useRef(false);

  // Clear all running timers helper
  const clearAllTimers = () => {
    if (trickleIntervalRef.current) {
      clearInterval(trickleIntervalRef.current);
      trickleIntervalRef.current = null;
    }
    if (finishTimeoutRef.current) {
      clearTimeout(finishTimeoutRef.current);
      finishTimeoutRef.current = null;
    }
    if (resetTimeoutRef.current) {
      clearTimeout(resetTimeoutRef.current);
      resetTimeoutRef.current = null;
    }
    if (safetyTimeoutRef.current) {
      clearTimeout(safetyTimeoutRef.current);
      safetyTimeoutRef.current = null;
    }
  };

  // Start smooth trickle progress
  const startProgress = () => {
    clearAllTimers();
    isNavigatingRef.current = true;
    setIsFading(false);
    setIsVisible(true);
    setProgress(15);

    // Dynamic trickle progress up to ~90%
    trickleIntervalRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) {
          return prev;
        }
        // Increment becomes smaller as progress approaches 90%
        const diff = 90 - prev;
        const step = Math.max(1, Math.min(diff * 0.15, 8));
        return Math.min(prev + step, 90);
      });
    }, 200);

    // Safety fallback: if route change stalls or gets cancelled, finish cleanly after 6s
    safetyTimeoutRef.current = setTimeout(() => {
      completeProgress();
    }, 6000);
  };

  // Complete progress bar animation cleanly
  const completeProgress = () => {
    if (!isNavigatingRef.current) return;
    isNavigatingRef.current = false;

    // Clear trickle interval and safety timer
    if (trickleIntervalRef.current) {
      clearInterval(trickleIntervalRef.current);
      trickleIntervalRef.current = null;
    }
    if (safetyTimeoutRef.current) {
      clearTimeout(safetyTimeoutRef.current);
      safetyTimeoutRef.current = null;
    }

    // Set to 100%
    setProgress(100);

    // Wait for the width transition to reach 100% (200ms), then start fading out
    finishTimeoutRef.current = setTimeout(() => {
      setIsFading(true);

      // After fade out transition (250ms), reset state
      resetTimeoutRef.current = setTimeout(() => {
        setIsVisible(false);
        setProgress(0);
        setIsFading(false);
      }, 250);
    }, 200);
  };

  // When pathname or search params change, complete the progress bar
  useEffect(() => {
    if (isNavigatingRef.current) {
      completeProgress();
    }
  }, [pathname, searchParams]);

  // Global click & popstate listeners
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (e.defaultPrevented) return;

      const target = (e.target as HTMLElement)?.closest("a");
      if (!target) return;

      const href = target.getAttribute("href");
      if (!href) return;

      // Skip non-navigation links
      if (
        href.startsWith("#") ||
        href.startsWith("javascript:") ||
        target.getAttribute("target") === "_blank" ||
        target.hasAttribute("download") ||
        target.getAttribute("rel")?.includes("external") ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      try {
        const targetUrl = new URL(target.href, window.location.href);
        const currentUrl = new URL(window.location.href);

        // Check if external domain
        if (targetUrl.origin !== currentUrl.origin) {
          return;
        }

        // Check if clicking the exact current page and query
        if (
          targetUrl.pathname === currentUrl.pathname &&
          targetUrl.search === currentUrl.search
        ) {
          return;
        }

        // Trigger start of navigation progress
        startProgress();
      } catch {
        // Fallback for relative paths if URL parsing fails
        if (href.startsWith("/") && !href.startsWith("//")) {
          const currentPath = window.location.pathname + window.location.search;
          if (href !== currentPath && href !== window.location.pathname) {
            startProgress();
          }
        }
      }
    };

    const handlePopState = () => {
      startProgress();
    };

    document.addEventListener("click", handleClick, { capture: true });
    window.addEventListener("popstate", handlePopState);

    return () => {
      clearAllTimers();
      document.removeEventListener("click", handleClick, { capture: true });
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  if (!isVisible) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed top-0 left-0 right-0 z-[9999] h-[3px] bg-transparent overflow-hidden transition-opacity duration-250 ease-out ${
        isFading ? "opacity-0" : "opacity-100"
      }`}
    >
      <div
        className="h-full bg-gradient-to-r from-amber-600 via-amber-400 to-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.7)] transition-all ease-out"
        style={{
          width: `${progress}%`,
          transitionDuration: progress === 100 ? "200ms" : "250ms",
        }}
      />
    </div>
  );
}

export default function RouteProgressBar() {
  return (
    <Suspense fallback={null}>
      <RouteProgressBarInner />
    </Suspense>
  );
}


