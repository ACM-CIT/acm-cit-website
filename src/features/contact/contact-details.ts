export interface ContactChannel {
  label: string;
  value: string;
  href: string;
}

export interface CampusLocationInfo {
  institution: string;
  department: string;
  locality: string;
  coordinatePurpose: string;
  plusCode: string;
  latitude: number;
  longitude: number;
  coordinatesLabel: string;
  googleMapsHref: string;
  openStreetMapHref: string;
}

export function buildContactChannels(
  sponsors: readonly { name: string; email: string }[],
): ContactChannel[] {
  return sponsors.map(({ name, email }) => ({
    label: name,
    value: email,
    href: `mailto:${email}`,
  }));
}

/**
 * Campus marker verified separately from the legacy embed viewport centre.
 */
export const CAMPUS_LOCATION: CampusLocationInfo = {
  institution: "Coimbatore Institute of Technology",
  department: "Department of Computer Science and Engineering & Information Technology",
  locality:
    "Civil Aerodrome Post, Vidya Nagar / Avinashi Road, Coimbatore, Tamil Nadu 641014, India",
  coordinatePurpose:
    "This supplied coordinate marks the campus centre, not a verified gate or vehicle-entrance waypoint.",
  plusCode: "7J3V22HG+2V",
  latitude: 11.02752,
  longitude: 77.02724,
  coordinatesLabel: "11.02752\u00b0 N, 77.02724\u00b0 E",
  googleMapsHref: "https://www.google.com/maps/search/?api=1&query=11.02752,77.02724",
  openStreetMapHref:
    "https://www.openstreetmap.org/?mlat=11.02752&mlon=77.02724#map=17/11.02752/77.02724",
};
