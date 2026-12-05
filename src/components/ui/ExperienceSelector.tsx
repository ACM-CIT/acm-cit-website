"use client";

import type { ExperiencePreference, ResolvedRenderMode } from "@/lib/experience-capabilities";

export interface ExperienceSelectorProps {
  groupName: string;
  ariaLabel: string;
  preference: ExperiencePreference;
  resolvedMode: ResolvedRenderMode;
  paused: boolean;
  notice?: string;
  showRetry?: boolean;
  onChangePreference: (pref: ExperiencePreference) => void;
  onTogglePaused: () => void;
  onResetView?: () => void;
  onRetry?: () => void;
}

const OPTIONS: readonly { id: ExperiencePreference; label: string; title: string }[] = [
  {
    id: "standard",
    label: "Standard",
    title: "Browse the accessible overview",
  },
  {
    id: "immersive",
    label: "Immersive 3D",
    title: "Open the interactive 3D view",
  },
];

export function ExperienceSelector({
  groupName,
  ariaLabel,
  preference,
  resolvedMode,
  paused,
  notice,
  showRetry = false,
  onChangePreference,
  onTogglePaused,
  onResetView,
  onRetry,
}: ExperienceSelectorProps) {
  const is3dActive = resolvedMode !== "standard";

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <div role="radiogroup" aria-label={ariaLabel} className="exp-rg">
          {OPTIONS.map((option) => (
            <label key={option.id} className="exp-choice" title={option.title}>
              <input
                className="exp-radio"
                type="radio"
                name={groupName}
                value={option.id}
                checked={preference === option.id}
                onChange={() => onChangePreference(option.id)}
              />
              <span className="exp-opt">{option.label}</span>
            </label>
          ))}
        </div>

        {is3dActive ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onTogglePaused}
              className="t-btn inline-flex items-center gap-2"
            >
              <span
                aria-hidden="true"
                className={
                  paused
                    ? "bg-ink-subtle h-1.5 w-1.5 rounded-full"
                    : "bg-amber-signal h-1.5 w-1.5 rounded-full"
                }
              />
              {paused ? "Resume motion" : "Pause motion"}
            </button>

            {onResetView ? (
              <button type="button" onClick={onResetView} className="t-btn">
                Reset view
              </button>
            ) : null}
          </div>
        ) : null}

        {showRetry && onRetry ? (
          <button type="button" onClick={onRetry} className="t-btn">
            Retry 3D
          </button>
        ) : null}
      </div>

      {notice ? (
        <p
          role="status"
          aria-live="polite"
          className="text-ink-muted max-w-lg text-xs leading-relaxed"
        >
          {notice}
        </p>
      ) : null}
    </div>
  );
}
