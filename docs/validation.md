# Validation

Every check we ran, by iteration and type. Checks run by AI are marked **AI**. No people took part in them, an AI only predicts what a person might do, and all our AI runs used the same model, so they only supplement tests with people. The final version was tested with 6 people, who also filled in the SUS.

Ql = qualitative, Qn = quantitative, H = heuristic or expert review.

In the feedback tables, every comment has an ID (iteration and number, for example 3-014) and a theme code. People are coded by source, P for a session participant, F for a Form answer, E for an expert, I for an informal tester, R for Reddit and S for a SUS participant.

| It. | Check and method | Type | Who |
|---|---|---|---|
| 1 | Idea presentation, feedback on the first landing page and posters | Ql | Audience |
| 2 | BT1 to BT3, timed tasks against UX targets | Qn | 3 group members |
| 2 | QL1 to QL6, persona walkthrough, scripted browser | Ql | **AI**, 4 agents |
| 2 | UX audit, heuristic review | H | **AI**, 1 agent |
| 2 | Team review of iteration 2, written | Ql | 1 team member |
| 2 | Comments on the wireframes in FigJam | Ql | Team |
| 2 | Peer talk about the prototype, 16 Nov | Ql | Peer group |
| 3 | Reviews of clarity, consistency, a data scientist's view | H | **AI**, 3 reviews |
| 3 | Moderated sessions, 12 tasks, with a note-taker | Qn, Ql | 4 people |
| 3 | Questionnaire (Microsoft Forms) | Qn, Ql | 3 people |
| 3 | Expert reviews of the website and prototype | H | 3 people |
| 3 | Informal testers, written notes | Ql | 2 people |
| 3 | Comments on Reddit (r/BCI, r/Neurofeedback) | Ql | Unverified |
| 4 | Pre-release audit, walkthrough and code reviews | H | **AI** |
| 4 | Team review of Record data, Train, Send, Test | H | 1 team member |
| 4 | Pitch presentation, with the slide deck | Ql | Audience |
| 5 | Visible words per screen, before and after (Set up 156 to 113) | Qn | **AI** |
| 5 | Tone check of every screen, both wordings | H | **AI** |
| 5 | SUS questionnaire after five tasks, in person | Qn, Ql | 6 people |

The team review at the end of iteration 4 is sometimes called 4.1. It is part of iteration 4.

## By type

| Type | Purpose and checks | Main results |
|---|---|---|
| Quantitative | Can people finish tasks quickly, without errors, and rate the prototype as usable? Timed tasks BT1 to BT3 (it. 2, 3), ease ratings (it. 3), questionnaire (it. 3), word counts (it. 5), SUS (it. 5). | Set up 30.0 s in it. 2 and 23.5 s in it. 3, connect 17.3 s and 20.3 s. Median ease 7 of 7, results screen 5. SUS 78.3, 4 of 6 above 68. Set up screen from 156 to 113 words. |
| Qualitative | What confuses people, what do they trust, what do they want? Idea presentation (it. 1), AI personas (it. 2), open answers and observation in sessions, informal testers, Reddit (it. 3), pitch feedback (it. 4), SUS open answers (it. 5). | Ten themes from iteration 3, e.g. crowded screens, trust, patients vs. researchers. Pitch feedback asked for a plainer Plain wording and more technical depth. Two SUS participants still asked for less crowded screens. |
| Heuristic | Does the design break known usability rules? Nielsen audit (it. 2), three AI reviews (it. 3), expert reviews (it. 3), pre-release audit and team review (it. 4), tone check (it. 5). | Starts in a form, operator and wearer not introduced, real and simulated words mixed (it. 2). 65 findings from the AI reviews (it. 3). The table below sorts the other findings by Nielsen's ten heuristics. |

