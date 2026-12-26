export interface TimelineEntry {
  title: string;
  institution: string;
  unit?: string;
  period: string;
  location?: string;
  note?: string;
}

export interface OfficeHourSlot {
  day: string;
  time: string;
  mode: string;
  note?: string;
}

export interface AcademicProfileLink {
  id: string;
  label: string;
  shortLabel: string;
  value: string;
  url: string;
}

const showOpinions = false;

export const siteConfig = {
  siteTitle: 'Muthaher, A.M.M',
  siteDescription:
    'Academic portfolio of Andi Muflih Marsuq Muthaher, S.T., M.Eng. — Lecturer in Civil Infrastructure Engineering & Architectural Design at Diponegoro University.',
  showOpinions,
  nav: [
    { label: 'Bio', href: '/' },
    { label: 'Publications', href: '/publications' },
    { label: 'Courses', href: '/courses' },
    ...(showOpinions ? [{ label: 'Opinions', href: '/opinions' }] : []),
    { label: 'Appointment', href: '/appointment' },
  ],
  showNotionReferenceLink: false,
  notionPublicationsUrl:
    'https://andimuflihmm.notion.site/82b46cbfe0494a1197198dae22e60ba5?v=e5f3c08e00ca46c080789258980da01e',
};

export const profile = {
  fullName: 'Andi Muflih Marsuq Muthaher',
  displayName: 'Andi Muflih Marsuq Muthaher, S.T., M.Eng.',
  shortName: 'Muthaher, A.M.M.',
  monogram: 'AM',
  role: 'Lecturer',
  program: 'Civil Infrastructure Engineering & Architectural Design',
  department: 'Department of Civil and Planning',
  faculty: 'Vocational School',
  university: 'Diponegoro University',
  city: 'Semarang, Indonesia',
  email: 'andimuflih@lecturer.undip.ac.id',
  // Set to '/images/portrait.jpg' after placing your headshot inside public/images/portrait.jpg
  portraitUrl: '/images/portrait.jpg' as string,
  // Set to '/files/cv.pdf' after placing a static PDF inside public/files/cv.pdf
  cvPdfUrl: '' as string,
  identifiers: {
    orcid: '0009-0002-0341-886X',
    openAlexAuthorId: 'A5116971769',
    googleScholarUser: 'SVRoCj4AAAAJ',
    scopusAuthorId: '60222586800',
    sintaId: '6928264',
    researchGateProfile: 'Andi-Muthaher-2',
  },
  tagline:
    'Transportation and pavement engineering researcher exploring structural layer interactions, sustainable road materials, and life-cycle assessment.',
  // Verified from public ORCID biography (0009-0002-0341-886X)
  biography: [
    'Andi Muflih Marsuq Muthaher is a Lecturer in the Applied Bachelor Program of Civil Infrastructure Engineering and Architectural Design at the Vocational School, Diponegoro University.',
    'He holds a Master of Civil Engineering from Universitas Gadjah Mada (2021) and a Bachelor of Civil Engineering from Universitas Islam Indonesia (2017). His primary research interests are in transportation and pavement engineering.',
    'His work focuses on pavement structural analysis, including topics such as the influence of layer interaction models and horizontal loads on flexible pavement strain responses, alongside sustainable asphalt materials and life-cycle cost evaluation.',
  ],
  researchInterests: [
    'Transportation Engineering',
    'Pavement Structural Analysis',
    'Flexible Pavement Mechanics',
    'Sustainable Road Materials',
    'Life Cycle Assessment & Cost',
    'Construction Equipment Simulation',
  ],
  appointments: [
    {
      title: 'Lecturer',
      institution: 'Diponegoro University',
      unit: 'Department of Civil and Planning · Vocational School',
      period: '2024 – Present',
      location: 'Semarang, Indonesia',
    },
  ] satisfies TimelineEntry[],
  education: [
    {
      title: 'Master of Engineering (M.Eng.) in Civil Engineering',
      institution: 'Universitas Gadjah Mada (UGM)',
      period: '2018 – 2021',
      location: 'Yogyakarta, Indonesia',
    },
    {
      title: 'Bachelor of Engineering (S.T.) in Civil Engineering',
      institution: 'Universitas Islam Indonesia (UII)',
      period: '2012 – 2017',
      location: 'Yogyakarta, Indonesia',
    },
  ] satisfies TimelineEntry[],
  profiles: [
    {
      id: 'scholar',
      label: 'Google Scholar',
      shortLabel: 'Scholar',
      value: 'SVRoCj4AAAAJ',
      url: 'https://scholar.google.co.id/citations?user=SVRoCj4AAAAJ&hl=en',
    },
    {
      id: 'orcid',
      label: 'ORCID',
      shortLabel: 'ORCID',
      value: '0009-0002-0341-886X',
      url: 'https://orcid.org/0009-0002-0341-886X',
    },
    {
      id: 'scopus',
      label: 'Scopus',
      shortLabel: 'Scopus',
      value: '60222586800',
      url: 'https://www.scopus.com/authid/detail.uri?authorId=60222586800',
    },
    {
      id: 'sinta',
      label: 'SINTA',
      shortLabel: 'SINTA',
      value: '6928264',
      url: 'https://sinta.kemdiktisaintek.go.id/authors/profile/6928264',
    },
    {
      id: 'openalex',
      label: 'OpenAlex',
      shortLabel: 'OpenAlex',
      value: 'A5116971769',
      url: 'https://openalex.org/authors/A5116971769',
    },
    {
      id: 'researchgate',
      label: 'ResearchGate',
      shortLabel: 'ResearchGate',
      value: 'Andi-Muthaher-2',
      url: 'https://www.researchgate.net/profile/Andi-Muthaher-2',
    },
  ] satisfies AcademicProfileLink[],
  appointment: {
    bookingUrl: 'https://calendar.app.google/SYekB8RTXJ72MK9m6',
    // Optional: paste your full Google Calendar embed URL ending with `?gv=true`
    // (from Google Calendar -> Appointment schedule -> Share -> Inline booking page)
    embedUrl: '' as string,
    officeLocation: 'Department of Civil and Planning, Vocational School, Diponegoro University, Tembalang, Semarang',
    timezone: 'WIB (UTC+7)',
    typicalDuration: '20–30 minutes per slot',
    officeHours: [
      {
        day: 'Monday – Friday',
        time: 'By appointment via Google Calendar',
        mode: 'In-person or Online (MS Teams / Google Meet)',
        note: 'Available time slots are always kept up to date on the booking calendar.',
      },
    ] satisfies OfficeHourSlot[],
    guidelines: [
      'Select an open time slot directly on the Google Calendar booking page using your institutional or active email address.',
      'Include a short note in the booking description stating your topic (e.g., course question, final project/thesis advising, research collaboration).',
      'For thesis or project advising, please bring or share your latest draft, outline, or specific questions ahead of the meeting.',
      'If you need to reschedule or cancel, please update the calendar invitation early so the slot opens for other students.',
    ],
  },
};
