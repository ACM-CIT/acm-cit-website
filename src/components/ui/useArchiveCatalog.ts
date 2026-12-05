"use client";

import { useEffect, useState } from "react";
import type { ArchiveCatalog } from "@/lib/archive-preview";

let sharedRequest: Promise<ArchiveCatalog> | undefined;
function loadCatalog() {
  sharedRequest ??= fetch("/archive-preview.json")
    .then((response) => {
      if (!response.ok) throw new Error("Archive preview unavailable");
      return response.json() as Promise<ArchiveCatalog>;
    })
    .catch((error: unknown) => {
      sharedRequest = undefined;
      throw error;
    });
  return sharedRequest;
}

export function useArchiveCatalog(active: boolean) {
  const [catalog, setCatalog] = useState<ArchiveCatalog>();
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    if (!active) return;
    let current = true;
    void loadCatalog().then(
      (value) => {
        if (current) {
          setCatalog(value);
          setUnavailable(false);
        }
      },
      () => {
        if (current) setUnavailable(true);
      },
    );
    return () => {
      current = false;
    };
  }, [active]);
  return { catalog, unavailable };
}
