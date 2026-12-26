import { flushSync } from "react-dom";

/**
 * Runs a React state update inside a View Transition when supported,
 * falling back to an instant update. `onDone` runs after the new view is
 * shown (used to route focus for keyboard / screen-reader users).
 */
export const runViewTransition = (update: () => void, onDone?: () => void) => {
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (typeof document.startViewTransition !== "function" || prefersReducedMotion) {
    flushSync(update);
    onDone?.();
    return;
  }

  const transition = document.startViewTransition(() => flushSync(update));
  transition.finished.finally(() => onDone?.());
};
