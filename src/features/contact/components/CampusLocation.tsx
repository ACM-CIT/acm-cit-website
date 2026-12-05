"use client";

import { type ReactNode, useState } from "react";
import { CAMPUS_LOCATION } from "@/features/contact/contact-details";

export function CampusLocation({ campusMediaSlot }: { campusMediaSlot?: ReactNode }) {
  const [copyStatus, setCopyStatus] = useState<string>("");

  const handleCopyLocation = async () => {
    const formatted = `${CAMPUS_LOCATION.department}\n${CAMPUS_LOCATION.institution}\n${CAMPUS_LOCATION.locality}\nCoordinates: ${CAMPUS_LOCATION.coordinatesLabel}`;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(formatted);
        setCopyStatus("Copied CIT campus address and coordinates.");
        return;
      }
      setCopyStatus(`Copy manually: ${CAMPUS_LOCATION.coordinatesLabel}`);
    } catch {
      setCopyStatus(`Copy manually: ${CAMPUS_LOCATION.coordinatesLabel}`);
    }
  };

  return (
    <section
      aria-labelledby="campus-location-heading"
      className="border-t border-[var(--color-line)] pt-12"
    >
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <h2 id="campus-location-heading" className="hb-h2">
            Campus location &amp; directions
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--color-ink-muted)]">
            {CAMPUS_LOCATION.department}, {CAMPUS_LOCATION.institution}, {CAMPUS_LOCATION.locality}.
          </p>
          <p className="mt-3 max-w-prose text-sm leading-relaxed text-[var(--color-ink-muted)]">
            {CAMPUS_LOCATION.coordinatePurpose} Use the map provider&apos;s access directions for
            arrival.
          </p>

          <dl className="mt-5 divide-y divide-[var(--color-line)] border-y border-[var(--color-line)] text-sm">
            <div className="grid grid-cols-12 gap-2 py-3.5">
              <dt className="col-span-4 text-[var(--color-ink-subtle)]">Campus centre</dt>
              <dd className="col-span-8 font-medium text-[var(--color-ink)] tabular-nums">
                {CAMPUS_LOCATION.coordinatesLabel}
              </dd>
            </div>
            <div className="grid grid-cols-12 gap-2 py-3.5">
              <dt className="col-span-4 text-ink-muted">Plus Code</dt>
              <dd className="col-span-8 text-ink">{CAMPUS_LOCATION.plusCode}</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-2.5">
            <a
              href={CAMPUS_LOCATION.googleMapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="h-btn h-btn-p"
            >
              Open in Google Maps
            </a>
            <a
              href={CAMPUS_LOCATION.openStreetMapHref}
              target="_blank"
              rel="noopener noreferrer"
              className="h-btn h-btn-s"
            >
              OpenStreetMap
            </a>
            <button type="button" onClick={handleCopyLocation} className="h-btn h-btn-s">
              Copy address
            </button>
          </div>

          <p
            role="status"
            aria-live="polite"
            className="mt-3 min-h-5 text-xs text-[var(--color-amber-signal)]"
          >
            {copyStatus}
          </p>
        </div>

        <div className="space-y-4 lg:col-span-7">
          {campusMediaSlot ? <div className="contact-campus-media">{campusMediaSlot}</div> : null}
          <div className="border border-[var(--color-line)] bg-[var(--color-black)] p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-ink-subtle)]">
              <span>Campus marker schematic. Open a map for directions.</span>
              <span className="tabular-nums text-[var(--color-amber-signal)]">
                {CAMPUS_LOCATION.coordinatesLabel}
              </span>
            </div>

            <svg
              viewBox="0 0 640 260"
              className="h-auto w-full border border-[var(--color-line)] bg-[var(--color-obsidian)]"
              role="img"
              aria-label="Campus-centre coordinate pin diagram for Coimbatore Institute of Technology near Civil Aerodrome"
            >
              <g stroke="#23252e" strokeWidth="1">
                <line x1="0" y1="65" x2="640" y2="65" />
                <line x1="0" y1="130" x2="640" y2="130" />
                <line x1="0" y1="195" x2="640" y2="195" />
                <line x1="160" y1="0" x2="160" y2="260" />
                <line x1="320" y1="0" x2="320" y2="260" />
                <line x1="480" y1="0" x2="480" y2="260" />
              </g>
              <line x1="0" y1="215" x2="640" y2="165" stroke="#363945" strokeWidth="6" />
              <line x1="470" y1="0" x2="495" y2="260" stroke="#363945" strokeWidth="4" />
              <rect
                x="230"
                y="78"
                width="180"
                height="92"
                fill="#111216"
                stroke="#5e6272"
                strokeWidth="1.5"
              />
              <circle cx="320" cy="124" r="28" fill="none" stroke="#ea7c00" strokeOpacity="0.45" />
              <circle cx="320" cy="124" r="14" fill="#ea7c00" fillOpacity="0.22" stroke="#ff981a" />
              <circle cx="320" cy="124" r="5" fill="#ff981a" />
              <text
                x="320"
                y="62"
                textAnchor="middle"
                fill="#f4f4f7"
                fontSize="13"
                fontWeight="600"
              >
                COIMBATORE INSTITUTE OF TECHNOLOGY
              </text>
              <text x="320" y="198" textAnchor="middle" fill="#c2c4ce" fontSize="11">
                CAMPUS CENTRE · CSE &amp; IT
              </text>
              <text x="20" y="24" fill="#9497a3" fontSize="11">
                11.02752 N / 77.02724 E
              </text>
              <text x="620" y="244" textAnchor="end" fill="#9497a3" fontSize="10">
                AVINASHI RD / AERODROME CORRIDOR
              </text>
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
