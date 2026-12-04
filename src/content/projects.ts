/* Project facts. Each claim was checked against the repository it describes. See CONTENT-INVENTORY.md. */

export interface DiagramNode { id: string; x: number; y: number; label: string; sub?: string; hot?: boolean; dashed?: boolean }
export interface Diagram { w: number; h: number; nodes: DiagramNode[]; /** The last field picks the bend: leave downwards first, or arrive from below. */
  edges: [string, string, string?, ('down' | 'up')?][]; caption: string }
export interface Shot { src: string; w: number; h: number; alt: string; cap: string }
export interface Project {
  slug: string; name: string; kind: string; status: string; line: string; stack: string[];
  links: { label: string; url: string }[]; diagrams: Diagram[]; gallery: Shot[]; note?: string;
}

const REPO = 'https://github.com/vaibhav963963-netizen';

export const projects: Project[] = [
  {
    slug: 'ai-shorts-studio', name: 'AI Shorts Studio', kind: 'Personal project', status: 'Works on my laptop, publishing stays manual',
    line: 'Type a topic. Get a narrated vertical film, rendered on one laptop.',
    stack: ['Node.js', 'Three.js', 'WebGL', 'Python', 'Kokoro ONNX', 'faster-whisper', 'llama.cpp', 'Groq', 'Gemini', 'Headless Chrome', 'FFmpeg', 'SQLite'],
    links: [{ label: 'Source on GitHub', url: `${REPO}/CineForge-AI` }],
    diagrams: [
      { w: 1000, h: 360, caption: 'One job, from topic to checked MP4. The gates are where a script can be stopped.',
        nodes: [{ id: 't', x: 80, y: 80, label: 'Topic' }, { id: 's', x: 260, y: 80, label: 'Script', sub: 'language model' }, { id: 'g', x: 450, y: 80, label: 'Ten gates', sub: 'facts, language…', hot: true }, { id: 'r', x: 450, y: 190, label: 'Needs review', sub: 'I edit it', dashed: true },
          { id: 'n', x: 650, y: 80, label: 'Narration', sub: 'Kokoro' }, { id: 'w', x: 850, y: 80, label: 'Word timing', sub: 'faster-whisper' }, { id: 'b', x: 850, y: 300, label: 'Shot plan', sub: 'CineForge', hot: true }, { id: 'f', x: 560, y: 300, label: 'Frames', sub: 'Chrome, Three.js' }, { id: 'm', x: 260, y: 300, label: 'MP4', sub: 'FFmpeg and check', hot: true }],
        edges: [['t', 's'], ['s', 'g'], ['g', 'n', 'pass'], ['g', 'r', 'fail'], ['n', 'w'], ['w', 'b'], ['b', 'f'], ['f', 'm']] },
      { w: 1000, h: 320, caption: 'Inside CineForge, planning is separate from drawing. One plan can be rendered in any style.',
        nodes: [{ id: 'l', x: 90, y: 160, label: 'Narration', sub: 'one line' }, { id: 'e', x: 290, y: 160, label: 'Events', sub: 'who, what, where' }, { id: 's', x: 490, y: 160, label: 'Shots', sub: '3 to 6 per line', hot: true }, { id: 'k', x: 690, y: 75, label: 'Keyframes', sub: 'camera, action' }, { id: 'y', x: 690, y: 245, label: 'Style', sub: 'one of six' }, { id: 'r', x: 900, y: 160, label: 'Stage', sub: 'Three.js', hot: true }],
        edges: [['l', 'e'], ['e', 's'], ['s', 'k'], ['s', 'y'], ['k', 'r'], ['y', 'r']] },
    ],
    gallery: [
      { src: '/media/studio/ui-library.webp', w: 1440, h: 900, alt: 'Video library screen with three finished vertical videos', cap: 'The video library, with the settings each film was made with' },
      { src: '/media/studio/ui-quality.webp', w: 1440, h: 900, alt: 'Quality inspector scoring a video 90 out of 100 and blocking publication', cap: 'The inspector blocks a film that scored 90, because one check failed' },
      { src: '/media/studio/ui-characters.webp', w: 1440, h: 900, alt: 'Character roster with two low-poly lead characters', cap: 'Lead characters, modelled in code' },
      { src: '/media/studio/ui-jobs.webp', w: 1440, h: 900, alt: 'Job history table with per-stage timings', cap: 'Every job keeps its real stage timings' },
    ],
  },
  {
    slug: 'vai-4', name: 'VAI-4', kind: 'Personal project', status: 'Private prototype, one user',
    line: 'A WhatsApp assistant that tells me who is waiting.',
    stack: ['React Native', 'Expo', 'TypeScript', 'Node.js', 'Express', 'PostgreSQL', 'Gemini', 'WebSocket'],
    links: [], note: 'These are real screens of the app, running with invented contacts and messages.',
    diagrams: [{ w: 1000, h: 330, caption: 'A person sits between every suggestion and every sent message.',
      nodes: [{ id: 'w', x: 90, y: 85, label: 'WhatsApp' }, { id: 'b', x: 310, y: 85, label: 'Backend', sub: 'Express' }, { id: 'g', x: 550, y: 85, label: 'Gemini', sub: 'fixed schema', hot: true }, { id: 'p', x: 790, y: 85, label: 'PostgreSQL', sub: 'analysis' }, { id: 'a', x: 790, y: 250, label: 'Phone app', sub: 'React Native' }, { id: 'm', x: 430, y: 250, label: 'I approve', sub: 'one tap', hot: true }],
      edges: [['w', 'b'], ['b', 'g'], ['g', 'p'], ['p', 'a'], ['a', 'm', 'suggested reply'], ['m', 'b', 'send']] }],
    gallery: [
      { src: '/media/vai/home.webp', w: 720, h: 1558, alt: 'VAI-4 home screen with a briefing and four counters', cap: 'The daily briefing' },
      { src: '/media/vai/chats.webp', w: 720, h: 1558, alt: 'Conversation list with three chats marked for reply', cap: 'Conversations that need me' },
      { src: '/media/vai/chat.webp', w: 720, h: 1558, alt: 'A chat with suggested replies above the keyboard', cap: 'Suggested replies, sent on tap' },
      { src: '/media/vai/contacts.webp', w: 720, h: 1558, alt: 'Contacts directory showing a pending task', cap: 'What I owe each person' },
    ],
  },
  {
    slug: 'watchtogether', name: 'WatchTogether', kind: 'Personal project', status: 'Prototype',
    line: 'A private room where two or three people watch the same screen.',
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Zustand', 'Node.js', 'Express', 'Socket.IO', 'WebRTC', 'MongoDB'],
    links: [{ label: 'Source on GitHub', url: `${REPO}/WatchTogether` }], note: 'Captured from three browsers in one real session. The names are invented.',
    diagrams: [{ w: 1000, h: 400, caption: 'The server introduces the browsers. After that, video never passes through it.',
      nodes: [{ id: 'h', x: 130, y: 70, label: 'Host', sub: 'shares a screen', hot: true }, { id: 's', x: 500, y: 225, label: 'Server', sub: 'Socket.IO' }, { id: 'g', x: 870, y: 70, label: 'Guests', sub: 'up to two', hot: true }, { id: 'm', x: 500, y: 355, label: 'MongoDB', sub: 'rooms, chat' }],
      edges: [['h', 'g', 'video, straight across (WebRTC)'], ['h', 's', 'offer', 'down'], ['s', 'g', 'answer, presence', 'up'], ['s', 'm']] }],
    gallery: [
      { src: '/media/watch/room-host.webp', w: 1600, h: 900, alt: 'Host’s browser with the shared screen and three participants', cap: 'The host’s browser' },
      { src: '/media/watch/room-guest.webp', w: 1600, h: 900, alt: 'Guest’s browser showing the same picture', cap: 'A guest’s browser, same moment' },
      { src: '/media/watch/lobby.webp', w: 1600, h: 900, alt: 'Waiting room with a room code and participants', cap: 'The lobby, with its room code' },
      { src: '/media/watch/landing.webp', w: 1600, h: 900, alt: 'WatchTogether landing page', cap: 'The landing page' },
    ],
  },
  {
    slug: 'kalyansevak-jyotish', name: 'KalyanSevak Jyotish', kind: 'Client project, team', status: 'Team delivery, I owned specific parts',
    line: 'An Android app for ordering Vedic astrology services.',
    stack: ['React Native', 'Expo', 'Node.js', 'Express', 'MongoDB', 'Firebase Cloud Messaging', 'Cashfree', 'Cloudinary'],
    links: [{ label: 'Legal site source', url: `${REPO}/kalyansevak-legal` }], note: 'These are the team’s design screens with sample names and prices, not captures of the live app.',
    diagrams: [{ w: 1000, h: 320, caption: 'The notification path I built. The scheduled message goes out once a day, manual ones at any time.',
      nodes: [{ id: 'c', x: 100, y: 80, label: 'Scheduler', sub: '6 am, once a day', hot: true }, { id: 'a', x: 100, y: 240, label: 'Administrator', sub: 'manual message' }, { id: 'p', x: 360, y: 160, label: 'Push service', sub: 'Node.js', hot: true }, { id: 't', x: 620, y: 245, label: 'Device tokens', sub: 'MongoDB' }, { id: 'f', x: 620, y: 80, label: 'Firebase', sub: 'messaging' }, { id: 'd', x: 880, y: 80, label: 'Phones' }],
      edges: [['c', 'p'], ['a', 'p'], ['t', 'p'], ['p', 'f'], ['f', 'd']] }],
    gallery: [
      { src: '/media/jyotish/home.webp', w: 585, h: 1266, alt: 'Home screen design with four services', cap: 'Home' },
      { src: '/media/jyotish/form.webp', w: 585, h: 1266, alt: 'New kundli form design', cap: 'Birth details' },
      { src: '/media/jyotish/orders.webp', w: 585, h: 1266, alt: 'Orders list design', cap: 'Orders' },
      { src: '/media/jyotish/pay.webp', w: 585, h: 1266, alt: 'Payment summary design', cap: 'Payment' },
    ],
  },
  {
    slug: 'waterpaper', name: 'Live WaterPaper', kind: 'Personal project', status: 'Runs as an installable APK',
    line: 'An Android wallpaper where the water knows which way is down.',
    stack: ['Kotlin', 'Android WallpaperService', 'OpenGL ES', 'GLSL', 'React Native bridge', 'GitHub Actions'],
    links: [{ label: 'Source on GitHub', url: `${REPO}/water` }], note: 'The water here is the app’s own solver, ported to this page.',
    diagrams: [{ w: 1000, h: 340, caption: 'The wallpaper service owns its own thread and lifecycle. The app only changes settings.',
      nodes: [{ id: 'a', x: 90, y: 80, label: 'App', sub: 'preview, settings' }, { id: 'p', x: 310, y: 80, label: 'Preferences', sub: 'shared store' }, { id: 'n', x: 90, y: 260, label: 'Sensors', sub: 'tilt and shake' }, { id: 'f', x: 310, y: 260, label: 'Filter', sub: 'low-pass, cooldown' }, { id: 's', x: 550, y: 170, label: 'Fluid engine', sub: 'SPH particles', hot: true }, { id: 'g', x: 740, y: 170, label: 'GL thread', sub: 'OpenGL ES' }, { id: 'w', x: 920, y: 170, label: 'Wallpaper', hot: true }],
      edges: [['a', 'p'], ['p', 's'], ['n', 'f'], ['f', 's', 'gravity'], ['s', 'g'], ['g', 'w']] }],
    gallery: [],
  },
];

