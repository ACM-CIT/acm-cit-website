export interface FacultySponsor {
  name: string;
  designation: string;
  role: string;
  /** Institutional (@cit.edu.in) address only. */
  email: string;
}

export interface OfficeBearer {
  name: string;
  programme: string;
  role: string;
}

export interface PeopleDirectory {
  facultySponsors: FacultySponsor[];
  pastFacultySponsors?: FacultySponsor[];
  officeBearers: {
    /** Academic term, or null when the legacy source does not state it. */
    term: string | null;
    members: OfficeBearer[];
  };
}
