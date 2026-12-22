"use client";

import { type PointerEvent as ReactPointerEvent, type RefObject, useEffect, useRef } from "react";

export interface CanvasGestureOptions {
  containerRef: RefObject<HTMLDivElement | null>;
  yawRange?: readonly [number, number];
  pitchRange?: readonly [number, number];
  zoomRange?: readonly [number, number];
  initialZoom?: number;
  zoomStep?: number;
  dragYawScale?: number;
  dragPitchScale?: number;
  /** Optional handler invoked for horizontal drag gestures instead of yaw orbit (e.g., corridor scrub). */
  onHorizontalSwipe?: (deltaX: number, pointerType: string) => void;
  /** Called on keyboard arrow/plus/minus/reset interactions or pointer zoom changes. */
  onZoomChange: (nextZoom: number) => void;
  onYawChange?: (deltaYaw: number) => void;
  onPitchChange?: (deltaPitch: number) => void;
  onPointerNdc?: (x: number, y: number) => void;
  onPointerLeave?: () => void;
  onReset: () => void;
  onInteract: () => void;
}

interface ActivePointer {
  x: number;
  y: number;
  pointerType: string;
}

/**
 * Shared direct-manipulation gesture controller (mouse drag, 1-finger touch drag/swipe,
 * 2-finger pinch zoom, trackpad ctrl+wheel / focused wheel zoom, double-click reset,
 * and keyboard alternatives) without trapping normal vertical page scrolling.
 */
