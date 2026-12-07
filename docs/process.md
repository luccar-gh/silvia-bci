# How we worked

## AI first

We worked with an AI-first mindset. AI tools were part of the process from the first week, and we used them to design, build and check Silvia. We set the direction and made the decisions. Our main tool was Claude, made by Anthropic.

This way of working is close to the design engineer, a newer role in product teams that joins design and development in one role. The same person designs a screen and builds it in code, so there is no handover of static mock-ups, and every design decision can be tried in the real product right away. AI tools make this role much easier to take on.

## One brief to start from

Before any code we wrote one brief, [silvia-landing-brief.md](brief/silvia-landing-brief.md). It said what Silvia is and who it is for, what we wanted to learn, the visual references, the design and writing rules and the tech stack. Every task started from this brief, so it worked as our main prompt. The brief is kept as it was on day one, apart from names and one credit line we removed. Later iterations moved away from parts of it, and the iteration folders show where.

The main visual references were Neurolyze by Strangelabs for the brain imagery and the blue, and Vercel for showing the real product. We mixed them with very large, Swiss-style type. The links are in [references.md](brief/references.md).

## Prototyping in code

We built a screen, looked at it in the browser and changed it until it worked, often in a few minutes. Every iteration ended with a version online, and that version is what we tested with people.

Our wireframes are screenshots of the prototype itself, with notes on top. A script opens each screen and saves it, so the wireframes always match what people actually clicked.

The lean canvas, the story maps and the interaction flows stayed in FigJam, where the whole team could comment. They are on the [FigJam board](https://www.figma.com/board/FpSXsxjLR6wRZp987ZbCJB), one section per iteration.

In iteration 5 we collected the tokens, the components and the writing rules from the code into one [design system](../design-system/). It is the reference for the next changes, so the landing page, the poster and the prototype keep looking like one product.

## Where we used AI

| Part | How |
| --- | --- |
| Landing page, prototype | Built in code with AI, from our instructions. |
| Design system | Collected from the code with AI. |
| FigJam board | AI helped us place our canvases, maps and flows. |
| Checks | Some reviews were run by AI. They are marked **AI** in these documents. |

No people took part in the AI checks, so we never count them as user feedback.
