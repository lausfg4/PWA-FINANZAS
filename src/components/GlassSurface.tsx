"use client";

import React, { useRef } from "react";

interface GlassSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  prominent?: boolean;
  interactive?: boolean;
  highlight?: boolean;
  children: React.ReactNode;
}

/**
 * Superficie Liquid Glass inspirada en Konsta UI Glass y Apple Liquid Glass.
 * Úsala únicamente en la capa de navegación, controles flotantes, pills y modales.
 */
export function GlassSurface({
  prominent = false,
  interactive = false,
  highlight = true,
  className = "",
  onPointerMove,
  children,
  ...props
}: GlassSurfaceProps) {
  const ref = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (highlight && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      ref.current.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
      ref.current.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
    }
    onPointerMove?.(e);
  };

  return (
    <div
      ref={ref}
      onPointerMove={handlePointerMove}
      className={[
        prominent ? "liquid-glass-prominent" : "liquid-glass",
        interactive ? "glass-interactive" : "",
        highlight ? "glass-highlight" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </div>
  );
}
