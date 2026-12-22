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
            {CAMPUS_LOCATION.coordinatePurpose}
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

          <div className="mt-6 flex flex-wrap gap-2">
            <a
              href={CAMPUS_LOCATION.googleMapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="h-btn h-btn-p h-btn-compact"
            >
              Google Maps
            </a>
            <a
              href={CAMPUS_LOCATION.openStreetMapHref}
              target="_blank"
              rel="noopener noreferrer"
              className="h-btn h-btn-s h-btn-compact"
            >
              OpenStreetMap
            </a>
            <button
              type="button"
              onClick={handleCopyLocation}
              className="h-btn h-btn-s h-btn-compact"
            >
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
              <span>Campus marker schematic · open a map link for turn-by-turn directions.</span>
            </div>

            <svg
              viewBox="0 0 640 280"
              className="h-auto w-full border border-[var(--color-line)] bg-[var(--color-obsidian)]"
              role="img"
              aria-label="Campus-centre coordinate pin diagram for Coimbatore Institute of Technology near Civil Aerodrome"
            >
              <g stroke="var(--color-line)" strokeWidth="1">
                <line x1="0" y1="70" x2="640" y2="70" />
                <line x1="0" y1="140" x2="640" y2="140" />
                <line x1="0" y1="210" x2="640" y2="210" />
                <line x1="160" y1="0" x2="160" y2="280" />
                <line x1="320" y1="0" x2="320" y2="280" />
                <line x1="480" y1="0" x2="480" y2="280" />
              </g>
              {/* Road corridors routed clear of all text callouts */}
              <line
                x1="0"
                y1="234"
                x2="640"
                y2="216"
                stroke="var(--color-line-strong)"
                strokeWidth="7"
              />
              <line
                x1="504"
                y1="0"
                x2="518"
                y2="280"
                stroke="var(--color-line-strong)"
                strokeWidth="5"
              />
              <rect
                x="220"
                y="74"
                width="200"
                height="96"
                fill="var(--color-carbon)"
                stroke="var(--color-border-interactive)"
                strokeWidth="1.5"
              />
              <circle
                cx="320"
                cy="122"
                r="28"
                fill="none"
                stroke="var(--color-amber-core)"
                strokeOpacity="0.45"
              />
              <circle
                cx="320"
                cy="122"
                r="14"
                fill="var(--color-amber-core)"
                fillOpacity="0.22"
                stroke="var(--color-amber-signal)"
              />
              <circle cx="320" cy="122" r="5" fill="var(--color-amber-signal)" />
              <text
                x="320"
                y="54"
                textAnchor="middle"
                fill="var(--color-ink)"
                fontSize="13"
                fontWeight="600"
              >
                COIMBATORE INSTITUTE OF TECHNOLOGY
              </text>
              <rect x="212" y="180" width="216" height="24" fill="var(--color-obsidian)" />
              <text
                x="320"
                y="196"
                textAnchor="middle"
                fill="var(--color-ink-muted)"
                fontSize="12"
                fontWeight="500"
              >
                CAMPUS CENTRE · CSE &amp; IT
              </text>
              <rect x="330" y="242" width="290" height="24" fill="var(--color-obsidian)" />
              <text x="612" y="258" textAnchor="end" fill="var(--color-ink-subtle)" fontSize="12">
                AVINASHI RD / AERODROME CORRIDOR
              </text>
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
