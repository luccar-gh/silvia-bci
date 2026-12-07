# Iteration 5 · The final version

Code on `main` and at the tag `iteration-5`. This is the version online.

## What we wanted to find out

Whether people without BCI experience could use the final version alone, and how usable it feels as a whole.

## What we built

- The Plain wording became shorter and the Technical wording more detailed.
- A new landing page section, "How it's built", replaced the one for developers. It shows input plugins for headsets, a core in the middle and output plugins for apps, each marked as prototype or planned.
- Every step in the prototype got a Technical details view, for example with the raw signal, a confusion matrix and a comparison of four models.
- A Models page lists every trained version, and each one can be tuned or retrained.
- Results can be exported, and the files say they are simulated.
- The Set up screen went from 156 to 113 visible words.
- The [design system](../../../design-system/), taken from the code so the next changes have one reference.

![Landing page, first screen, Plain wording](images/landing/00-hero-plain.jpg)

- [Landing page](images/landing/), every section, some in both wordings
- [A3 poster](images/poster.jpg)
- [Prototype screens, light theme](images/screens-light/) and [dark theme](images/screens-dark/)
- [Interaction flows](images/flows/), with Trigger, Rules and Feedback on every arrow
- [Lean canvas, version 3](images/lean-canvas-v3.jpg)
- Final user story maps for the [researcher](images/user-story-map-a-researcher.jpg), the [developer](images/user-story-map-b-developer.jpg) and the [wearer](images/user-story-map-c-wearer.jpg)

## How we tested it

Six people without BCI experience used the live prototype on 5 December 2026 in Odense. Each person did five tasks alone and then filled in the System Usability Scale (SUS). Before that, an AI counted the visible words per screen and checked the tone of every screen in both wordings (**AI**, no people took part).

## Results

- All six people did all five tasks alone, with no hints.
- The mean SUS score was 78.3 (median 80, range 60 to 95). Four of six scored above the usual average of 68.
- Two people asked for less crowded screens.
- Only two of six could say who Silvia is for. They started directly in the prototype, without the landing page.

The tasks, the times, every answer and the scores are in [feedback.md](feedback.md).

## Limits

- A convenience sample of six people from one dinner, none with BCI experience, with simulated data.
- One team member was both moderator and note-taker.
- The SUS statements were in English and the participants were Romanian speakers.
- We did not use the SUS in earlier iterations, so there is nothing to compare with.

## What we learned

The score points to a usable prototype, but it says more about how clear the flow is than about how well Silvia works with a real headset. Crowded screens were still mentioned, as in iteration 3. Silvia is built for BCI researchers and ML engineers, and so far only people without BCI experience have used the final version. The next step is to test it with BCI researchers and then connect a real headset through BrainFlow or LSL.
