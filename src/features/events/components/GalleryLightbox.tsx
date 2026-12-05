"use client";

import {
  AnimatePresence,
  domMax,
  LayoutGroup,
  LazyMotion,
  m,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react";
import { useEffect, useRef, useState } from "react";

interface Slide {
  src: string;
  preview: string;
  caption: string;
  anchor: HTMLAnchorElement;
}

function Filmstrip({
  slides,
  index,
  select,
}: {
  slides: Slide[];
  index: number;
  select: (index: number) => void;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const { scrollXProgress } = useScroll({ container: strip });
  const progress = useSpring(scrollXProgress, { stiffness: 230, damping: 32 });
  const reduced = useReducedMotion();
  return (
    <div className="gallery-filmstrip-shell">
      <div ref={strip} className="gallery-filmstrip" role="group" aria-label="Album thumbnails">
        {slides.map((slide, position) => (
          <button
            key={slide.src}
            type="button"
            aria-label={`Image ${position + 1}: ${slide.caption}`}
            aria-current={position === index ? "true" : undefined}
            onClick={() => select(position)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- Albums already provide offline-sized derivatives. */}
            <img src={slide.preview} alt="" />
          </button>
        ))}
      </div>
      {!reduced ? (
        <m.div
          aria-hidden="true"
          className="gallery-filmstrip-progress"
          style={{ scaleX: progress }}
        />
      ) : null}
    </div>
  );
}

export interface GalleryLightboxProps {
  title: string;
  initialIndex: number;
  slides: Slide[];
  onClose: (index: number) => void;
}

export function GalleryLightbox({ title, slides, initialIndex, onClose }: GalleryLightboxProps) {
  const [index, setIndex] = useState(initialIndex);
  const [expanded, setExpanded] = useState(false);
  const [closing, setClosing] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const first = slides[initialIndex] ?? slides[0];
  const [origin] = useState(() => first?.anchor.getBoundingClientRect());
  const start = useRef<number>(null);
  const reduced = useReducedMotion();
  const offset = useMotionValue(0);
  const x = useSpring(offset, { stiffness: 415, damping: 38 });
  const image = slides[index] ?? first;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    closeButton.current?.focus({ preventScroll: true });
    let projection = 0;
    const animations = requestAnimationFrame(() => {
      projection = requestAnimationFrame(() => setExpanded(true));
    });
    return () => {
      cancelAnimationFrame(animations);
      cancelAnimationFrame(projection);
      if (element.open) element.close();
    };
  }, []);

  function select(step: number) {
    offset.set(0);
    setIndex((previous) => (previous + step + slides.length) % slides.length);
  }

  function close() {
    dialog.current?.close();
    onClose(index);
  }

  if (!image) return null;
  const layoutId = "gallery-" + image.src;

  return (
    <dialog
      ref={dialog}
      className="gallery-lightbox"
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        setClosing(true);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          select(event.key === "ArrowRight" ? 1 : -1);
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) setClosing(true);
      }}
    >
      <LazyMotion features={domMax} strict>
        <LayoutGroup>
          {!expanded && !reduced && origin ? (
            <m.div
              layoutId={layoutId}
              className="gallery-lightbox-origin"
              style={{
                left: origin.left,
                top: origin.top,
                width: origin.width,
                height: origin.height,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- Reuse the displayed thumbnail during projection. */}
              <img src={image.preview} alt="" />
            </m.div>
          ) : null}
          <AnimatePresence onExitComplete={close}>
            {!closing ? (
              <m.div
                className="gallery-viewer"
                initial={false}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0 : 0.15 }}
              >
                <div className="gallery-viewer-bar">
                  <div aria-live="polite">
                    {index + 1} of {slides.length}
                  </div>
                  <button ref={closeButton} type="button" onClick={() => setClosing(true)}>
                    Close <span aria-hidden="true">×</span>
                  </button>
                </div>
                <m.figure
                  className="gallery-frame"
                  style={reduced ? undefined : { x }}
                  onPointerDown={(event) => {
                    if (event.pointerType === "touch") start.current = event.clientX;
                  }}
                  onPointerMove={(event) => {
                    if (reduced) return;
                    if (start.current !== null) {
                      offset.set(
                        Math.max(-36, Math.min(36, (event.clientX - start.current) * 0.22)),
                      );
                    } else if (event.pointerType === "mouse") {
                      const bounds = event.currentTarget.getBoundingClientRect();
                      offset.set(
                        Math.max(
                          -8,
                          Math.min(8, ((event.clientX - bounds.left) / bounds.width - 0.5) * 16),
                        ),
                      );
                    }
                  }}
                  onPointerLeave={() => {
                    if (start.current === null) offset.set(0);
                  }}
                  onPointerUp={(event) => {
                    if (start.current === null) return;
                    const dx = event.clientX - start.current;
                    start.current = null;
                    offset.set(0);
                    if (Math.abs(dx) > 55) select(dx < 0 ? 1 : -1);
                  }}
                  onPointerCancel={() => {
                    start.current = null;
                    offset.set(0);
                  }}
                >
                  <div className="gallery-viewer-image">
                    <AnimatePresence initial={false}>
                      {expanded || reduced ? (
                        <m.img
                          key={image.src}
                          src={image.src}
                          alt={image.caption}
                          layoutId={reduced ? undefined : layoutId}
                          initial={reduced ? false : { opacity: 0.35 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{
                            duration: reduced ? 0 : 0.27,
                            layout: { type: "spring", stiffness: 365, damping: 37 },
                          }}
                          draggable={false}
                        />
                      ) : null}
                    </AnimatePresence>
                  </div>
                  <figcaption>{image.caption}</figcaption>
                </m.figure>
                {slides.length > 1 ? (
                  <div className="gallery-viewer-navigation">
                    <button type="button" onClick={() => select(-1)}>
                      Previous image
                    </button>
                    <Filmstrip
                      slides={slides}
                      index={index}
                      select={(next) => {
                        offset.set(0);
                        setIndex(next);
                      }}
                    />
                    <button type="button" onClick={() => select(1)}>
                      Next image
                    </button>
                  </div>
                ) : null}
              </m.div>
            ) : null}
          </AnimatePresence>
        </LayoutGroup>
      </LazyMotion>
    </dialog>
  );
}
