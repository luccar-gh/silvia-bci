# Silvia

Software that connects brain headsets to any interface.

Silvia is a student project from the course 02810 UX Design Prototyping at DTU, autumn 2026. It is a prototype of a tool for BCI researchers and ML engineers. You set up a project, connect a headset, record a few minutes of data, train a model for one person and send LEFT or RIGHT commands to an app. The prototype runs in the browser on simulated data. No real headset is connected.

## Links

| What | Where |
| --- | --- |
| Landing page | https://silvia-snowy.vercel.app |
| Prototype | https://silvia-snowy.vercel.app/prototype |
| A3 poster (PDF) | https://silvia-snowy.vercel.app/silvia-poster-a3.pdf |
| FigJam board (lean canvas, story maps, flows) | https://www.figma.com/board/FpSXsxjLR6wRZp987ZbCJB |

## What is in this repository

| Folder | What it holds |
| --- | --- |
| `app/`, `components/`, `lib/`, `content/`, `public/` | The landing page and the prototype (Next.js 16, React 19, Tailwind 4) |
| `scripts/` | Small helper scripts for screenshots, the poster PDF, a contrast check and the database |
| `design-system/` | Tokens, components and writing rules of the prototype |
| `docs/brief/` | The brief we started the project from |
| `docs/iterations/` | One folder per iteration, with what we built, how we tested it and the feedback |
| `docs/validation.md` | Every check we ran, sorted by iteration and type |
| `docs/process.md` | How we worked, including how we used AI |

## Versions

`main` is the final version, the one online. Every iteration has a commit, a tag and a folder in `docs/iterations/`. Each folder follows the same five steps, what we wanted to find out, what we built, how we tested it, the results and what we learned.

| Tag | Iteration | Online from |
| --- | --- | --- |
| `iteration-1` | [1 · The idea](docs/iterations/01-idea/) | 9 Nov 2026 |
| `iteration-2` | [2 · First prototype](docs/iterations/02-first-prototype/) | 14 Nov 2026 |
| `iteration-3` | [3 · For newcomers](docs/iterations/03-newcomers/) | 19 Nov 2026 |
| `iteration-4` | [4 · Clarity and trust](docs/iterations/04-clarity-and-trust/) | 29 Nov 2026 |
| `iteration-5` | [5 · Final version](docs/iterations/05-final/) | 2 Dec 2026 |

We learned to work with Git and version control during the project and used it from iteration 4 on. The code of iterations 1 to 3 comes from the copies our hosting service kept of each version we put online, so each of those commits holds exactly what was online then, with the date it went online.

To look at an older version, check out its tag, for example `git checkout iteration-2`.

## Run it locally

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000 for the landing page and http://localhost:3000/prototype for the prototype.

The early access form at the end of the landing page saves to a Postgres database. It needs `DATABASE_URL` in a `.env.local` file. Without it, the form answers that storage is not set up, and everything else works.

## Team

Carlos Lucero, Sally Berggren Winter, Jonas Hersom Thomsen, Adelin-George Voicu and Tetiana Tretiak.
