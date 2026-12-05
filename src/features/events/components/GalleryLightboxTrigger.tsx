"use client";

import { useRef, useState } from "react";
import type { ComponentType, MouseEvent, ReactNode } from "react";
import type { GalleryLightboxProps } from "./GalleryLightbox";

export function GalleryLightboxTrigger({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const [viewer, setViewer] = useState<{
    View: ComponentType<GalleryLightboxProps>;
    props: GalleryLightboxProps;
  }>();
  const active = useRef(false);

  async function open(event: MouseEvent<HTMLDivElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      !(event.target instanceof Element)
    )
      return;
    const anchor = event.target.closest<HTMLAnchorElement>("a[data-gallery-image]");
    if (!anchor) return;
    event.preventDefault();
    if (active.current) return;
    active.current = true;
    const sources = [
      ...event.currentTarget.querySelectorAll<HTMLAnchorElement>("a[data-gallery-image]"),
    ];
    const index = sources.indexOf(anchor);
    const dismiss = (photo: number) => {
      active.current = false;
      setViewer(undefined);
      requestAnimationFrame(() => sources[photo]?.focus({ preventScroll: true }));
    };
    try {
      const { GalleryLightbox } = await import("./GalleryLightbox");
      setViewer({
        View: GalleryLightbox,
        props: {
          title,
          initialIndex: index,
          onClose: dismiss,
          slides: sources.map((source) => ({
            src: source.getAttribute("href") ?? "",
            preview: source.querySelector("img")?.currentSrc || source.href,
            caption: source.dataset.caption ?? "",
            anchor: source,
          })),
        },
      });
    } catch {
      active.current = false;
      window.location.assign(anchor.href);
    }
  }

  return (
    <div onClick={open}>
      {children}
      {viewer ? <viewer.View {...viewer.props} /> : null}
    </div>
  );
}
