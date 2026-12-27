export interface DemoPdfSpellingFlag {
  id: string;
  pageNumber: number;
  section: string;
  lineLabel: string;
  misspelledWord: string;
  excerpt: string; // Exact phrase copied from the real PDF line
  note: string;
}

export interface DemoPdfMeta {
  id: string;
  name: string;
  pdfUrl: string;
  size: string;
  fileType: string;
  pageCount: number;
  hasTypoIssue: boolean;
  hasMarginIssue: boolean;
  label: string;
  flags: DemoPdfSpellingFlag[];
}

export const DEMO_PDF_CATALOG: DemoPdfMeta[] = [
  {
    id: 'sample-1',
    name: 'ML_Project_Report.pdf',
    pdfUrl: '/assets/demo-pdfs/ML_Project_Report.pdf',
    size: '7 KB',
    fileType: 'application/pdf',
    pageCount: 2,
    hasTypoIssue: true,
    hasMarginIssue: false,
    label: '5 spelling flags',
    flags: [
      {
        id: 'ml-flag-1',
        pageNumber: 1,
        section: '1. Abstract',
        lineLabel: 'Line 2',
        misspelledWord: 'recogniton',
        excerpt: 'scanning and optical character recogniton under low-light hostel desk conditions.',
        note: 'Possible spelling mistake spotted in the Abstract box.',
      },
      {
        id: 'ml-flag-2',
        pageNumber: 1,
        section: '2. Overview Heading',
        lineLabel: 'Heading',
        misspelledWord: 'Performnce',
        excerpt: '2. Performnce Overview & Baseline Objectives',
        note: 'Possible spelling mistake spotted in section heading.',
      },
      {
        id: 'ml-flag-3',
        pageNumber: 1,
        section: '2. Overview Body',
        lineLabel: 'Line 2',
        misspelledWord: 'algoritms',
        excerpt: 'The baseline algoritms were benchmarked using identical batch sizes and learning-rate warmup',
        note: 'Possible spelling mistake spotted inside paragraph body.',
      },
      {
        id: 'ml-flag-4',
        pageNumber: 2,
        section: '4. Dataset Preparation',
        lineLabel: 'Line 1',
        misspelledWord: 'datasetss',
        excerpt: 'We collected 18,400 labeled page patches drawn from public academic datasetss and',
        note: 'Possible double-letter spelling mistake spotted on Page 2.',
      },
      {
        id: 'ml-flag-5',
        pageNumber: 2,
        section: '5. Final Model Heading',
        lineLabel: 'Heading',
        misspelledWord: 'Evalution',
        excerpt: '5. Final Model Evalution Summary',
        note: 'Possible spelling mistake spotted in section heading.',
      },
    ],
  },
  {
    id: 'sample-2',
    name: 'Event_Poster_Brief.pdf',
    pdfUrl: '/assets/demo-pdfs/Event_Poster_Brief.pdf',
    size: '5 KB',
    fileType: 'application/pdf',
    pageCount: 2,
    hasTypoIssue: true,
    hasMarginIssue: false,
    label: '4 spelling flags',
    flags: [
      {
        id: 'ev-flag-1',
        pageNumber: 1,
        section: '1. Registration Copy',
        lineLabel: 'Line 1',
        misspelledWord: 'Registartion',
        excerpt: 'Early-bird Registartion closes on March 5 at 11:59 PM IST via the festival portal.',
        note: 'Possible spelling mistake spotted in registration notice.',
      },
      {
        id: 'ev-flag-2',
        pageNumber: 1,
        section: '2. Guest Lodging',
        lineLabel: 'Line 1',
        misspelledWord: 'Acomodation',
        excerpt: 'Dedicated hostel Acomodation blocks have been reserved near the North Gate Annex.',
        note: 'Possible spelling mistake spotted in hospitality banner copy.',
      },
      {
        id: 'ev-flag-3',
        pageNumber: 2,
        section: '4. Main Stage Heading',
        lineLabel: 'Heading',
        misspelledWord: 'Schdule',
        excerpt: '4. Main Stage Schdule (Highlights)',
        note: 'Possible spelling mistake spotted in stage schedule heading.',
      },
      {
        id: 'ev-flag-4',
        pageNumber: 2,
        section: '5. Contact Box Heading',
        lineLabel: 'Heading',
        misspelledWord: 'Comittee',
        excerpt: '5. Organizing Comittee Contact Box',
        note: 'Possible spelling mistake spotted in organizer sign-off heading.',
      },
    ],
  },
  {
    id: 'sample-3',
    name: 'Clean_Resume_Alex_Verma.pdf',
    pdfUrl: '/assets/demo-pdfs/Clean_Resume_Alex_Verma.pdf',
    size: '4 KB',
    fileType: 'application/pdf',
    pageCount: 1,
    hasTypoIssue: false,
    hasMarginIssue: false,
    label: 'Clean · 0 flags',
    flags: [],
  },
];

export function findDemoPdfFlagsByName(fileName: string): DemoPdfSpellingFlag[] | null {
  const match = DEMO_PDF_CATALOG.find(
    (entry) => entry.name.toLowerCase() === fileName.toLowerCase()
  );
  return match ? match.flags : null;
}

export function findDemoPdfByName(fileName: string): DemoPdfMeta | undefined {
  return DEMO_PDF_CATALOG.find(
    (entry) => entry.name.toLowerCase() === fileName.toLowerCase()
  );
}