The timed tasks and the UX targets are in [iteration 3](iterations/03-newcomers/feedback.md#ux-targets).

## Findings by Nielsen's ten heuristics

Only the iteration 2 audit was run against Nielsen's list. The other findings came from AI reviews, expert reviews, tests with people and the pitch, and we assigned them to heuristics afterwards, so the assignment is ours. The 65 findings of the three AI reviews in iteration 3 and the AI checks of iterations 4 and 5 are not listed here.

| Heuristic | Finding | Found by | What we changed |
|---|---|---|---|
| 1 Visibility of system status | Real and simulated data were mixed. People were unsure whether to act in the app or in real life. The replay in Send looked like a live test. | **AI** audit (it. 2). P03, F3, I1 (it. 3). Team comments (it. 2) | One “Demo · simulated data” badge. The replay says it is not live. The delay is explained. |
| 2 Match between system and the real world | Jargon and similar-looking numbers. Unclear what left and right mean and what “Only act when sure” does. | **AI** audit (it. 2). P01, P03, E2, E3 (it. 3) | The training result became plain questions. Plain wording. Operator and wearer named in every session. |
| 3 User control and freedom | No way back to the website, no list of projects, the logo did not go home. Results were lost or hard to recover after saving or reopening (E1 to E3). E1 got lost when retraining. | P01, F1, F2, I1, E1 to E3 (it. 3) | The side menu is the only navigation and a list of projects was added (it. 4). A test result stays with its project and survives a reload (it. 4). |
| 4 Consistency and standards | Different words for real and simulated data. “Coming later” headsets and Export looked clickable. | **AI** audit (it. 2). E2, E3 (it. 3) | Score, sureness and safety minimum got three different looks (it. 3). “Coming later” options are greyed out and cannot be clicked (it. 4). Export works in the final version. |
| 5 Error prevention | Set up could advance with required fields missing and a pre-filled project name had to be cleared (E3). P04 pressed Finish and started a new project by mistake. | E3, P04 (it. 3) | Create project stays disabled until the name is filled in, the name starts empty, and Finish was removed (it. 4). Safeguards by design. Commands only above a confidence minimum, the operator can stop them, a consent reminder before recording. |
| 6 Recognition rather than recall | Saved tests could not be found or compared (4 of 4 AI persona runs). | **AI** personas (it. 2) | A Test results page with every saved test, two side by side (it. 3). A Models page (it. 5). |
| 7 Flexibility and efficiency of use | Beginners wanted simpler pages. People who knew BCI wanted more data from the model. | Pitch audience (it. 4) | Plain and Technical wording, a Technical details view per step, tuning and retraining on the Models page (it. 5). |
| 8 Aesthetic and minimalist design | Crowded screens, too much text, small type. “So many things going on here”. A distracting landing page animation and low contrast on dark. | 6 of 7 non-expert people (it. 3). Team comments (it. 2). Experts (it. 3). 7 of 18 pitch forms (it. 4) | Shorter text, body text at least 16 px, more contrast, a reduce-motion switch. Set up from 156 to 113 words. Two SUS participants still asked for less crowded screens (it. 5). |
| 9 Help users recognise and recover from errors | Recording cues too fast. No explanation for pause and noisy trials. E1 lost after an inaccurate result. | E1 to E3 (it. 3). Team comments (it. 2) | Slower recording with an optional practice round. “Bluetooth is off” error. The final flows document three errors in Connect and two in Record data. |
| 10 Help and documentation | The physical steps of wearing a headset were missing. Unclear what the code snippets are for. The operator and the wearer were not introduced. | **AI** audit (it. 2). Team review (it. 2) | “Before you start” steps with consent and a practice try. A welcome screen (it. 3). A “How Silvia works” page. |

## Theme codes

| Code | Theme | Code | Theme |
|---|---|---|---|
| T1 | Crowded screens, too much text, small type | N1 | Course and pitch rules |
| T2 | Looks AI-generated, lowers trust | N2 | Existing tools, expert fit |
| T3 | Purpose and audience unclear | N3 | Validation not visible |
| T4 | Unclear what is simulated, who the wearer is | N4 | Edge cases |
| T5 | Navigation | N5 | How it works, integration |
| T6 | Results screen | N6 | Set-up, unavailable controls |
| T7 | Retry and compare | N7 | Privacy, contact |
| T8 | Recording too fast or rigid | N8 | Unspecific |
| T9 | Visual polish | P1 | Praise |
| T10 | Landing page mechanics |  |  |
