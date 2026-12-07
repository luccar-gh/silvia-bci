# Iteration 3 · Feedback and test data

## Who we tested with

| Source | People | Result |
|---|---|---|
| Moderated sessions | 4 | All tasks done alone, no hints. Median ease 7 of 7, and 5 for the results screen. |
| Questionnaire (unmoderated) | 3 | Overall ease 3, 4 and 4 of 7. All “not sure” whether it resembles real BCI work. |
| Expert reviews | 3 | Covered the landing page in the most depth. One reviewer had BCI experience. |
| Informal testers | 2 | Mostly visual details of the prototype. |
| Reddit | – | 4 visible comments, one dismissive (r/BCI) and three domain-informed (r/Neurofeedback). Unverified. |

The questionnaire and the Reddit comments are unverified, so we count them as comments, not as participants.

## Grouped by theme, with what we changed in iteration 4

| From | Feedback | What we changed |
|---|---|---|
| 6 of 7 non-expert people | **Crowded screens.** Too much text, repeated progress information, small text (P04). | Shorter, plainer text. Body text at least 16 px. |
| P04, F1, F3, 2 Reddit | **Looks AI-made.** Wording or visuals looked AI-generated and weakened trust. | Plainer text in iteration 4. A tone check of every screen in the final version. |
| P02, P03, experts E1, E3 | **Purpose and audience.** Two of four thought the users are patients. Two experts without BCI background struggled to see the value. | The landing page says Silvia is for researchers and developers, not patients. |
| P03, F3, I1 | **Simulated or real.** Unsure whether to act in the app or in real life. “Simulated data” read as site content. | One “Demo · simulated data” badge replaced several notes. |
| P01, F1, F2, I1, E1 | **Navigation.** No way back, no project list, the logo did not go home, the sidebar looked like progress. | The side menu is the only navigation. A list of projects was added. |
| P01, P03, E2, E3 | **Results and recording.** Unclear what left and right mean and what “Only act when sure” does. Recording cues too fast. | The training result became plain questions. Slower recording with an optional practice round and a consent reminder. |
| P04 and others | **Retry and compare.** P04 pressed Finish and started a new project. Retries showed no meaningful differences. Results were hard to recover. | Finish was removed, and a result now stays with its project and survives a reload (iteration 4). |
| E2, E3 | **Unavailable controls.** “Coming later” headsets and Export looked clickable. | “Coming later” options are greyed out and cannot be clicked (iteration 4). Export works in the final version. |
| F1 to F3, Reddit | **Fit with real BCI work.** All three Form answers were “not sure”. Reddit asked for per-run context, pointed to existing tools and to amplifier and signal quality. | Each test saves its settings, including cap placement and how the wearer felt (iteration 4). Technical depth added in the final version. |
| I1, I2 | **Visual polish.** Pink buttons stood out. Sharper corners preferred. The day/night switch felt too central. | Contrast increased. A switch to reduce motion added. |

## Every comment

