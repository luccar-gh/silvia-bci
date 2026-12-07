# Iteration 5 · Final version

Code on `main` and at the tag `iteration-5`. This is the version online.

## 1. What we wanted to find out

Whether people without BCI experience could use the final version alone, and how usable it feels as a whole.

## 2. What we built

- **Landing page.** The Plain wording became shorter and the Technical wording more detailed. A new section, "How it's built", replaced the one for developers. It shows input plugins for headsets, a core in the middle and output plugins for apps, each marked as prototype or planned. See [every section](images/landing/), some in both wordings, and the [A3 poster](images/poster.jpg).
- **Lean canvas.** [Version 3](images/lean-canvas-v3.jpg).
- **User story map.** The final maps for the [researcher](images/user-story-map-a-researcher.jpg), the [developer](images/user-story-map-b-developer.jpg) and the [wearer](images/user-story-map-c-wearer.jpg), with the stories added in this iteration in red.
- **Wireframes.** The [interaction flows](images/flows/), with Trigger, Rules and Feedback on every arrow, and every screen in the [light theme](images/screens-light/) and the [dark theme](images/screens-dark/).
- **Prototype.** Every step got a Technical details view, for example with the raw signal, a confusion matrix and a comparison of four models. A Models page lists every trained version, and each one can be tuned or retrained. Results can be exported, and the files say the data is simulated. The Set up screen went from 156 to 113 visible words.
- **Design system.** The [design system](../../../design-system/), taken from the code, so the next changes have one reference.

![Landing page, first screen, Plain wording](images/landing/00-hero-plain.jpg)

## 3. How we tested it

Six people without BCI experience used the live prototype on 5 December 2026 in Odense. Each person did five tasks alone and then filled in the System Usability Scale (SUS). Before that, an AI counted the visible words per screen and checked the tone of every screen in both wordings (**AI**, no people took part).

## 4. Results

- All six people did all five tasks alone, with no hints.
- The mean SUS score was 78.3 (median 80, range 60 to 95). Four of six scored above the usual average of 68.
- Two people asked for less crowded screens.
- Only two of six could say who Silvia is for. All six had started directly in the prototype, without the landing page.

This was a convenience sample of six people from one dinner, none with BCI experience, with simulated data. One team member was both moderator and note-taker, the SUS statements were in English while the participants were Romanian speakers, and we had no earlier SUS to compare with. The tasks, the times, every answer and the scores are in [feedback.md](feedback.md).

## 5. What we learned

The score points to a usable prototype, but it says more about how clear the flow is than about how well Silvia works with a real headset. Crowded screens still came up, as in iteration 3. And since not everyone starts at the landing page, the prototype itself has to say who Silvia is for.

Silvia is built for BCI researchers and ML engineers, and so far only people without BCI experience have used the final version. The next step is to test it with BCI researchers and then connect a real headset through BrainFlow or LSL.
