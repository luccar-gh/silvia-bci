# Iteration 4 · Clarity and trust

Code at the tag `iteration-4`.

## 1. What we wanted to find out

Whether fixing the ten themes from iteration 3 would make Silvia clearer and easier to trust.

## 2. What we built

- **Landing page.** The first lines say who Silvia is for, researchers and developers, not patients. Long text is folded behind "More detail", the scroll-pinned parts are gone, the problem diagram got a "Today / With Silvia" switch, "How a brain headset works" was rewritten for newcomers, and the animations move less. We kept no screenshots of this landing page, but the A3 poster below is from the same version and shows its look.
- **Lean canvas.** Not changed. It is still [version 2](../02-first-prototype/images/lean-canvas-v2.jpg).
- **User story map.** The three maps, for the [researcher](images/user-story-map-a-researcher.jpg), the [developer](images/user-story-map-b-developer.jpg) and the [wearer](images/user-story-map-c-wearer.jpg), with the stories added in this iteration in violet.
- **Wireframes.** The [13 screens](images/wireframes/) with their notes, and the interaction flows, parts [1](images/interaction-flows-1.jpg), [2](images/interaction-flows-2.jpg), [3](images/interaction-flows-3.jpg) and [4](images/interaction-flows-4.jpg). The flows were captured on 28 November, before the team review at the end of the iteration.
- **Prototype.** Shorter, plainer text, body text of at least 16 px, more contrast and a switch to reduce motion. The side menu became the only navigation, and a list of projects was added. One "Demo · simulated data" badge replaced several notes. Recording is slower, with an optional practice round and a consent reminder instead of a "consent confirmed" switch. The training result became plain questions. Finish and Start again were removed, so a result stays with its project and survives a reload. Headsets and features that are not built yet are greyed out and cannot be clicked.

At the end of the iteration, one team member reviewed four screens (Record data, Train, Send, Test) and we fixed what they found. This review is part of iteration 4, and the tag includes those fixes.

![A3 poster, iteration 4](images/poster.jpg)

## 3. How we tested it

We did not test iteration 4 with users. Before the release, AI walkthroughs and code reviews checked the build (**AI**, no people took part). Then we showed it at the pitch presentation on 30 November 2026 and got 18 written forms with 37 comments, 2 forms from staff and 16 from other students, plus notes from our own team.

## 4. Results

- The most common comment, in 7 of 18, was that the screens had too much text.
- Several people were unsure about the audience and about what Silvia does once it is set up.
- People who knew BCI wanted more depth, like the raw signal or a way to compare models.
- People asked how we had tested it, and whether someone with ALS could set it up alone.
- People liked the idea, the demo, the story map and the clear problem.

This is audience feedback after a demo, not a test with users. Every comment is in [feedback.md](feedback.md).

## 5. What we learned

Both wordings, Plain and Technical, were already there, but the feedback showed they were too similar. People new to BCI wanted simpler pages, and people who knew BCI wanted more data from the model. One level of detail could not serve both, so the feedback became the brief for the final version.
