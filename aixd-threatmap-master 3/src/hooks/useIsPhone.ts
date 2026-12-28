import { useSyncExternalStore } from "react";

// Matches Tailwind's `max-md`: everything below the 768px breakpoint.
const QUERY = "(max-width: 767.98px)";

const subscribe = (onChange: () => void) => {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
};

export const useIsPhone = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );
