/* A technology is listed only if a named piece of work uses it. No proficiency scores.
   Each group has its own machine in src/stage/mechanisms.ts, in this order. Row 1 of a list is the part with tech: 1. */
export interface Group { id: string; name: string; /** What he builds for it. */ part: string; line: string; tech: [string, string][]; used: [string, string][] }
const P = { studio: ['AI Shorts Studio', '/work/ai-shorts-studio'], vai: ['VAI-4', '/work/vai-4'], watch: ['WatchTogether', '/work/watchtogether'], jy: ['KalyanSevak Jyotish', '/work/kalyansevak-jyotish'], water: ['WaterPaper', '/work/waterpaper'], job: ['Company work', '/#experience'] } as Record<string, [string, string]>;

export const groups: Group[] = [
  { id: 'frontend', name: 'Frontend', part: 'An interface panel', line: 'What people see first, and judge everything else by.',
    tech: [['React', 'Nearly every web interface I have built'], ['Next.js', 'Large apps with roles and protected routes'], ['TypeScript', 'My default for code other people will edit'], ['Vite', 'Builds for my own apps and this site'], ['Tailwind CSS, MUI', 'Product screens, dense tables and forms'], ['Three.js, WebGL', 'Video scenes, and the machine on this page']],
    used: [P.watch, P.studio, P.job] },
  { id: 'backend', name: 'Backend', part: 'Pipes, valves and a pump', line: 'The plumbing nobody looks at until it fails.',
    tech: [['Node.js, Express', 'APIs, schedulers and a full video pipeline'], ['NestJS', 'Module-based APIs in team codebases'], ['Socket.IO', 'Rooms, presence and playback events'], ['WebSocket', 'New message analysis pushed to the phone'], ['WebRTC', 'A shared screen sent straight to each guest'], ['Java, Spring Boot', 'Where I started']],
    used: [P.job, P.vai, P.watch, P.jy] },
  { id: 'ai', name: 'AI and ML', part: 'A network of nodes', line: 'Models are one step in a process that checks them.',
    tech: [['Gemini', 'Structured message analysis with a fixed schema'], ['Groq, llama.cpp', 'Script generation, in the cloud or on my laptop'], ['Claude API', 'Planning reel scenes as validated data'], ['Kokoro ONNX', 'Local text to speech'], ['faster-whisper', 'When each spoken word starts and ends'], ['Python, FFmpeg', 'Audio, encoding and checks on the final file']],
    used: [P.studio, P.vai, P.job] },
  { id: 'database', name: 'Database', part: 'A storage core', line: 'The part that has to be right after everything restarts.',
    tech: [['PostgreSQL, Prisma', 'Business records, schemas and migrations'], ['MongoDB', 'Rooms, orders and device tokens'], ['Supabase', 'Hosted Postgres and sign-in for a CRM'], ['SQLite', 'Run history of the video pipeline'], ['MySQL', 'My first Spring Boot projects']],
    used: [P.job, P.vai, P.watch, P.jy] },
  { id: 'mobile', name: 'Mobile', part: 'A phone in pieces', line: 'Software that has to behave in someone’s palm.',
    tech: [['React Native, Expo', 'The phone app for my WhatsApp assistant'], ['Kotlin', 'A native Android wallpaper service'], ['OpenGL ES, GLSL', 'Water drawn on its own render thread'], ['Firebase Messaging', 'A daily notification at 6 am']],
    used: [P.water, P.vai, P.jy] },
  { id: 'devops', name: 'DevOps', part: 'A small plant', line: 'Getting it out of my laptop, the same way every time.',
    tech: [['GitHub Actions', 'Release builds with a checked download'], ['Docker', 'Image and compose fixes for a team product'], ['Render, Vercel', 'Deploy setup for APIs and web apps'], ['Git', 'Every project here except VAI-4']],
    used: [P.water, P.job] },
];