| ID | From | Feedback | Theme |
|---|---|---|---|
| 3-001 | Expert, E1 E2 E3 | Results were hard to recover. E1 was redirected to the landing page after saving. E2 lost results after opening 'See it in real life'. E3 was sent back into the test when reopening results. | T7 |
| 3-002 | Expert, E2 | Understood what Silvia is from the landing page. | P1 |
| 3-003 | Expert, E1 | Struggled with Silvia's purpose or value on the landing page (no BCI background). | T3 |
| 3-004 | Expert, E3 | Struggled with Silvia's purpose or value on the landing page (no BCI background). | T3 |
| 3-005 | Expert, E1 | Landing page text was dense. | T1 |
| 3-006 | Expert, E2 | Landing page animation was distracting. | T10 |
| 3-007 | Expert, E3 | Scrolling and contrast issues on the landing (dark background made the text hard to read). | T10 |
| 3-008 | Expert, E2 | 'Coming later' headset options looked clickable. | N6 |
| 3-009 | Expert, E3 | 'Coming later' headset options looked clickable. | N6 |
| 3-010 | Expert, E3 | The Export control looked active although it is not available. | N6 |
| 3-011 | Expert, E3 | The Set up step could advance with required fields missing. Had to clear the pre-filled Project Name text. | N6 |
| 3-012 | Expert, E1 | Looked for a way back after opening the prototype from the landing page. | T5 |
| 3-013 | Expert, E1 | Reviewed the sensor indicators successfully. | P1 |
| 3-014 | Expert, E1 | Got lost when retraining after an inaccurate result. | T7 |
| 3-015 | Expert, E2 | Recording cues were too fast. Wanted practice trials. | T8 |
| 3-016 | Expert, E3 | Flagged missing explanations for pause and for noisy trials. | T8 |
| 3-017 | Session, P01 | Said the screens were crowded, with too much text. | T1 |
| 3-018 | Session, P02 | Said the screens were crowded, with too much text. | T1 |
| 3-019 | Session, P03 | Said the screens were crowded, with too much text. | T1 |
| 3-020 | Session, P04 | Said the screens were crowded, with too much text, and that the text was small. | T1 |
| 3-021 | Session, P04 | The AI-looking results UI weakened trust. | T2 |
| 3-022 | Session, P02 | Thought the users are patients. | T3 |
| 3-023 | Session, P03 | Thought the users are patients. | T3 |
| 3-024 | Session, P03 | Unsure whether to act in the app or in real life (operator vs simulated wearer). | T4 |
| 3-025 | Session, P01 | The wearer animation moved too quickly. | T8 |
| 3-026 | Session, P03 | Asked what the model learned. Unsure what left and right represented on the results screen. | T6 |
| 3-027 | Session, P01 P03 P04 P02 | Retry and comparison did not show meaningful differences. P04 pressed Finish and started a new project. P01 and P03 described similar or identical attempts. P02's retry was only partial. | T7 |
| 3-028 | Session, P01 | Questioned why the keyboard could move the dot. | T6 |
| 3-029 | Session, P01 | Tried an unsupported headset first and read the sidebar as progress. | N6 |
| 3-030 | Session, P03 | Did not understand the 'Only act when sure' setting. | T6 |
| 3-031 | Form, F1 F2 | Density concerns. F1 said the intro needed many Continue clicks. | T1 |
| 3-032 | Form, F1 | The wording looked AI-generated. Wanted more natural copy. | T2 |
| 3-033 | Form, F3 | Flagged areas that looked AI-generated. | T2 |
| 3-034 | Form, F3 | Thought they were the one wearing the headset (operator vs wearer unclear). | T4 |
| 3-035 | Form, F1 | The logo did not return home in the middle of the test. | T5 |
| 3-036 | Form, F2 | The Notes toggle and sidebar behaviour were confusing. | T5 |
| 3-037 | Form, F1 | Not sure whether the workflow resembles real BCI work. | N2 |
| 3-038 | Form, F2 | Not sure whether the workflow resembles real BCI work. | N2 |
| 3-039 | Form, F3 | Not sure whether the workflow resembles real BCI work. | N2 |
| 3-040 | Reddit, R1 | Wanted per-run context, such as cap placement, settings, time and how the wearer felt. | N2 |
| 3-041 | Reddit, R2 | Pointed to MEDUSA BCI as an existing alternative. | N2 |
| 3-042 | Reddit, R3 | Stressed amplifier support, signal quality, artifacts, timing and feedback processing. Said they would use existing software. | N2 |
| 3-043 | Reddit, R3 | Noticed AI involvement, but also said the site looked good. | T2 |
| 3-044 | Reddit, R4 | Called it “AI slop”, with no actionable detail (r/BCI). | T2 |
| 3-045 | Informal, I1 | Read 'Prototype · simulated data' as site content. Questioned the word 'prototype' in the sidebar disclaimer and the extra Runs label. | T4 |
| 3-046 | Informal, I1 | Progress information was repeated (Step X of X, the headset-to-output strip, the sidebar). | T1 |
| 3-047 | Informal, I2 | Progress information was repeated (Step X of X, the headset-to-output strip, the sidebar). | T1 |
| 3-048 | Informal, I2 | Liked the headset guidance. It made setup understandable with no experience. | P1 |
| 3-049 | Informal, I1 | Liked seeing the live signals. | P1 |
| 3-050 | Informal, I2 | Liked seeing the live signals. | P1 |
| 3-051 | Informal, I1 | Liked that a code is used instead of a name. Suggested the longer explanation only in Plain mode. | P1 |
| 3-052 | Informal, I1 | Liked seeing how long each number of trials would take. | P1 |
| 3-053 | Informal, I2 | Consent control. Phrase it as a reminder to obtain consent. Consent should be documented in professional use. | T8 |
| 3-054 | Informal, I2 | Wanted a custom number of tries beyond the three presets. | T8 |
| 3-055 | Informal, I1 | Vivid pink buttons on later screens stood out. | T9 |
| 3-056 | Informal, I2 | Vivid pink buttons on later screens stood out, but pink works for small accents. | T9 |
| 3-057 | Informal, I1 | Liked switching between night and day, but the switch felt too central. | T9 |
| 3-058 | Informal, I2 | Preferred sharper card corners for a more consistent look. | T9 |
| 3-059 | Informal, I2 | The white toggle knob sat too high in the track. | T9 |
| 3-060 | Informal, I1 | After creating a project, could not find a project list or how to start another. | T5 |

