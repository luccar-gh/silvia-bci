# Iteration 2 · Feedback and test data

## Grouped, with what we changed

AI checks are marked **AI**, and no people took part in them.

| From | Feedback | What we changed |
|---|---|---|
| Teachers (19 Nov) | **Course rules.** Public FigJam. Story maps in the teacher's structure, one per user type, colours by iteration. Wireframes with arrows labelled Trigger, Rules, Feedback. No business content. No AI-generated report text. | Board made public. Three story maps. Wireframes with 34 views and 33 arrows. Business content removed from the deck on 19 Nov. How we used AI is in [process.md](../../process.md). |
| Teachers | **Validation.** Never claim tests with people who did not take part. AI testing only as a marked supplement. Documentation detailed enough to repeat the test. Tables with the precise data. | AI checks labelled as AI. The tests are documented in detail in the report and in these files. |
| Team review | **Audience, privacy, integration.** BCI researchers and ML engineers first. A short privacy disclaimer. Share commands, not raw signals. Make clear what Silvia sends. | First line “For BCI researchers and ML engineers”. A “Private by design” note. One JSON message per command. |
| Wireframe comments (11 threads) | **Connecting and recording.** How to connect the headset. Ask for other devices. Say “the participant” and explain the experiment. Cues must follow the set-up. | Steps per headset. “Ask for it” for missing headsets. Operator and wearer named. Only the left/right hand set-up can be chosen. |
| Wireframe comments | **Results unclear.** Which data and how many tries (8 are not enough). What the accuracies mean. Live or replay. “So many things going on”. | 20 tries by default. The replay says it is not live. Fewer numbers. |
| Peer group (16 Nov) | **Distracting animation, unclear purpose.** The animations took attention from the content. They did not understand the problem or the solution. | Animations toned down. The top of the landing page says what Silvia does and who it is for. |
| Informal testers | People outside the field could not follow the flow (no data kept). | Context screens for welcome, prepare and fit, and practice. |
| **AI**, no people | The persona walkthrough met 5 of 6 goals, but none could find or compare a saved test. The UX audit found that it starts in a form, leaves out the physical steps, mixes words for real and simulated data and uses jargon. | Used as input for iteration 3, not counted as user feedback. |

## Every comment from people

| ID | From | Feedback | Theme |
|---|---|---|---|
| 2-001 | Teachers, Staff | Diagrams and maps go in the public FigJam everyone can access. | N1 |
| 2-002 | Teachers, Staff | User story maps follow the teacher's structure. | N1 |
| 2-003 | Teachers, Staff | Story colours show when a story was added, not the part of the product. | N1 |
| 2-004 | Teachers, Staff | One story map per user type (Dev-X, training the model with a user, the user themselves). | N1 |
| 2-005 | Teachers, Staff | No AI-generated text in the report. Keep it short. | N1 |
| 2-006 | Teachers, Staff | No business content (pricing, willingness to pay). | N1 |
| 2-007 | Teachers, Staff | Wireframes annotated the way the teacher asked. Arrows from the specific trigger to the destination view, labelled with Trigger, Rules and Feedback. | N1 |
| 2-008 | Teachers, Staff | Never claim tests with a group that did not take part. | N3 |
| 2-009 | Teachers, Staff | AI testing only as a supplement to tests with people, clearly marked, with its limits. | N3 |
| 2-010 | Teachers, Staff | Test documentation detailed enough to repeat the test exactly. | N3 |
| 2-011 | Teachers, Staff | Tables with all the precise data, not only a summary. | N3 |
| 2-012 | Team review, Team | Privacy. A short disclaimer on the landing, an optional dropdown, commands (not raw signals) shared by default, and no claim that it is built. | N7 |
| 2-013 | Team review, Team | Target audience. BCI researchers and ML engineers first. Software, robotics and rehab engineers as collaborators. | T3 |
| 2-014 | Team review, Team | Automatic training vs code snippets. What are the snippets for? How much control over preprocessing, model and settings? | N5 |
| 2-015 | Team review, Team | Make the integration explicit. What Silvia outputs and what the app implements. No C# SDK if the interface is language-independent. | N5 |
| 2-016 | Team review, Team | Keep the six-step workflow. | P1 |
| 2-017 | Wireframes, Team | Connect. “How should I connect the device? With Bluetooth? Then prompt the user to turn it on.” | N6 |
| 2-018 | Wireframes, Team | Connect. Let users send a request with their device type. | N6 |
| 2-019 | Wireframes, Team | Record. Say “the participant”, give clear steps, explain the experiment. | T4 |
| 2-020 | Wireframes, Team | Record. The cues must follow the set-up answers (yes/no vs left/right). | T8 |
| 2-021 | Wireframes, Team | Train. Which data? 8 trials are not enough. Full training or fine-tuning? | T6 |
| 2-022 | Wireframes, Team | Test. Explained here, but seen earlier without an explanation. | T6 |
| 2-023 | Wireframes, Team | Send. What is it previewing, and what is the dot speed? | T6 |
| 2-024 | Wireframes, Team | Send. Is it real-time accuracy? | T6 |
| 2-025 | Wireframes, Team | Send. “So many things going on here.” | T1 |
| 2-026 | Wireframes, Team | Test. What are those accuracies, and how are they calculated? | T6 |
| 2-027 | Wireframes, Team | Test. “Didn't we try it live on the previous screen? What did send to an app mean?” | T6 |
| 2-028 | Informal | People outside the field could not follow the flow (informal, no data). | T3 |
| 2-036 | Peer talk, Peer group | The app looks nice and the animations are cool, but they became distracting. The group ended up watching and playing with the animations instead of reading the text. | T10 |
| 2-037 | Peer talk, Peer group | They did not fully understand why it is a problem or what the solution is. They know it is something with BCI but not enough about BCIs to follow a short pitch. | T3 |
| 2-038 | Peer talk, Peer group | Use the brain pixel effect more sparingly. Good at the top, but when scrolling it distracts from the text and adds nothing. | T10 |

Theme codes are listed in [validation.md](../../validation.md#theme-codes).

## AI findings

No people took part in these checks. An AI only predicts what a person might do, so these findings were used as input for iteration 3 and are not counted as user feedback.

| ID | From | Feedback | Theme |
|---|---|---|---|
| 2-029 | AI | Saved runs could not be found or compared (4 of 4 AI runs). | T7 |
| 2-030 | AI | Numbers people can trust (4 of 4 AI runs). | T6 |
| 2-031 | AI | “I want this” gave no feedback (3 of 4 AI runs). | T9 |
| 2-032 | AI | Who is it for? (0 of 4 AI runs could say). | T3 |
| 2-033 | AI | 11 smaller fixes, step by step. | T9 |
| 2-034 | AI | Back up “any interface”. What works today and what comes later. | N5 |
| 2-035 | AI | A real contact address instead of a placeholder. | N7 |

## Timed tasks

Three group members did the timed tasks. Their times are the baseline for later iterations. G1, G2 and G3 are anonymised. Errors are in brackets.

| Task | G1 | G2 | G3 |
|---|---|---|---|
| BT1 Set up a new project | 28 s (0) | 30 s (0) | 32 s (0) |
| BT2 Connect headset and check the connection | 16 s (0) | 19 s (0) | 17 s (0) |
| BT3 Rerun a saved setup and compare | 19 s (0) | 21 s (0) | 20 s (0) |
