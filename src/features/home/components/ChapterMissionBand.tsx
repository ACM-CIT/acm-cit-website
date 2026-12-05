import Link from "next/link";
import type { ActivityTrackSummary } from "@/features/home/types";

export function ChapterMissionBand({ tracks }: { tracks: readonly ActivityTrackSummary[] }) {
  return (
    <section aria-labelledby="mission-heading" className="hb-section bg-obsidian">
      <div className="hb-wrap">
        <div className="hb-row border-b border-line pb-6">
          <h2 id="mission-heading" className="hb-h2">
            Four activity formats
          </h2>
          <Link prefetch={false} href="/events/" className="amber-link shrink-0">
            Explore full event topology →
          </Link>
        </div>

        <ul className="mission-grid mt-10">
          {tracks.map((track) => (
            <li key={track.id}>
              <div>
                <p className="mission-count">
                  {track.eventCount} documented {track.eventCount === 1 ? "session" : "sessions"}
                </p>
                <h3>{track.label}</h3>
                <p>{track.summary}</p>
              </div>
              <p className="mission-example">
                <Link prefetch={false} href={`/events/${track.exampleSlug}/`}>
                  {track.exampleTitle} →
                </Link>
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
