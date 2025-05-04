// src/components/shared/client-only.tsx
"use client";

import { useState, useEffect, type ReactNode } from 'react';

interface ClientOnlyProps {
  children: ReactNode;
  fallback?: ReactNode; // Optional fallback UI
}

/**
 * Renders children only on the client-side after the component has mounted.
 * Helps prevent hydration mismatches for components that rely on browser APIs
 * or have dynamic content that differs between server and client initial render.
 */
export function ClientOnly({ children, fallback = null }: ClientOnlyProps): ReactNode {
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  if (!hasMounted) {
    // Render fallback (or null) on the server and initial client render
    return fallback;
  }

  // Render children only after the component has mounted on the client
  return children;
}
