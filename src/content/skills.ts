/* A technology is listed only if a named piece of work uses it. No proficiency scores. */
import type { PoseName } from '@/stage/motion';
export interface Group { id: Exclude<PoseName, 'home' | 'greet'>; name: string; part: string; line: string; tech: [string, string][]; used: [string, string][] }
const P = { studio: ['AI Shorts Studio', '/work/ai-shorts-studio'], vai: ['VAI-4', '/work/vai-4'], watch: ['WatchTogether', '/work/watchtogether'], jy: ['KalyanSevak Jyotish', '/work/kalyansevak-jyotish'], water: ['WaterPaper', '/work/waterpaper'], job: ['Company work', '/#experience'] } as Record<string, [string, string]>;

export const groups: Group[] = [
  { id: 'interface', name: 'Interface', part: 'The face', line: 'What people see first, and judge everything else by.',
    tech: [['React', 'Nearly every web interface I have built'], ['Next.js', 'Large apps with roles and protected routes'], ['TypeScript', 'My default for code other people will edit'], ['Tailwind CSS, MUI', 'Product screens, dense tables and forms'], ['Vite', 'Builds for my own apps and this site'], ['Three.js, WebGL', 'Video scenes, and the machine on this page']],
    used: [P.watch, P.studio, P.job] },
  { id: 'services', name: 'Services and data', part: 'The frame behind the armour', line: 'The structure nobody looks at until it fails.',
    tech: [['Node.js, Express', 'APIs, schedulers and a full video pipeline'], ['NestJS', 'Module-based APIs in team codebases'], ['PostgreSQL, Prisma', 'Business records, schemas and migrations'], ['MongoDB', 'Rooms, orders and device tokens'], ['Supabase', 'Hosted Postgres and sign-in for a CRM'], ['Java, Spring Boot, MySQL', 'Where I started']],
    used: [P.job, P.vai, P.watch, P.jy] },
  { id: 'ai', name: 'AI and media', part: 'The lantern', line: 'Models are one step in a process that checks them.',
    tech: [['Gemini', 'Structured message analysis with a fixed schema'], ['Groq, llama.cpp', 'Script generation, in the cloud or on my laptop'], ['Claude API', 'Planning reel scenes as validated data'], ['Kokoro ONNX', 'Local text to speech'], ['faster-whisper', 'When each spoken word starts and ends'], ['Python, FFmpeg', 'Audio, encoding and checks on the final file']],
    used: [P.studio, P.vai, P.job] },
  { id: 'realtime', name: 'Real time', part: 'The raised gate', line: 'Keeping separate machines on the same moment.',
    tech: [['Socket.IO', 'Rooms, presence and playback events'], ['WebRTC', 'A shared screen sent straight to each guest'], ['WebSocket', 'New message analysis pushed to the phone'], ['Firebase Messaging', 'A daily notification at 6 am']],
    used: [P.watch, P.vai, P.jy] },
  { id: 'mobile', name: 'Mobile', part: 'The hand', line: 'Software that has to behave in someone’s palm.',
    tech: [['React Native, Expo', 'The phone app for my WhatsApp assistant'], ['Kotlin', 'A native Android wallpaper service'], ['OpenGL ES, GLSL', 'Water drawn on its own render thread'], ['Git, GitHub Actions', 'Release builds with a checked download']],
    used: [P.water, P.vai] },
];
