/* Identity, education and contact. Source: resume PDF, January 2026 edition. */
export const profile = {
  name: 'Vaibhav Katkar',
  role: 'Full-stack developer and AI application builder',
  place: 'Pune, India',
  intro: 'I build web platforms, mobile apps and AI tools, from the screen someone touches to the record that has to survive.',
  email: 'vaibhav.katkar@indiraicem.ac.in',
  linkedin: 'https://www.linkedin.com/in/vaibhav-katkar-b27822315',
  github: [
    { label: 'Current projects', user: 'vaibhav963963-netizen', url: 'https://github.com/vaibhav963963-netizen' },
    { label: 'Earlier projects', user: 'Vaibhav996633', url: 'https://github.com/Vaibhav996633' },
  ],
  resume: { file: '/Vaibhav-Katkar-Resume.pdf', edition: 'January 2026' },
} as const;

/** The profile the scan ends in. Interests and the last sentence come from the resume. */
export const about = {
  title: 'Hi, I\u2019m Vaibhav.',
  rows: [
    ['Who I am', 'A developer from Pune, studying for a Master of Computer Application at Indira University. CGPA 8.58, expected 2026.'],
    ['Full-stack development', 'At Qloax I build product software with a team: a school ERP, an interview-practice platform, a CRM for loan agents and an Instagram publishing tool. I work on the interface, the API behind it and the database under that.'],
    ['AI application development', 'AI Shorts Studio, my own project, turns a topic into a narrated short video. It plans the story, makes the pictures and the voice, and cuts the film, all on my own laptop.'],
    ['How I build', 'Give me a rough idea. I work out the parts and make them fit. When something breaks, I find the cause before I change the code.'],
    ['Interests and ambitions', 'Strategy and open-world games, sci-fi films and thrillers. I want to build efficient software that scales, and keep solving harder problems in a professional team.'],
  ],
} as const;
