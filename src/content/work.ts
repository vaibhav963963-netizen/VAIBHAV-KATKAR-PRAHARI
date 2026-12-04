/* Company work at Qloax. Month ranges are the first and last month of Vaibhav's own commits in that repository,
   and every contribution line is taken from those commits. The internship dates are the ones Vaibhav supplied. */
export interface WorkItem { id: string; name: string; what: string; from: string; to: string | null; mine: string[]; stack: string[] }

export const employer = {
  name: 'Qloax',
  since: 'November 2025',
  term: { from: '26 November 2026', to: '20 April 2027' },
} as const;

export const work: WorkItem[] = [
  { id: 'dsa-crm', name: 'DSA CRM', from: '2026-10', to: null,
    what: 'A CRM for loan agents who work with non-bank lenders. Still in development, tested on synthetic data.',
    mine: ['Leads, dashboards, loan applications and document checklists', 'The portal for partner agents, staff sign-in, invitations and user administration', 'API modules for lead origination, CRM records and the platform itself', 'Fixes from security audits and manual test rounds'],
    stack: ['React', 'Vite', 'MUI', 'TypeScript', 'Express', 'PostgreSQL', 'Supabase', 'Zod'] },
  { id: 'instagram-agent', name: 'Instagram Content Agent', from: '2026-11', to: '2026-11',
    what: 'Drafts carousels, reels and stories. Nothing is published until a person approves that exact version.',
    mine: ['The reels studio: brief, script, teleprompter, video check and approval', 'The worker that turns a script plan from Claude into browser frames and an FFmpeg reel', 'Generation jobs, signed uploads and the approvals queue', 'Database migrations, with backup and restore steps'],
    stack: ['Next.js', 'NestJS', 'Prisma', 'PostgreSQL', 'Claude API', 'Playwright', 'FFmpeg'] },
  { id: 'qloax-site', name: 'Qloax website', from: '2026-11', to: '2026-11',
    what: 'The company’s own site.', mine: ['A visual pass over the home page, project pages, navigation and forms'], stack: ['Next.js', 'TypeScript'] },
  { id: 'skillitrix', name: 'SkillitriX', from: '2026-06', to: '2026-10',
    what: 'A platform for practising hiring assessments and interviews, also known as InterVu AI.',
    mine: ['The screen candidates sit a test in, with session recovery and offline sync', 'The candidate dashboard, test catalogue and results pages', 'Admin tools for exam templates, blueprints and hand-written questions', 'Parts of the API that assembles a test from its template'],
    stack: ['Next.js', 'TypeScript', 'Tailwind CSS', 'NestJS', 'Prisma'] },
  { id: 'school-erp', name: 'School ERP', from: '2025-11', to: '2026-07',
    what: 'Runs a school with several branches: enquiries, admissions, student records, staff, fees and transport.',
    mine: ['Student profiles, timetable and calendar screens', 'The admissions enquiry flow, including a public form opened from a QR code', 'Payroll, attendance and staff screens, with changes to the HR API behind them', 'The super-admin console and route guards that check a user’s role before a page opens'],
    stack: ['Next.js', 'TypeScript', 'Tailwind CSS', 'SWR', 'Node.js', 'Express', 'PostgreSQL'] },
];
export const month = (ym: string) => new Date(`${ym}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
export const range = (w: WorkItem) => (w.to === null ? `${month(w.from)} to now` : w.to === w.from ? month(w.from) : `${month(w.from)} to ${month(w.to)}`);
