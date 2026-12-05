import announcements from "@/content/about/announcements.json";

interface Announcement {
  id: string;
  title: string;
  publishedDate: string;
  summary: string;
  href?: string;
  ctaLabel?: string;
}

export function getAnnouncements(): readonly Announcement[] {
  const ids = new Set<string>();
  return (announcements as Announcement[])
    .map((item) => {
      if (
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id) ||
        ids.has(item.id) ||
        typeof item.title !== "string" ||
        !item.title.trim() ||
        typeof item.summary !== "string" ||
        !item.summary.trim() ||
        !/^\d{4}-\d{2}-\d{2}$/.test(item.publishedDate) ||
        !Number.isFinite(Date.parse(item.publishedDate)) ||
        new Date(item.publishedDate).toISOString().slice(0, 10) !== item.publishedDate ||
        (item.href && !/^\/(?:[a-z0-9-]+\/)*$/.test(item.href)) ||
        (item.href && (typeof item.ctaLabel !== "string" || !item.ctaLabel.trim()))
      )
        throw new Error("Invalid chapter announcement: " + item.id);
      ids.add(item.id);
      return item;
    })
    .sort((a, b) => b.publishedDate.localeCompare(a.publishedDate));
}