Theme codes are listed in [validation.md](../../validation.md#theme-codes).

## Moderated sessions

Time in seconds (s), wrong turns (wt) and ease from 1 to 7, per task and person. A dash means not recorded or not timed. P01 was in person. P02, P03 and P04 joined online without sharing their screen, so their wrong turns are what they told us. BT3 is task 11 plus task 12.

| Task |  | P01 s | wt | ease | P02 s | wt | ease | P03 s | wt | ease | P04 s | wt | ease |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Start a new project (BT1) | 24 | 2 | 7 | 35 | 2 | 7 | 9 | 0 | 6 | 26 | 0 | 7 |
| 2 | Connect a headset (BT2) | 49 | 3 | 5 | 15 | 0 | 7 | 6 | 0 | 7 | 11 | 0 | 7 |
| 3 | Fix the signal problem | 13 | 0 | 7 | 10 | 0 | 7 | 8 | 0 | 5 | 7 | 0 | 7 |
| 4 | Record practice data | 30 | 0 | 7 | 35 | 0 | 7 | 30 | 0 | 6 | 52 | 0 | 7 |
| 5 | Have the system learn | 8 | 0 | 7 | 10 | – | 7 | 39 | 0 | 7 | 12 | – | 7 |
| 6 | Explain the result | 34 | 0 | 5 | 32 | – | 5 | 30 | 0 | – | 35 | – | 7 |
| 7 | Make it control something | 42 | 0 | 7 | 20 | – | 7 | 45 | 0 | 6 | 37 | – | 7 |
| 8 | Try it live | 72 | 0 | 4 | 47 | – | – | 50 | 0 | 7 | 26 | – | 7 |
| 9 | Keep the result | 7 | 0 | 7 | 5 | – | – | 2 | 0 | 7 | 5 | – | 7 |
| 10 | Try again with a change | 30 | 0 | 5 | 20 | – | – | 56 | 0 | – | 50 | – | – |
| 11 | Find the first result (BT3) | – | 1 | – | 17 | 0 | – | 5 | 0 | 7 | 4 | 0 | 7 |
| 12 | Say which attempt was better (BT3) | – | – | – | 7 | 0 | – | 1 | 0 | – | 10 | 0 | – |

## UX targets

| Task and metric | Baseline | Target | It. 3 | Met |
|---|---|---|---|---|
| BT1 set up, mean time | 30.0 s | < 40 s | 23.5 s | Yes |
| BT1 set up, mean errors | 0 | < 1 | 1.0 | No |
| BT2 connect, mean time | 17.3 s | < 25 s | 20.3 s | Yes |
| BT2 connect, mean errors | 0 | < 1 | 0.75 | Yes |
| BT3 find and compare, mean time | 20.0 s | < 25 s | 14.7 s (n = 3) | Yes |

BT3 was a different and easier task in iteration 3, and P01 was not timed on it, so its time is based on 3 people and cannot be compared with the baseline.
