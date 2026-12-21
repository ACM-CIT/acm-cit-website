import Link from "next/link";
import type { ActivityTrackSummary } from "@/features/home/types";

export function ChapterMissionBand({ tracks }: { tracks: readonly ActivityTrackSummary[] }) {
  return (
    <section aria-labelledby="mission-heading" className="hb-section bg-obsidian">
      <div className="hb-wrap">
        <div className="hb-row border-b border-line pb-5">
          <h2 id="mission-heading" className="hb-h2">
            Four activity formats
          </h2>
          <Link prefetch={false} href="/events/" className="amber-link shrink-0">
            Explore topology →
          </Link>
        </div>

        <ul className="mission-grid mt-8">
          {tracks.map((track) => (
            <li key={track.id}>
              <p className="mission-count">
                {track.eventCount} {track.eventCount === 1 ? "session" : "sessions"}
              </p>
              <h3>{track.label}</h3>
              <p>{track.summary}</p>
              <a className="mission-example" href={`/events/${track.exampleSlug}/`}>
                {track.exampleTitle} →
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
