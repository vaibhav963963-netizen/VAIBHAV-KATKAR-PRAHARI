/* Case-study text. Statuses and numbers were read from the repositories and their own logs on 4 December 2026. */
export type Status = 'Working' | 'Prototype' | 'In progress' | 'Planned';
export interface Case {
  cover: { id: string; w: number; h: number; alt: string };
  category: string; teaser: string; tech: string;
  overview: string; objective: string; mine: string;
  features: [string, Status, string?][];
  pipeline?: [string, string, Status][];
  challenges: { t: string; was: string; did: string }[];
  next: string[];
}

export const cases: Record<string, Case> = {
  'ai-shorts-studio': {
    cover: { id: 'studio', w: 2100, h: 1000, alt: 'Five frames from films made in the studio, side by side: a western street, a solar nebula, a paper map, Earth’s core and a kitchen' },
    category: 'AI video production', teaser: 'Type a topic, get a narrated vertical film. Script, voice, shots and rendering all happen on one laptop.', tech: 'Node.js, Python, Three.js, FFmpeg',
    overview: 'You give it a question such as “how was Earth born?” and a style. It writes a short script, checks the facts it can check, speaks it, plans the camera for every line, draws every frame and hands back a finished vertical film. CineForge is the part that decides what the camera should do.',
    objective: 'Most AI video tools send your idea to someone else’s server and hand back a clip you cannot inspect. I wanted the whole chain on my own machine, where each step can be read, stopped and corrected.',
    mine: 'I designed and built all of it alone: the pipeline, the dashboard, the script checks, CineForge, the renderer and the scheduler.',
    features: [
      ['Script writing in English, Hindi and Hinglish, with a local model or Groq or Gemini', 'Working'], ['Ten gates a script must pass, with every claim listed for me to tick', 'Working'], ['Narration with Kokoro and word timing with faster-whisper', 'Working'],
      ['Six visual styles drawn with Three.js and canvas', 'Working'], ['Frame-exact capture, sound mix and an independent check of the final file', 'Working'], ['CineForge shot planning, kept behind a switch', 'Prototype', 'Full test films exist in all six styles. Two of the six still need a human review.'],
      ['Scheduled production with checkpoints and retries', 'In progress', 'Two films went from topic to YouTube by themselves. Most unattended runs still stop before rendering.'], ['Photographic backgrounds from a local image model', 'In progress'], ['Finding topics from trends', 'Planned', 'Today topics come from a list I write.'],
    ],
    pipeline: [['Topic', 'From my own list. Trend discovery is only a setting so far.', 'Working'], ['Script', 'Planned, written, proof-read and fitted to length.', 'Working'], ['Checks', 'Ten gates on the final saved text. One failure stops it.', 'Working'], ['Shot plan', 'CineForge turns lines into events, then timed shots.', 'Prototype'], ['Voice and sound', 'Kokoro speaks, faster-whisper finds each word.', 'Working'], ['Render', 'Headless Chrome draws frame by frame, FFmpeg joins.', 'Working'], ['Quality', 'A separate pass inspects the finished file.', 'Working'], ['Publish', 'Waits for me by default. The unattended path is still unreliable.', 'In progress']],
    challenges: [
      { t: 'Scripts that were checked, then changed', was: 'Five separate model passes could rewrite a line after it had passed its checks. The check was true, the final text was not.', did: 'Every gate now runs once, on the final saved text, and the fact review runs again after each rewrite.' },
      { t: 'A king in a vaccine script', was: 'Real names used as examples in the writing rules leaked into unrelated films. Sher Shah Suri turned up in a script about vaccines.', did: 'I removed the examples, added a regression test, and the studio now flags names that belong to another topic’s fact file.' },
      { t: 'A good score hiding a bad fault', was: 'A film could score 90 out of 100 with no narration in one scene.', did: 'A failed gate blocks publication whatever the total says. The screenshot of that exact case is in the gallery.' },
    ],
    next: ['Make the unattended run dependable before adding anything new to it.', 'Better close-ups and less simple figures in CineForge.', 'A person will keep reading every script. Hindi grammar from a small model is not reliable.'],
  },
  'vai-4': {
    cover: { id: 'vai', w: 1300, h: 1560, alt: 'Two phones showing VAI-4: a list of conversations that need a reply, and the daily briefing' },
    category: 'Mobile, AI assistant', teaser: 'A WhatsApp assistant that tells me who is waiting for an answer, and never sends one by itself.', tech: 'React Native, Express, PostgreSQL, Gemini',
    overview: 'Messages arrive, and the app works out which ones need me. It shows a short briefing, marks the chats that are waiting, remembers what I promised and offers three replies to choose from.',
    objective: 'Chats bury promises. “I’ll send it tomorrow” scrolls away, and so does the birthday someone mentioned in passing. I wanted a list I could trust more than my memory.',
    mine: 'I designed and built it alone, for my own account: the phone app, the server, the database and the analysis.',
    features: [['Daily briefing and counters for replies, birthdays and follow-ups', 'Working'], ['Each message analysed into fixed fields: needs a reply, urgency, promise, birthday', 'Working'], ['Suggested replies, sent only when I tap one', 'Working'], ['Contacts with the last exchange and what I owe each person', 'Working'], ['Live updates to the phone over WebSocket', 'Working'], ['Raw messages deleted on a timer, 24 hours by default', 'Working'], ['The connection to WhatsApp', 'Prototype', 'It uses an unofficial linked-device library. Fine for one person’s experiment, not for a product.']],
    challenges: [
      { t: 'An AI answer a program can use', was: 'Free text from a model cannot be sorted, counted or trusted in a list.', did: 'Gemini must answer in a fixed schema with a limited set of values. Anything else is rejected, and if the service is down a plain fallback takes its place.' },
      { t: 'Helpful without becoming me', was: 'An assistant that replies on its own can do damage in one message.', did: 'There is a person between every suggestion and every sent message. The server has no path that sends a suggestion without an approval.' },
      { t: 'Reading private chats, keeping little', was: 'The analysis needs the message. The archive does not.', did: 'An hourly job deletes raw messages past their time. What stays is the short analysis.' },
    ],
    next: ['It stays private. The code handles real conversations.', 'One user only. Accounts and several devices would be a different project.', 'A supported messaging API would be the first change if it ever became a product.'],
  },
  watchtogether: {
    cover: { id: 'watch', w: 1800, h: 1180, alt: 'Two browser windows in the same WatchTogether room, host and guest, showing the same picture of Earth and the Moon' },
    category: 'Real-time web', teaser: 'A private room where two or three people watch the same screen, with the video going straight between browsers.', tech: 'React, Node.js, Socket.IO, WebRTC',
    overview: 'One person opens a room and shares a short code. Friends join the lobby, the host starts the session and shares a screen, and everyone sees the same moment.',
    objective: 'Counting “three, two, one, play” over a phone call never works. I wanted to learn how to keep several browsers on the same moment.',
    mine: 'I designed and built it alone, both the web client and the server.',
    features: [['Accounts, room codes and a lobby', 'Working'], ['Screen sharing from the host to each guest over WebRTC', 'Working'], ['Presence: who is in the room, live', 'Working'], ['Validation, rate limits and API documentation', 'Working'], ['Play, pause and seek controlled by the host', 'In progress', 'The server has them and checks the host on every event. The web client does not use them yet.'], ['Room chat', 'In progress', 'Messages are stored and delivered, but the panel shows empty bubbles. The server and the client disagree on one field name.'], ['Strict networks', 'Planned', 'It uses public STUN servers only. Some networks need a TURN relay.']],
    challenges: [
      { t: 'Getting the server out of the way', was: 'Sending video through my server would cost bandwidth and add delay.', did: 'The browsers connect directly. The server passes the connection offers along and never touches the picture.' },
      { t: 'One room, several private connections', was: 'Three people in a room need separate one-to-one connections, and everyone hears the room’s signals.', did: 'Every offer carries the person it is meant for. The other browsers ignore it.' },
      { t: 'A hidden button is not a permission', was: 'Hiding a control from guests does not stop someone sending the event.', did: 'The server checks who the host is on every control event.' },
    ],
    next: ['Fix the chat field and retest it with three people.', 'Connect the client to the playback events that already exist.', 'I have not load-tested it. Rooms are limited to three people by design.'],
  },
  'kalyansevak-jyotish': {
    cover: { id: 'jyotish', w: 1800, h: 1300, alt: 'Three phone screens from the team’s design files against a sunrise: a birth details form, the home screen and an orders list' },
    category: 'Client work, team', teaser: 'An Android app for ordering astrology services. My part wakes up at six every morning.', tech: 'Node.js, MongoDB, Firebase, Cashfree',
    overview: 'An astrologer’s clients order charts, matchmaking and ceremonies in the app, pay, and receive the result. Every morning at six, registered phones get the day’s panchang, the traditional almanac.',
    objective: 'Orders came in by phone call and message. The client wanted one place to order, pay and receive the result.',
    mine: 'This was a team project and a teammate wrote most of the backend. I built the daily panchang notification from end to end, fixed parts of the Cashfree payment code, added signed direct uploads, and made the public site with the privacy, refund and account-deletion pages.',
    features: [['Daily panchang at 6 am: device tokens, schedule, batching, clean-up of dead tokens', 'Working', 'My part'], ['Manual broadcast for the administrator, with a dry run first', 'Working', 'My part'], ['Signed uploads straight to Cloudinary', 'Working', 'My part'], ['Legal and support website', 'Working', 'My part'], ['Cashfree payments', 'In progress', 'Switches between sandbox and production by configuration. I make no claim about live payments.'], ['Ordering, accounts and the rest of the app', 'Working', 'The team’s work']],
    challenges: [
      { t: 'Exactly once, every morning', was: 'If a scheduler fires twice, or a failed run is retried, people get the same message twice.', did: 'The day’s record is the lock. Its date must be unique, so the first run to write it wins and a second one stops.' },
      { t: 'Letting the administrator speak without breaking the schedule', was: 'A manual message sent at noon must not cancel tomorrow’s automatic one, or count as today’s.', did: 'Manual sends use their own lock and their own history. They never touch the six o’clock run.' },
      { t: 'Phones that no longer exist', was: 'People uninstall, change phones, and their tokens stay behind.', did: 'Messages go out in batches, and every token Firebase reports as invalid is removed on the spot.' },
    ],
    next: ['The backend belongs to the client, so it is not linked here.', 'The screens shown are the team’s design files with sample names and prices. They are not captures of the live app.'],
  },
  waterpaper: {
    cover: { id: 'water', w: 1300, h: 1560, alt: 'A tilted phone with bright blue water lying level inside it' },
    category: 'Native Android, graphics', teaser: 'A live wallpaper where the water knows which way is down.', tech: 'Kotlin, OpenGL ES, GLSL',
    overview: 'Tilt the phone and the water runs to the low side. Shake it and drops break off and fall back. Lock it and everything stops. The wallpaper is a native Android service, so it keeps going when the app is closed.',
    objective: 'A live wallpaper has to look alive, then get out of the way. It runs behind every other app, so wasted work is wasted battery.',
    mine: 'I designed and built it alone: the fluid engine, the renderer, the sensors, the app around them and the release process.',
    features: [['Native wallpaper service with its own OpenGL ES render thread', 'Working'], ['A second wallpaper with sticks floating on the water', 'Working'], ['In-app preview with colour, volume, gravity and splash controls', 'Working'], ['Stops drawing and listening when the screen is off or covered', 'Working'], ['Updates that check the download before installing', 'Working'], ['38 automated tests of the physics, settings, power and update rules', 'Working', 'They run a JavaScript copy of the solver, not the Kotlin itself.'], ['Play Store release', 'Planned', 'Today you install the APK yourself.']],
    challenges: [
      { t: 'Learning to be still', was: 'On a flat table the water trembled. Tiny sensor noise kept waking the particles.', did: 'The engine has three states, active, settling and sleeping, and needs a deliberate tilt to wake up.' },
      { t: 'Particles that look like water', was: 'Particles drawn one by one look like a bag of marbles.', did: 'Each one is drawn as a soft blob, and a threshold turns the overlap into one surface.' },
      { t: 'Testing something you have to shake', was: 'I cannot tilt a phone inside an automated test.', did: 'The tests check the rules instead: water moves to the low side, drops merge back, nothing turns into NaN after a long run.' },
    ],
    next: ['Testing on more phones. I tuned it on one.', 'A store release, once that is done.'],
  },
};