export function useCanvasGestures({
  containerRef,
  zoomRange = [0.75, 1.45],
  zoomStep = 0.1,
  dragYawScale = 0.006,
  dragPitchScale = 0.004,
  onHorizontalSwipe,
  onZoomChange,
  onYawChange,
  onPitchChange,
  onPointerNdc,
  onPointerLeave,
  onReset,
  onInteract,
}: CanvasGestureOptions) {
  const pointersRef = useRef<Map<number, ActivePointer>>(new Map());
  const pinchDistRef = useRef<number | null>(null);
  const zoomRef = useRef(1);
  const engagedRef = useRef(false);
  const movedRef = useRef(false);
  const zoomStepRef = useRef(zoomStep);
  const zoomRangeRef = useRef(zoomRange);
  const onZoomChangeRef = useRef(onZoomChange);
  const onInteractRef = useRef(onInteract);

  useEffect(() => {
    zoomStepRef.current = zoomStep;
    zoomRangeRef.current = zoomRange;
    onZoomChangeRef.current = onZoomChange;
    onInteractRef.current = onInteract;
  });

  const clampZoom = (value: number) => Math.min(zoomRange[1], Math.max(zoomRange[0], value));

  const setZoom = (next: number) => {
    const clamped = Number(clampZoom(next).toFixed(3));
    zoomRef.current = clamped;
    onZoomChange(clamped);
    onInteract();
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (event: WheelEvent) => {
      // Allow native vertical page scrolling unless the user pinches (ctrlKey) or has engaged the canvas.
      const shouldZoom =
        event.ctrlKey || event.shiftKey || engagedRef.current || document.activeElement === el;
      if (!shouldZoom) return;
      event.preventDefault();
      const [minZ, maxZ] = zoomRangeRef.current;
      const step = event.ctrlKey ? 0.06 : zoomStepRef.current;
      const raw = zoomRef.current - Math.sign(event.deltaY) * step;
      const clamped = Number(Math.min(maxZ, Math.max(minZ, raw)).toFixed(3));
      zoomRef.current = clamped;
      onZoomChangeRef.current(clamped);
      onInteractRef.current();
    };

    const handleFocusOut = () => {
      engagedRef.current = false;
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    el.addEventListener("focusout", handleFocusOut);
    return () => {
      el.removeEventListener("wheel", handleWheel);
      el.removeEventListener("focusout", handleFocusOut);
    };
  }, [containerRef]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    // Never hijack clicks/taps meant for overlaid interactive HTML controls (e.g., cluster pins).
    if ((event.target as Element | null)?.closest("button, a")) return;
    engagedRef.current = true;
    movedRef.current = false;
    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
      pointerType: event.pointerType,
    });
    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      if (a && b) pinchDistRef.current = Math.hypot(b.x - a.x, b.y - a.y);
      return;
    }
    const canvas = event.currentTarget.querySelector("canvas");
    if (event.pointerType !== "touch" && canvas && !canvas.hasPointerCapture(event.pointerId)) {
      canvas.setPointerCapture(event.pointerId);
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && onPointerNdc) {
      onPointerNdc(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -(((event.clientY - rect.top) / rect.height) * 2 - 1),
      );
    }

    const prev = pointersRef.current.get(event.pointerId);
    if (!prev) return;

    const dx = event.clientX - prev.x;
    const dy = event.clientY - prev.y;

    if (pointersRef.current.size === 2) {
      pointersRef.current.set(event.pointerId, { ...prev, x: event.clientX, y: event.clientY });
      const [a, b] = [...pointersRef.current.values()];
      if (a && b) {
        const nextDist = Math.hypot(b.x - a.x, b.y - a.y);
        if (pinchDistRef.current !== null && Math.abs(nextDist - pinchDistRef.current) > 2) {
          const factor = nextDist / Math.max(pinchDistRef.current, 1);
          setZoom(zoomRef.current * factor);
        }
        pinchDistRef.current = nextDist;
      }
      return;
    }

    if (Math.hypot(dx, dy) < 5 && !movedRef.current) return;
    if (prev.pointerType === "touch" && Math.abs(dy) >= Math.abs(dx) && !movedRef.current) {
      return;
    }

    movedRef.current = true;
    pointersRef.current.set(event.pointerId, { ...prev, x: event.clientX, y: event.clientY });

    if (onHorizontalSwipe && prev.pointerType === "touch") {
      onHorizontalSwipe(dx, prev.pointerType);
      onInteract();
      return;
    }
    if (onHorizontalSwipe && Math.abs(dx) > Math.abs(dy) * 0.9) {
      onHorizontalSwipe(dx, prev.pointerType);
    } else if (onYawChange) {
      onYawChange(-dx * dragYawScale);
    }
    if (prev.pointerType !== "touch" && onPitchChange) {
      onPitchChange(-dy * dragPitchScale);
    }
    onInteract();
  };

  const endPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const canvas = event.currentTarget.querySelector("canvas");
    if (canvas?.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) pinchDistRef.current = null;
  };

  const handlePointerLeave = () => {
    if (pointersRef.current.size > 0) return;
    engagedRef.current = false;
    onPointerLeave?.();
  };

  const handleDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if ((event.target as Element | null)?.closest("button, a")) return;
    zoomRef.current = 1;
    onReset();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      engagedRef.current = true;
      if (onHorizontalSwipe) onHorizontalSwipe(36, "keyboard");
      else onYawChange?.(0.24);
      onInteract();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      engagedRef.current = true;
      if (onHorizontalSwipe) onHorizontalSwipe(-36, "keyboard");
      else onYawChange?.(-0.24);
      onInteract();
    } else if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      engagedRef.current = true;
      setZoom(zoomRef.current + zoomStep);
    } else if (event.key === "-" || event.key === "_") {
      event.preventDefault();
      engagedRef.current = true;
      setZoom(zoomRef.current - zoomStep);
    } else if (event.key === "0" || event.key === "r" || event.key === "R") {
      event.preventDefault();
      zoomRef.current = 1;
      onReset();
    }
  };

  return {
    syncZoom: (z: number) => {
      zoomRef.current = z;
    },
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: endPointer,
      onPointerCancel: endPointer,
      onPointerLeave: handlePointerLeave,
      onDoubleClick: handleDoubleClick,
      onKeyDown: handleKeyDown,
    },
  };
}
