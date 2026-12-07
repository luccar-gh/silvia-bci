# Iteration 3 · For newcomers

Code at the tag `iteration-3`.

## 1. What we wanted to find out

Whether someone new to brain headsets understands every screen, and can find and compare saved tests.

## 2. What we built

- **Landing page.** The first screen now says what Silvia does and who it is for, and the animations move less. See [before and after](images/landing-before-after.jpg).
- **Lean canvas.** Not changed. It is still [version 2](../02-first-prototype/images/lean-canvas-v2.jpg).
- **User story map.** One map per user type, for the [researcher](images/user-story-map-a-researcher.jpg), the [developer](images/user-story-map-b-developer.jpg) and the [wearer](images/user-story-map-c-wearer.jpg).
- **Wireframes.** Interaction flows in FigJam, parts [1](images/interaction-flows-1.jpg), [2](images/interaction-flows-2.jpg), [3](images/interaction-flows-3.jpg) and [4](images/interaction-flows-4.jpg), with Trigger, Rules and Feedback on every arrow.
- **Prototype.** The two people in every session got names. The operator sits at the screen and the wearer wears the headset. We added a welcome screen, split connecting the headset into smaller steps and added a practice trial. The model's score, a command's confidence and the safety minimum got three different looks, so they are not mixed up. A new Test results page compares two tests side by side.

![Landing page, before and after](images/landing-before-after.jpg)

## 3. How we tested it

Three AI reviews checked the prototype first (**AI**, no people took part). Then we collected feedback from people between 22 and 27 November.

| Source | People |
| --- | --- |
| Moderated sessions with 12 tasks, people without BCI experience (one in person, three online) | 4 |
| Questionnaire, unmoderated | 3 |
| Expert reviews, one by an engineer with BCI experience | 3 |
| Informal testers | 2 |
| Comments on Reddit (r/BCI, r/Neurofeedback), unverified | not counted |

## 4. Results

- No task failed in the four sessions and no hints were needed. Most tasks were rated 7 of 7 for ease (median), but the results screen got only 5.
- Set-up took 23.5 s and connecting 20.3 s on average, so both met their time targets. Set-up wrong turns averaged exactly 1, just missing the target of under 1. BT3 had changed, so its 14.7 s cannot be compared with the baseline.
- The questionnaire rated the whole workflow 3, 4 and 4 of 7. That is a different question from task ease, and those people were not watched.
- We grouped all comments into ten themes. The main ones were crowded screens and small text, text that looked AI-generated and lowered trust, two of four participants thinking Silvia was for patients, and not knowing what was simulated.

No session participant had BCI experience, so the results say more about clarity than about fit with real BCI work. The task table, the UX targets, the themes and every comment are in [feedback.md](feedback.md).

## 5. What we learned

Adding context had also added a lot of text. Newcomers could finish the tasks, but the screens were tiring and not always trusted. So in iteration 4 we cut text and made the flow easier to trust.
