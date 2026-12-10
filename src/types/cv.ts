export interface CVContact {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedin?: string;
  portfolio?: string;
}

export interface CVExperience {
  title: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  bullets: string[];
  /** CV Builder only */
  current?: boolean;
  description?: string;
}

export interface CVEducation {
  degree: string;
  fieldOfStudy?: string;
  institution: string;
  location?: string;
  graduationDate?: string | null;
  details?: string | null;
  /** CV Builder only */
  startDate?: string;
  endDate?: string;
  description?: string;
}

export interface CVSkills {
  technical: string[];
  soft: string[];
}

export interface CVCertification {
  name: string;
  issuer?: string;
  date?: string | null;
  credentialId?: string;
  url?: string;
}

export interface CVLanguage {
  language: string;
  proficiency: string;
}

export interface CVLeadership {
  title: string;
  organization: string;
  location?: string;
  startDate: string;
  endDate: string;
  bullets: string[];
}

export interface CVProject {
  name: string;
  role?: string;
  url?: string;
  startDate?: string;
  endDate?: string;
  bullets?: string[];
}

export interface GeneratedCV {
  contact: CVContact;
  summary: string;
  experience: CVExperience[];
  education: CVEducation[];
  skills: CVSkills;
  certifications?: CVCertification[];
  languages?: CVLanguage[];
  leadership?: CVLeadership[];
  projects?: CVProject[];
  isEntryLevel?: boolean;
  photoUrl?: string;
  themeColor?: string;
  colorTemplate?: string;
  /** "compact": the PDF is set with tighter spacing from the start (the builder's Compact look). */
  density?: "compact";
  /** Locale the CV is written in (e.g. "en", "tr"). Older CVs don't have it. */
  language?: string;
}
