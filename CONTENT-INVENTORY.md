# Content inventory

What the site says about you, where it came from, and what still needs your answer. Checked on 5 December 2026.

## Needs your answer

1. **Internship dates.** The site says "Since November 2025" and "Current internship term: 26 November 2026 to 20 April 2027". The term is what you gave. "Since" is your first commit in the School ERP repository, 28 November 2025. If you meant 2025 to 2026, change `employer` in `src/content/work.ts`.
2. **Company permission.** DSA CRM and the Instagram Content Agent are not on Qloax's public site. The descriptions are general, with no customer data, code or screenshots. Check that Qloax is happy for them to be named.
3. **Client permission.** The KalyanSevak Jyotish screens are the team's design files. Check that the client and the designer are happy to see them here.
4. **First-person text.** The case studies (`src/content/cases.ts`), parts of About and the line "Nothing is listed that I cannot explain" are my wording. The facts in them were checked, the voice was not. Read them and change what is not true for you.
5. **"I designed and built it alone."** Git history supports this for AI Shorts Studio, WaterPaper and WatchTogether. VAI-4 has no Git history.
6. **MCA.** The resume says "expected 2026". Update it if you have finished.
7. **Email.** The college address from the resume is used. You may lose it after graduating.

## A bug I found in WatchTogether

Chat bubbles are empty. The server sends the text as `message` (`BE/src/socket/chat.socket.js`), and the client reads `msg.text` (`FE/src/features/watchroom/components/ChatPanel.tsx`). I did not change that repository. The case study lists room chat as "In progress" with the reason. Change that line in `cases.ts` after you fix and retest it.

## Where the brief and the code disagree

| Project | Brief | What the code shows | The site uses |
|---|---|---|---|
| VAI-4 | NestJS, Prisma, Supabase | Express, PostgreSQL through `pg`, Gemini | The code |
| WaterPaper | Live wallpaper possibly planned | Two native Kotlin wallpaper services with OpenGL ES | The code |
| WatchTogether | Synchronised playback | The server has play, pause and seek. The client does not use them yet, it shares the host's screen | Both, stated plainly |

## Statuses shown in the case studies

| Claim | Where it was read |
|---|---|
| AI Shorts Studio: two films published unattended, most runs stop before rendering | `logs/automation/automation.db`: 18 runs, 2 published, 14 stopped for good, 2 waiting. 3 reached rendering |
| Topics from trends: planned | `automation/settings.mjs` has the option, nothing implements it |
| CineForge: prototype, behind a switch | `CINEFORGE_ENABLED=false` in `.env.example`. Six test films, two marked for human review |
| The challenges (checked then changed, the king in a vaccine script) | `docs/script-pipeline.md`, root causes 1 and 2 |
| VAI-4 never sends by itself | Only two routes call `sendMessage`: manual send and approve |
| Jyotish once-a-day lock, separate manual lock, token clean-up | `dailyPanchangPushService.js` and your commit of 20 October 2026 |
| WaterPaper is a native wallpaper today, not a plan | Two Kotlin `WallpaperService` classes. The brief says otherwise |

## Where each picture comes from

| Picture | Source |
|---|---|
| AI Shorts Studio screens, film, shot plan, waveform | Your running dashboard, and your export "How Earth Was Born" (25 November 2026) with its own storyboard and narration files |
| Six CineForge looks | Cut from your own test films |
| VAI-4 | Your real phone interface, run with invented contacts and messages. Your WhatsApp session was never opened |
| WatchTogether | Three browsers in one real session on your laptop, with invented names and a temporary database that was deleted afterwards |
| KalyanSevak Jyotish | Design files in `Projects/Ka_App/Screens`, labelled as designs |
| WaterPaper | Your Kotlin solver, ported to the page and running live |
| Screens on the 3D project objects | The same captures as above, unchanged |
| Project covers | Composed from the captures above by `art/covers.html`. Nothing in them is invented |
| Portrait in About | Your suit photo, `shared image.png`, cut out of its background. The page loads only its brightness, depth and outline. The depth was estimated on your laptop. The face was not changed |
| The guardian | Modelled for this site in `art/` |
| The mountain deck | Ray traced for this site with one sky and two concrete materials from Poly Haven (CC0) |

## Left out on purpose

- The certifications. The About brief has five rows and they are not among them. They are still in the resume PDF.
- The full-length portrait, after you asked for the half version back. The desk photo is no longer shown either; its files are in `art/originals/`.
- The Bachelor of Arts, following the note in the previous version. It is still in the resume PDF.
- Your phone number is not printed on the page. It is still in the resume PDF.
- User numbers, client results and skill percentages. I found no source for any.

## Database and DevOps in the skills list

- Database: PostgreSQL with Prisma, MongoDB, Supabase, SQLite and MySQL each appear in a project or company repository you worked in.
- DevOps: your own commits contain Docker image and compose fixes, Render configuration and the move of a web app to Vercel. WaterPaper is built and released by GitHub Actions. Nothing else is claimed.
