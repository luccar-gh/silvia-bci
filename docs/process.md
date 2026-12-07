# How we worked

## Agentic first

We worked "agentic first". We gave most of the building to an AI agent and spent our own time on deciding, checking and testing. The idea comes from the design engineer, a role that more and more product teams have, where the same person designs and builds in code instead of handing over static files. Claude, made by Anthropic, was our main tool for design and code. We directed it at every step and reviewed what it made.

## One brief to start from

Before any code we wrote one long Markdown brief, [silvia-landing-brief.md](brief/silvia-landing-brief.md). It covered what Silvia is and who it is for, the focus of the project, the visual references we wanted to mix, the rules for words and design, the sections of the landing page and the tech stack. The agent read it before each task, so the first landing page and the first prototype came out close to what we had in mind. The brief is kept as it was on day one, apart from names and one credit line we removed. Later iterations moved away from parts of it, and the iteration folders show where.

The main visual references were Neurolyze by Strangelabs for the brain imagery and the blue, and Vercel for showing the real product. We mixed them with very large, Swiss-style type. The links are in [references.md](brief/references.md).

## Prototyping in code

Most of the iterating happened directly in code. Instead of drawing a screen and then building it, we built it, looked at it in the browser and changed it. A change that would take an afternoon in a design tool often took minutes, so we could try more versions and drop the weak ones. Every iteration ended with a version online, and that version is what we tested with people.

Our wireframes are screenshots of the prototype itself, with a layer of notes switched on. A script opens each screen and saves it, so the wireframes always match what people actually clicked.

Some work started in design and then moved to code. The lean canvas, the story maps and the interaction flows were made in FigJam. Figma and FigJam are still the industry reference for this kind of work, and they are where a team can comment and discuss together, so the course documents live on the [FigJam board](https://www.figma.com/board/FpSXsxjLR6wRZp987ZbCJB).

## Canvas, whiteboard and the design system

During the project Claude added a design canvas and a whiteboard, as artifacts inside Claude. With them we could lay out a page, look at it and change it in the same conversation, which made the design work much faster. We used them for our slides and for the design system.

In iteration 5 we used Claude to pull the tokens, the components and the writing rules out of the code into one [design system](../design-system/). We checked it against the code. It is now the reference for the next changes, so the landing page, the poster and the prototype keep looking like one product.

## What AI did and what we did

AI wrote most of the code from our instructions, and it drafted many texts and documents, including parts of this repository, which we then edited. It also ran checks, like persona walkthroughs, heuristic reviews, word counts and a tone check.

We decided what to build in each iteration and why. We ran every test with people, took the notes, scored the SUS and read every comment. We grouped the feedback and chose what to change.

Every check run by an AI is marked **AI** in these documents. No people took part in them, so we never count them as user feedback. We did not use AI to make up participants, answers or numbers.

## Why we worked this way

Silvia started as a course project, but we want it to be able to become a company. A young startup does not have months for a design phase before the first line of code. We wanted to see how far a small team can get if it takes design seriously and still uses the tools of today. That is why Silvia looks bold on purpose, with a dark landing page, very large type, a brain made of particles and only one blue, next to a prototype that stays calm and plain.

## Looking back

Speed was the biggest gain. We could put a new version in front of people every week, and the brief kept the work consistent from the start.

Speed also had a cost. Because building was so easy, we built more than we had tested, and the screens filled up with text. AI also writes text that sounds AI-made, and our testers noticed it and trusted the product less. We had to cut words and check the tone of every screen by hand and with a second pass. AI checks are quick and cheap, but they only predict what people might do. The most useful findings always came from real people.

What we would keep is the order. A written brief first, then the real thing in code, then tests with people, with AI work clearly marked at every step.