export interface EarlyProject { name: string; what: string; stack: string; links: { label: string; url: string }[] }
/** From the resume. */
export const earlier: EarlyProject[] = [
  { name: 'Voidyx', what: 'A library of 50+ web animations with live previews and settings you can change as they run.', stack: 'React, Vite, Three.js, WebGL, Canvas', links: [{ label: 'Visit', url: 'https://voidyx.netlify.app/' }, { label: 'Source', url: 'https://github.com/Vaibhav996633/Voidyx' }] },
  { name: 'Tech for Safety', what: 'The frontend of a road-accident reporting system, with GPS, maps and charts.', stack: 'React, Material UI, Leaflet, Chart.js', links: [{ label: 'Source', url: 'https://github.com/Vaibhav996633/Tech-for-Safety-A-Citizen-Enabled-Complaint-System-to-Report-and-Respond-to-Road-Accidents' }] },
  { name: 'Cricket Score Record System', what: 'Live scores, match history and points tables, fed by an API and web scraping.', stack: 'Java, Spring Boot, MySQL', links: [] },
  { name: 'Pet Care, Cure Essentials', what: 'Pet profiles, health records and a small shop in one web app.', stack: 'React, MongoDB, REST APIs', links: [] },
];
export const projectBySlug = (s?: string) => projects.find((p) => p.slug === s);
