"use client";

import type { ReactNode } from "react";

export interface CameraControlBarProps {
  ariaLabel: string;
  onRotateLeft: () => void;
  onRotateRight: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  canZoomIn?: boolean;
  canZoomOut?: boolean;
  children?: ReactNode;
}

/**
 * Explicit keyboard-accessible camera controls rendered only while an
 * interactive WebGL2 stage is active, preserving native page wheel scrolling.
 */
export function CameraControlBar({
  ariaLabel,
  onRotateLeft,
  onRotateRight,
  onZoomIn,
  onZoomOut,
  canZoomIn = true,
  canZoomOut = true,
  children,
}: CameraControlBarProps) {
  return (
    <div role="group" aria-label={ariaLabel} className="cam-bar mt-2.5">
      <button
        type="button"
        onClick={onRotateLeft}
        className="cam-btn"
        aria-label="Rotate 3D view left"
      >
        Rotate left
      </button>
      <button
        type="button"
        onClick={onRotateRight}
        className="cam-btn"
        aria-label="Rotate 3D view right"
      >
        Rotate right
      </button>
      <button
        type="button"
        onClick={onZoomIn}
        disabled={!canZoomIn}
        className="cam-btn disabled:opacity-45"
        aria-label="Zoom in 3D view"
      >
        Zoom in
      </button>
      <button
        type="button"
        onClick={onZoomOut}
        disabled={!canZoomOut}
        className="cam-btn disabled:opacity-45"
        aria-label="Zoom out 3D view"
      >
        Zoom out
      </button>
      {children}
    </div>
  );
}
