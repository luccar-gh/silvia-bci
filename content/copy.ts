/**
 * Every user-facing string on the page (SILVIA_LANDING.md §9, §12).
 * Two modes: PLAIN, the default, for everyone (literal titles, no jargon), and
 * TECHNICAL, for developers. A string is shared by both; an object swaps with
 * the mode switch, and `technical` falls back to `plain` when it's missing.
 */
export type Copy = string | { plain: string; technical?: string };

/** A giant title, one string per line; `*word*` is the blue italic accent. */
export type Lines = string[];

/** `small`: where the link goes below 1024 px, where the prototype can't be used */
/** `n` and `chapter`: a landing section's number and the chapter it reports (lib/store.ts), for the highlight */
type NavLink = { label: Copy; href: string; small?: string; n?: string; chapter?: string };

export const nav = {
  /**
   * Iteration 4: all 8 landing sections, in page order, named as each section's code names itself
   * ("01 · How a headset works" …). LP-02: the explanation starts at section 01, not at the product tour.
   */
  links: [
    { n: "01", label: "How a headset works", href: "#signal", chapter: "signal" },
    { n: "02", label: "The problem", href: "#problem", chapter: "problem" },
    { n: "03", label: "What it looks like", href: "#protocol", chapter: "protocol" },
    { n: "04", label: "Who it's for", href: "#use-cases", chapter: "usecases" },
    // iteration 5: "Developers" became "How it's built" (a short version in Plain; architecture, signal, models and API in Technical)
    { n: "05", label: "How it's built", href: "#how-its-built", chapter: "developers" },
    { n: "06", label: "Principles", href: "#principles", chapter: "principles" },
    { n: "07", label: "Questions", href: "#questions", chapter: "faq" },
    { n: "08", label: "Early access", href: "#open-channel", chapter: "cta" },
  ] as NavLink[],
  /** the footer's way to the prototype (its main button is in the top bar) */
  prototype: { label: "Prototype", href: "/prototype?start=1", small: "#try" } as NavLink,
  /** the main call to action everywhere: the prototype (below 1024 px it scrolls to the "Try the prototype" block) */
  cta: "Try the prototype",
  /** the poster PDF, always one click away */
  poster: "Download poster",
  posterHint: "Download the poster (PDF, A3)",
};

export const modeSwitch = {
  label: { plain: "Plain", technical: "Technical" },
  short: { plain: "Plain", technical: "Tech" },
  /** D5: one wording toggle, the same on the site and in the prototype */
  hint: {
    plain: "Wording: plain words, with short explanations",
    technical: "Wording: the usual BCI terms, explanations hidden",
  },
};

export const hero = {
  /** the small line above the title */
  hud: ["Early development · 2026"],
  /** what it is, literally, before anything else */
  title: ["Software that", "connects brain", "headsets to any", "interface."],
  /** LP-01: who it's for, in one line, so nobody reads it as a product for patients */
  /** iteration 5: Plain is shorter and general; Technical keeps the detail */
  audience: {
    plain: "Silvia is a tool for researchers and developers, not a medical device.",
    technical: "For BCI researchers and ML engineers who run EEG sessions. A research tool, not a medical device.",
  } satisfies Copy,
  /** LP-01: what it does, in two sentences: the product vision (the prototype shows one case of it) */
  lead: {
    plain: "It learns how one person's brain signals change and turns them into commands for apps, games, robots and VR. It works with headsets from different makers.",
    technical:
      "A hardware-agnostic, plugin-based BCI platform: acquire EEG from any supported headset, train and evaluate per-user decoders, and route their commands to apps, robots and XR in real time.",
  } satisfies Copy,
  /** the main button: opens the prototype from 1024 px up, scrolls to the "Try the prototype" block below */
  tryIt: "Try the prototype",
  /** the second button: scrolls to section 01, how a headset works (LP-02) */
  secondary: "See how it works",
  ticker: "Six steps: Set up · Connect · Record · Train · Send · Test",
};

export const manifesto = {
  code: "[ 01 ] // WHAT_SILVIA_DOES",
  title: ["Silvia connects", "*everything* once."] satisfies Lines,
  spec: [
    { key: "Product", value: { plain: "Brain-computer interface platform", technical: "BCI developer platform" } },
    { key: "Input", value: { plain: "Headsets from any brand", technical: "EEG · biosensing · multi-vendor" } },
    { key: "Output", value: { plain: "Apps · robots · VR · AR", technical: "Any app via API · ROS 2 · Unity · WebXR" } },
    { key: "Steps", value: { plain: "Connect · Record · Train · Send · Test", technical: "Ingest → Decode → Route" } },
    { key: "Standards", value: { plain: "Open, not locked in", technical: "LSL · BrainFlow · MNE · PyTorch" } },
    { key: "Status", value: "Early access · open" },
  ] satisfies { key: string; value: Copy }[],
  body: {
    plain:
      "Silvia is the software in the middle. It reads the brain signals, learns what they mean and sends the commands. Each headset and each interface connects to it once.",
    technical:
      "Silvia is the neutral middleware layer between neurotech hardware and applications: device abstraction, synchronization, training infrastructure and output APIs, with no hardware lock-in.",
  } satisfies Copy,
};

export const signal = {
  code: "01 · How a headset works",
  title: ["How a brain", "headset", "*works*."] satisfies Lines,
  /** LP-06: readable on the first go, with no unexplained terms; the detail is folded below */
  /** iteration 5: Plain in three short sentences, with no hand or LEFT/RIGHT example */
  lead: {
    plain:
      "A brain headset picks up tiny electrical signals from the head. When someone imagines a movement, those signals change a little. Silvia learns that change for each person and turns it into a command.",
    technical:
      "Non-invasive EEG from the scalp. In motor imagery, imagining a left- or right-hand movement weakens the mu and beta rhythms over the opposite motor cortex. A per-user decoder learns that pattern from labelled trials and maps it to a command, such as LEFT or RIGHT.",
  } satisfies Copy,
  /** iteration 5: Technical only, shown in full (Plain leaves it out) */
  more: {
    label: "The signal in detail",
    text: "Amplitudes of 10 to 100 µV. Imagining a left-hand movement suppresses 8–30 Hz mu and beta power over C4, and a right-hand movement over C3 (event-related desynchronization, ERD), with a rebound after the movement ends (ERS). The default pipeline band-passes 8–30 Hz, learns common spatial patterns (CSP) and classifies their log-variance with shrinkage LDA, cross-validated per person.",
    specs: [
      ["Signal", "Scalp EEG, 10–100 µV, 250–256 Hz"],
      ["Sensors", "3–8 over the sensorimotor cortex (C3, Cz, C4), 10–20 positions"],
      ["Paradigm", "Motor imagery, 2 classes (left / right hand) in the prototype"],
      ["Decoder", "Band-pass 8–30 Hz → CSP → shrinkage LDA, per user"],
    ] satisfies [string, string][],
  },
  steps: [
    {
      n: "01",
      name: { plain: "Sense", technical: "Acquire" },
      text: {
        plain: "The headset picks up the brain's signals.",
        technical: "Multi-channel EEG at 256 Hz over C3, Cz and C4, timestamped and synchronized through LSL.",
      },
    },
    {
      n: "02",
      name: { plain: "Learn", technical: "Decode" },
      text: {
        plain: "Silvia learns what one person's signals mean.",
        technical: "Filtering, artifact flags, CSP features and a per-user classifier, cross-validated on held-out trials.",
      },
    },
    {
      n: "03",
      name: { plain: "Act", technical: "Actuate" },
      text: {
        plain: "It sends a command to an app, a game, a robot or VR.",
        technical: "Commands with their confidence, gated by a minimum, to any app over a WebSocket and to robots and XR through output plugins.",
      },
    },
  ] satisfies { n: string; name: Copy; text: Copy }[],
};

export const problem = {
  code: "02 · The problem",
  title: ["Today, every", "team builds it", "from scratch."] satisfies Lines,
  /** the poster's half-width column: two lines, level with the solution's title */
  posterTitle: ["Every team builds", "it from scratch."],
  lead: {
    plain: "Every headset sends its data in a different way, and every app expects something different. So teams keep writing the same connecting code over and over.",
    technical:
      "Acquisition, synchronization, preprocessing and deployment code is rebuilt for each headset, experiment and application: vendor SDKs, ad-hoc LSL bridges, hand-aligned markers and one-off socket servers.",
  } satisfies Copy,
  cables: [
    "muse_to_unity_v3_FINAL.py",
    "sync_fix_dont_touch.m",
    "ros_bridge_old/",
    "quest_eeg_hack(2).cs",
    "timestamps_WHY.ipynb",
    "cyton_reader_jorge.py",
    "notch_50_or_60??.py",
    "unity_socket_temp_temp.cs",
    "train_v12_really_final.py",
    "arm_control_DO_NOT_RUN.py",
    "lsl_patch_from_forum.py",
    "emotiv_csv_to_mat_v7.m",
    "drift_correction_maybe.py",
    "webxr_bridge_wip.js",
    "calib_session_copy3.json",
    "bandpass_magic_numbers.py",
    "g.tec_wrapper_legacy.dll",
    "unreal_osc_listener.cpp",
    "decoder_LDA_dont_ask.pkl",
    "kinova_teleop_hotfix.py",
    "crown_stream_retry.ts",
    "markers_aligned_by_hand.csv",
    "unitree_cmd_test.py",
    "vision_pro_proto.swift",
    "README_nobody_reads.md",
  ],
  before: {
    plain: "5 headsets × 5 interfaces = 25 custom connections",
    technical: "5 headsets × 5 interfaces = 25 custom bridges",
  } satisfies Copy,
  flat: "No signal",
  after: "5 + 5 = 10 connections",
  /** the two columns of both diagrams: the same equipment before and after, only the wiring changes */
  columns: ["Headsets", "Interfaces"],
  /** the poster: what each of the two diagrams says, in words */
  frames: {
    before: {
      label: "Today",
      stat: "25 custom connections",
      text: "Each of the 5 headsets is wired by hand to each of the 5 interfaces.",
    },
    after: {
      label: "With Silvia",
      stat: "10 connections, built once",
      text: "Each headset and each interface connects once, to Silvia. Same equipment, far less wiring.",
    },
  },
  /** LP-03: the two states of the diagram, switched by a click (it never takes over the scroll) */
  beforeLabel: "Today",
  afterLabel: "With Silvia",
  toggle: "Compare the wiring",
  caption: {
    plain: "Connect each headset once and each app once. Silvia does the rest.",
    technical: "N × M point-to-point integrations become N + M plugins behind one common interface: input adapters deliver timestamped samples, output adapters receive commands.",
  } satisfies Copy,
};

export const protocol = {
  code: "03 · What it looks like",
  title: ["What Silvia", "looks like."] satisfies Lines,
  /**
   * LP-01: the example is something a researcher builds; the researcher works the screens.
   * Iteration 4: rewritten as a plain overview of the prototype (the first version read as jargon).
   */
  lead: {
    plain: "Here's the prototype, one step at a time. The headset and the data are simulated, so you can try it without any equipment.",
    technical:
      "The prototype's screens, in the operator's order. The example: participant P-07, after a stroke, does left/right hand motor imagery; Silvia trains a per-user decoder and uses it to drive a hand orthosis. Simulated headset and data.",
  } satisfies Copy,
  /**
   * The prototype's steps, following the rehab example. `name` is set very large, `step` is the
   * prototype's own menu name, `shot` its screenshot in public/screens (npm run screens), `demo`
   * the ?demo= link that opens that step with the same sample data (with ?story=rehab).
   * Iteration 4: Set up is listed too, but the tour opens on Connect (`open`), the screen that
   * shows the idea best; the A3 poster leaves Set up out (`poster: false`), its grid holds six.
   */
  steps: [
    {
      n: "01",
      name: "Set up",
      step: "Set up",
      shot: "00-setup",
      demo: 1,
      poster: false,
      alt: "The Set up screen: the project “Hand therapy after a stroke”, and what it controls: left or right hand.",
      text: {
        plain: "Name the project and choose what the person will control.",
        technical: "Create the project and pick a template: two-class left/right motor imagery, with its settings preset.",
      },
    },
    {
      open: true,
      n: "02",
      name: "Connect",
      step: "Connect headset",
      shot: "01-connect",
      demo: 2,
      alt: "The Connect headset screen: a simulated 4-sensor EEG headset over the hand areas, one sensor with poor contact, and the live signal of each sensor.",
      text: {
        plain: "Put the headset on and check that every sensor touches the skin.",
        technical: "Auto-discovery, then contact and signal quality on C3, Cz, C4 and CPz, with a guided fix before recording.",
      },
    },
    {
      n: "03",
      name: "Record",
      step: "Record data",
      shot: "02-record",
      demo: 3,
      alt: "The Record data screen: the cue “Imagine squeezing your left hand”, the live EEG, and the list of tries with a blink left out.",
      text: {
        plain: "The person follows simple cues on the screen while Silvia records.",
        technical: "20 cued motor-imagery trials, labelled and marked on the signal; blinks and movement are flagged and left out.",
      },
    },
    {
      n: "04",
      name: "Train",
      step: { plain: "Train profile", technical: "Train model" },
      shot: "03-train",
      demo: 4,
      alt: "The Train profile screen: the profile's score in blue, its likely range, the delay, and whether it's ready to test.",
      text: {
        plain: "Silvia learns the person's signals and shows how often it gets them right.",
        technical: "A per-user decoder with cross-validated accuracy, its likely range, and a 1 s window plus ~15 ms delay.",
      },
    },
    {
      n: "05",
      name: "Send",
      step: "Send to an app",
      shot: "04-send",
      demo: 5,
      alt: "The Send to an app screen: LEFT and RIGHT go to the demo game, and only commands at least 75% sure are sent.",
      text: {
        plain: "Choose where the commands go, and how sure Silvia has to be before it sends one.",
        technical: "Map classes to actions over a WebSocket (JSON, no SDK), behind a confidence minimum. Robot arm, Unity and WebXR planned.",
      },
    },
    {
      n: "06",
      name: "Test",
      step: "Test and improve",
      shot: "05-test",
      demo: 6,
      alt: "The Test and improve screen: a live test where P-07 moves a dot toward a target by imagining a hand, with each command logged.",
      text: {
        plain: "Try it live and see how well it works.",
        technical: "A closed-loop run over 10 targets with per-command confidence and delay, a pause and a manual override, then a verdict.",
      },
    },
    {
      n: "Ex",
      name: "Use",
      step: "Example: hand rehab",
      shot: "06-use",
      demo: 8,
      alt: "The hand rehab example: a robotic glove on the left hand closes when P-07 imagines squeezing it and Silvia is sure enough.",
      text: {
        plain: "One thing you could build with it, a glove that helps a weak hand close.",
        technical: "The LEFT / RIGHT profile triggers a hand orthosis, gated by the confidence minimum, with the therapist able to pause.",
      },
    },
  ] satisfies { n: string; name: string; step: Copy; shot: string; demo: number; alt: string; text: Copy; open?: boolean; poster?: boolean }[],
  /** the block that closes the tour (id "try") */
  tryIt: {
    title: "Try the prototype",
    text: {
      plain: "Click through every step yourself. The headset and the person wearing it are simulated, so you don't need any equipment.",
      technical:
        "The whole operator flow, with a Technical details view on every step: raw signals, spectra, ERD curves, confusion matrix, ROC, model comparison and live metrics. Simulated headset and data.",
    } satisfies Copy,
    open: "Open the prototype",
    small: "The prototype needs a laptop or desktop screen.",
    copy: "Copy the link",
    copied: "Link copied",
    step: "Open this step in the prototype",
    /** the A3 poster's line under the screens, before the address */
    poster: "Try it on a laptop:",
  },
};

export const amplifiers = {
  code: { plain: "[ 05 ] // WHAT_IT_CONTROLS", technical: "[ 05 ] // AMPLIFIERS" } satisfies Copy,
  title: ["What Silvia", "can *control*."] satisfies Lines,
  intro: {
    plain:
      "Silvia sends commands to three kinds of interface. Most are everyday software. Others are machines in the physical world, or virtual worlds.",
    technical:
      "Amplifiers are output endpoints: applications, physical actuators and XR environments that consume decoder outputs through Silvia's SDKs and APIs.",
  } satisfies Copy,
  /** the base layer: the software people already use */
  software: {
    code: "[ A.00 ] // SOFTWARE",
    label: "Software",
    title: ["Apps. Games.", "Any screen."] satisfies Lines,
    text: {
      plain: "Type, click, scroll or play inside the apps people already use, from games to communication and research tools.",
      technical:
        "Desktop, web and mobile apps over REST, WebSocket, OSC and LSL. Map decoder classes to keys, pointer events and app commands.",
    } satisfies Copy,
    kinds: ["Web apps", "Desktop apps", "Mobile apps", "Games", "Assistive tools", "Research software"],
    /** illustrative mapping, shown like the Developers output */
    mapping: [
      ["LEFT", "previous item"],
      ["RIGHT", "next item"],
      ["REST", "nothing is sent"],
    ] satisfies [string, string][],
  },
  worlds: [
    {
      code: "[ A.01 ] // PHYSICAL_WORLD",
      label: "Physical world",
      title: ["Robots. Arms.", "Exoskeletons."],
      text: {
        plain: "Move a robot arm, guide a mobile robot, or drive an assistive device, with a person always in control.",
        technical:
          "ROS 2 nodes and robot teleoperation endpoints with confidence gating, rate limiting and human override.",
      },
    },
    {
      code: "[ A.02 ] // DIGITAL_WORLD",
      label: "Digital world",
      title: ["VR. AR.", "Whole worlds."],
      text: {
        plain: "Walk, grab and play inside virtual worlds, for research, training or rehabilitation.",
        technical: "Unity, Unreal and WebXR SDKs. XR as output and stimulus, with synchronized event markers.",
      },
    },
  ] satisfies { code: string; label: string; title: Lines; text: Copy }[],
};

export const compatibility = {
  code: "[ 06 ] // COMPATIBILITY",
  lead: {
    plain:
      "Silvia is being built to work with the headsets, tools and machines researchers already use, so nobody has to start from zero.",
    technical:
      "Designed around open standards and existing SDKs, so your current hardware, data formats and tooling keep working.",
  } satisfies Copy,
  tag: "[ Designed to work with ]",
  footnote:
    "Integrations in development. Silvia is an independent project and is not affiliated with or endorsed by these companies. All trademarks belong to their owners.",
};

/**
 * Iteration 5: section 05, "How it's built", replaces "Developers". Plain gets the short version and a
 * way to the full one; Technical gets the architecture (plugins in, one core, plugins out), the signal
 * processing, the models and their metrics, and the API (the old Developers content).
 */
export type BuildStatus = "sim" | "planned";
export const built = {
  code: "05 · How it's built",
  title: ["How it's", "built."] satisfies Lines,
  status: { sim: "In the prototype, simulated", planned: "Planned" } satisfies Record<BuildStatus, string>,
  plain: {
    lead: "Here's the short version. The Technical view has the details, the models and the code.",
    points: [
      { title: "Headsets and apps plug in", text: "Each headset and each app connects to Silvia once. Adding a new one doesn't change anything else." },
      { title: "It learns each person", text: "Everyone's brain signals are a bit different, so Silvia learns them one person at a time and tells you how accurate it is." },
      { title: "Apps only get commands", text: "Your app receives simple commands. The brain signals themselves stay in Silvia." },
    ],
    button: "Show the technical details",
  },
  technical: {
    lead: "A plugin-based pipeline: input plugins for headsets, one core that processes and decodes, output plugins for apps and devices. This describes the planned system; the prototype simulates every part of it.",
    tabs: ["Architecture", "Signal processing", "Models and metrics", "API"],
    architecture: {
      columns: [
        {
          title: "Input plugins",
          sub: "One per headset or source",
          items: [
            { name: "Simulated headset", text: "4 channels over C3, Cz, C4, CPz", status: "sim" },
            { name: "BrainFlow", text: "OpenBCI Cyton, Muse S; g.tec and Ganglion next", status: "sim" },
            { name: "Lab Streaming Layer", text: "Any LSL EEG stream", status: "planned" },
            { name: "Vendor SDKs", text: "Emotiv Cortex", status: "planned" },
            { name: "File replay", text: "XDF, EDF, BIDS-EEG", status: "planned" },
          ],
        },
        {
          title: "Silvia core",
          sub: "The same for every headset and output",
          items: [
            { name: "Acquisition and sync", text: "One clock, ring buffer, cue markers", status: "sim" },
            { name: "Preprocessing", text: "Notch, 8–30 Hz band-pass, re-reference, artifact flags", status: "sim" },
            { name: "Decoder", text: "One versioned model per person and task", status: "sim" },
            { name: "Safety gate", text: "Confidence minimum, pause, manual override", status: "sim" },
            { name: "Router", text: "Each command to every connected output", status: "sim" },
            { name: "Project store", text: "Sessions, models and runs, encrypted", status: "planned" },
          ],
        },
        {
          title: "Output plugins",
          sub: "One per app or device",
          items: [
            { name: "Demo game", text: "Built in, for testing a profile", status: "sim" },
            { name: "WebSocket · JSON", text: "Any language, no SDK", status: "sim" },
            { name: "ROS 2 node", text: "Robot arms and mobile robots", status: "planned" },
            { name: "Unity · Unreal · WebXR", text: "Games, simulations, VR", status: "planned" },
            { name: "LSL outlet · OSC", text: "Research tools", status: "planned" },
            { name: "Keyboard and mouse", text: "Any app on the computer", status: "planned" },
          ],
        },
      ] satisfies { title: string; sub: string; items: { name: string; text: string; status: BuildStatus }[] }[],
      note: "A plugin implements one small interface. The core never changes when a headset or an output is added.",
      code: `interface InputPlugin {
  id: string;                        // "brainflow.cyton"
  rate: number;                      // samples per second
  channels: ChannelInfo[];           // name, 10–20 position, unit
  start(onChunk: (x: Float32Array[], t0: number) => void): void;
  impedance?(): Promise<number[]>;   // kΩ per channel, if reported
}

interface OutputPlugin {
  id: string;                        // "ws.json"
  send(cmd: { name: string; confidence: number; model: string; at: number }): void;
}`,
    },
    signal: {
      pipeline: ["Raw EEG", "Notch 50/60 Hz", "Band-pass 8–30 Hz", "Re-reference", "Window 1 s", "CSP", "LDA", "Confidence", "Gate", "Command"],
      specs: [
        ["Input", "250–256 Hz; 3–8 channels over the sensorimotor cortex (C3, Cz, C4, CPz in the prototype), 10–20 positions"],
        ["Contact check", "Impedance where the device reports it (good under 10 kΩ), plus 50/60 Hz line-noise power per channel"],
        ["Synchronization", "Samples and cue markers on one LSL clock; drift corrected per chunk"],
        ["Filtering", "Notch at the mains frequency; 4th-order Butterworth band-pass 8–30 Hz, zero-phase offline and causal online"],
        ["Re-reference", "Common average"],
        ["Artifacts", "A trial is flagged when peak-to-peak amplitude passes 100 µV or a frontal blink pattern shows; flagged trials are left out by default and can be switched back on"],
        ["Training epochs", "Cue-locked, 0.5–2.5 s after the cue; 4 s of imagery per trial"],
        ["Online decoding", "1 s sliding window, a decision every 0.6–1 s, about 15 ms processing"],
      ] satisfies [string, string][],
    },
    models: {
      rows: [
        { name: "CSP + LDA", tag: "Default", how: "4 CSP filters → log-variance → shrinkage LDA", fits: "From about 20 trials; fast and easy to inspect", status: "sim" },
        { name: "Filter-bank CSP + LDA", tag: "", how: "CSP in 6 sub-bands (8–30 Hz), mutual-information feature selection", fits: "People whose rhythm sits outside the usual band", status: "sim" },
        { name: "Riemannian", tag: "", how: "Covariance matrices → tangent space → logistic regression", fits: "More stable from one day to the next", status: "sim" },
        { name: "EEGNet", tag: "", how: "Compact convolutional network on the filtered signal", fits: "Hundreds of trials; overfits small sessions", status: "sim" },
        { name: "Your own model", tag: "", how: "A Python plugin with a scikit-learn style fit / predict_proba", fits: "Custom research", status: "planned" },
      ] satisfies { name: string; tag: string; how: string; fits: string; status: BuildStatus }[],
      metrics: [
        ["Offline", "Accuracy from stratified 5-fold cross-validation (the whole pipeline refit in each fold), 95% Wilson interval, chance level and p-value for that number of trials"],
        ["Per class", "Confusion matrix, sensitivity, specificity, precision, F1, Cohen's kappa, ROC curve and AUC"],
        ["Behaviour", "Learning curve, confidence histogram, CSP patterns, feature space with the decision boundary"],
        ["Live", "Hit rate against chance, command accuracy, ignored commands, delay per command, information transfer rate (bits/min)"],
      ] satisfies [string, string][],
      compare: "In the prototype's Train step, every model is scored on the same trials and you choose which one a profile uses.",
    },
  },
};

export const developers = {
  code: "05 · How it's built",
  lead: {
    plain:
      "You train the profile in Silvia's app, with no code. Your app only listens: Silvia sends one small message for each command, and your code decides what it does.",
    technical:
      "Training runs in the app: preprocessing, model and settings are automatic (an advanced mode to change them is planned). Apps receive JSON messages over a WebSocket, so any language works without an SDK.",
  } satisfies Copy,
  features: [
    { key: "Interface", value: "A WebSocket with JSON messages: any language" },
    { key: "Your app gets", value: "The command, how sure it is, and when. Not brain data" },
    { key: "Formats", value: "Works with LSL, BrainFlow and MNE data" },
    { key: "Safety", value: "Only act when sure, pause and override" },
    { key: "AI assistants", value: "Planned: Claude and others can read your projects over MCP. Never live commands" },
  ],
  note: "Illustrative: the interface is planned, not built yet.",
  code_samples: {
    javascript: `// any language with a WebSocket works: no SDK needed
const ws = new WebSocket("wss://localhost:7820/commands?key=sk_test_…");

ws.onmessage = (e) => {
  const c = JSON.parse(e.data);            // one message per command
  if (c.name === "LEFT") moveLeft();       // your code decides what it does
  if (c.name === "RIGHT") moveRight();
};`,
    python: `import json, websocket                    # any WebSocket client works

ws = websocket.create_connection("wss://localhost:7820/commands?key=sk_test_…")
for message in ws:                         # one message per command
    c = json.loads(message)
    if c["name"] == "LEFT":
        move_left()                        # your code decides what it does
    elif c["name"] == "RIGHT":
        move_right()`,
    message: `# What Silvia sends: one JSON message per command
{"name": "LEFT", "confidence": 0.86, "model": "v1", "at": "14:02:11.512"}

# Only commands at least as sure as your minimum (e.g. 0.75) are sent.
# Commands only: brain signals stay in Silvia unless you allow access.`,
  },
  /** what Silvia sends → what your app does with it */
  output: [
    ["LEFT", "0.86", "moveLeft()"],
    ["RIGHT", "0.81", "moveRight()"],
    ["RIGHT", "0.77", "moveRight()"],
    ["LEFT", "0.84", "moveLeft()"],
    ["LEFT", "0.79", "moveLeft()"],
    ["RIGHT", "0.88", "moveRight()"],
  ],
};

export const useCases = {
  code: "04 · Who it's for",
  title: ["Who", "it's for."] satisfies Lines,
  /** iteration 5: Plain names the people it can help in the end, in general words */
  lead: {
    plain: "The teams who run brain-headset studies, and the people who'll use what they build, including people who find it hard to move or speak.",
    technical: "Teams who set up and run BCI sessions: researchers first, then the rehab, robotics and software teams who build on their work.",
  } satisfies Copy,
  rows: [
    {
      n: "01",
      title: { plain: "Researchers", technical: "BCI researchers & ML engineers" },
      hook: { plain: "First users.", technical: "Silvia's first users." },
      /** icons from components/ui/Mark.tsx: a brand's own mark, or a line icon */
      marks: ["eeg", "python"],
      example: {
        plain: "Run sessions with any headset and see clearly how well it works for each person.",
        technical: "Multi-headset EEG recording, per-user decoders with cross-validation, model comparison, versioned profiles and runs; CSV and JSON export.",
      },
      tags: "Neuroscience · Machine learning · HCI",
    },
    {
      n: "02",
      title: { plain: "Health and rehab teams", technical: "Rehab research teams" },
      hook: { plain: "Partners.", technical: "Collaborators." },
      marks: ["hand"],
      example: {
        plain: "Build tools for people who find it hard to move or speak.",
        technical: "Motor-imagery-triggered assistive devices, such as a hand orthosis after a stroke, with a confidence minimum and therapist override.",
      },
      tags: "Neurorehab · Assistive tech",
      note: "Silvia is a research and development tool, not a medical device.",
    },
    {
      n: "03",
      title: { plain: "Robotics teams", technical: "Robotics teams" },
      hook: { plain: "Partners.", technical: "Collaborators." },
      marks: ["ros"],
      example: {
        plain: "Let someone guide a robot with their brain signals, while a person can always stop it.",
        technical: "BCI teleoperation over ROS 2, behind a confidence minimum, with a human-in-the-loop stop.",
      },
      tags: "Robotics · Assistive devices",
    },
    {
      n: "04",
      title: { plain: "App and game makers", technical: "Software & game teams" },
      hook: { plain: "Partners.", technical: "Collaborators." },
      marks: ["code", "unity", "unreal"],
      example: {
        plain: "Add brain control to an app or a game without building the hard part yourself.",
        technical: "Commands over a WebSocket (JSON) into any app or game engine; no decoding code to write.",
      },
      tags: "Games · Accessibility · Neurofeedback",
    },
  ] satisfies { n: string; title: Copy; hook: Copy; marks: string[]; example: Copy; tags: string; note?: string }[],
  footnote: "Logos show planned integrations. Silvia is an independent project, not affiliated with these companies.",
};

export const marquee = {
  rowA: ["Any headset", "Any app", "Any robot", "Any world", "Open standards", "Human in the loop"],
  rowB: ["Connect", "Record", "Train", "Send", "Test"],
};

export const principles = {
  code: "06 · Principles",
  /**
   * iteration 5: Plain titles say it in everyday words; Technical keeps the usual terms and adds how.
   * Each title is two lines, set by hand, so the three boxes line up (2026-12-01).
   */
  items: [
    {
      code: "T.01",
      title: { plain: ["Works with", "any headset"], technical: ["Hardware-", "neutral"] },
      text: {
        plain: "We don't sell headsets, and Silvia isn't tied to one maker.",
        technical: "Devices connect through BrainFlow, LSL and vendor SDK plugins. No lock-in to one maker's hardware or file format.",
      },
    },
    {
      code: "T.02",
      title: { plain: ["A person stays", "in control"], technical: ["Human", "in the loop"] },
      text: {
        plain: "Someone can always pause, correct or take over.",
        technical: "A confidence minimum, pause and manual override at every output. Overrides are logged with the run.",
      },
    },
    {
      code: "T.03",
      title: { plain: ["Honest", "results"], technical: ["No", "magic"] },
      text: {
        plain: "No mind reading and no big promises. Silvia shows how well it works, so you can check.",
        technical: "Every score comes with its validation method, a 95% interval and the chance level for that number of trials.",
      },
    },
  ] satisfies { code: string; title: Record<"plain" | "technical", Lines>; text: Copy }[],
  /** data privacy: what the design intends, not what's built (the prototype only uses simulated data) */
  privacy: {
    code: "T.04",
    title: { plain: "Private by design", technical: "Private by design" } satisfies Copy,
    text: {
      plain: "Brain recordings are personal. Silvia is designed to keep them protected, and apps only get commands unless you allow more.",
      technical:
        "Brain recordings are personal data. Processing runs locally; apps receive decoded commands, and raw EEG only reaches an app you explicitly authorize.",
    } satisfies Copy,
    status: "This is the plan. It isn't built yet, and the prototype only uses simulated data.",
    more: "How we plan to handle data",
    details: [
      ["Storage", "Recordings are stored encrypted, inside your project."],
      ["Access", "Only the people you add to a project can open its recordings. Wearers are listed by a code, not a name."],
      ["Sharing with apps", "Apps receive decoded commands (like LEFT, 86% sure) by default. Raw brain signals only reach an app you explicitly authorise."],
      ["Deleting", "You can delete a recording, or a whole project, at any time."],
    ] satisfies [string, string][],
  },
};

export const questions = {
  code: "07 · Questions",
  email: "hello@silvia.[tbd]",
  /** iteration 5: Plain has the few questions everyone asks; Technical has the ones developers and researchers ask */
  intro: {
    plain: "The questions people ask us most.",
    technical: "What researchers and developers ask us most.",
  } satisfies Copy,
  items: {
    plain: [
      { q: "Who is Silvia for?", a: "Researchers and developers who work with brain headsets. It isn't a product for patients." },
      { q: "Do I need surgery?", a: "No. Silvia works with headsets you wear, like a cap or a headband." },
      { q: "Can Silvia read my thoughts?", a: "No. It only learns a few patterns that a person practises on purpose, and nothing else." },
      {
        q: "What happens to the brain recordings?",
        a: "They stay protected in your project, and apps only get commands unless you allow more. That's the plan. The prototype only uses simulated data.",
      },
      { q: "When can I try it?", a: "Now, as a clickable prototype on a laptop. You don't need a headset." },
    ],
    technical: [
      {
        q: "Which headsets does it support?",
        a: "In the prototype, a simulated 4-channel headset, Muse S and OpenBCI Cyton (all simulated). The design reads any device through BrainFlow or Lab Streaming Layer, plus vendor SDK adapters. Emotiv, g.tec Unicorn and OpenBCI Ganglion are planned.",
      },
      {
        q: "Is it plugin-based?",
        a: "Yes. Headsets and outputs are plugins behind one interface. An input plugin delivers timestamped samples, channel names and, where the device reports it, impedance. An output plugin receives commands. The core pipeline doesn't change when you add one.",
      },
      {
        q: "Which models can I use?",
        a: "CSP + LDA by default. Filter-bank CSP, a Riemannian classifier (tangent space + logistic regression) and EEGNet can be compared on the same trials, and you pick one per profile. The prototype simulates their scores. Your own model as a Python plugin is planned.",
      },
      {
        q: "How is accuracy measured?",
        a: "Stratified 5-fold cross-validation with the whole pipeline refit inside each fold, reported with a 95% Wilson interval, the chance level for that number of trials, per-class sensitivity and specificity, Cohen's kappa and ROC AUC. Live tests add hit rate and information transfer rate.",
      },
      {
        q: "What's the latency?",
        a: "Each decision reads the last 1 s of signal, and processing adds about 15 ms. In the demo game a decision goes out every 0.6 to 1 s, depending on the speed you choose.",
      },
      {
        q: "What does my app receive?",
        a: "JSON over a WebSocket: the command, its confidence, the model version and a timestamp. Raw EEG only reaches an app you explicitly authorize, as an LSL stream.",
      },
      {
        q: "Can I export the data?",
        a: "Yes, for results: in the prototype, Export downloads the runs as CSV and the whole project (runs, model versions, settings) as JSON, both marked as simulated. Planned: sessions as XDF or BIDS-EEG.",
      },
      {
        q: "Is Silvia a medical device?",
        a: "No. It's a research and development tool. Any clinical use would need its own validation and approvals.",
      },
    ],
  } satisfies Record<"plain" | "technical", { q: string; a: string }[]>,
};

export const openChannel = {
  code: "08 · Early access",
  title: ["Get early", "*access*."] satisfies Lines,
  lead: {
    plain: "Silvia is still being built. Leave your email and we'll let you know when you can try it.",
    technical: "Silvia is in early development. Leave your email for early access to the SDK, the plugin interface and the first supported headsets.",
  } satisfies Copy,
  /** LP-07: an ordinary form, with labels and one clear button */
  fields: {
    email: "Email",
    emailHint: "We'll only email you about Silvia. Unsubscribe anytime.",
    role: "I am a",
    idea: "What would you build?",
    optional: "Optional",
    ideaPlaceholder: "For example: a VR exercise that responds to imagined movement",
    submit: "Request early access",
  },
  roles: ["Researcher", "Developer", "Clinician / rehab", "Robotics", "XR", "Student"],
  small: "We'll only email you about Silvia. Unsubscribe anytime.",
  states: {
    loading: "Sending…",
    success: "Done. You're on the list, and we'll write to you first.",
    invalid: "That email doesn't look right. Please check it and try again.",
    error: "Something went wrong, so your email wasn't sent. Please try again in a moment.",
  },
};

/** Where the landing serves the poster PDF (scripts/poster-pdf.mjs writes it to public/). */
export const POSTER_PDF = "/silvia-poster-a3.pdf";
/** iteration 4: the site's way into the prototype: a clean prototype, at its first step (Set up) */
export const PROTOTYPE_START = "/prototype?start=1";

/** The A3 poster (app/poster): the story on one sheet. Everything else reuses the landing's Plain copy. */
export const poster = {
  label: "Silvia · A3 poster",
  status: "Early development · early access open",
  help: "A3 portrait, one sheet. Print with npm run poster:pdf, or ⌘P → A3, margins none, background graphics on.",
  /** the headline, three lines on the sheet's width */
  title: ["Software that connects", "brain headsets to", "any interface."],
  qr: "Scan to open the live page",
  /** what it does, naming the exact signal (the user: "if you talk about signal, say the exact type") */
  lead: "For BCI researchers and ML engineers. Silvia reads EEG from a brain headset, learns how one person's EEG changes when they imagine squeezing their left or right hand, and sends LEFT or RIGHT to an app, a robot or a robotic glove.",
  /** the sheet tells the story in its own order: problem, solution, what it looks like, who it's for */
  agenda: "Problem · Solution · One example, step by step · Who it's for",
  problem: {
    title: "Every team builds it from scratch.",
    stat: "5 headsets × 5 interfaces = 25 custom bridges",
    text: "Each headset streams EEG in its own format. Each app, robot or VR world expects its own commands. So each lab writes the code in between again, for every project.",
  },
  solution: {
    title: "Silvia connects each one once.",
    stat: "5 + 5 = 10 connections, built once",
    text: "Headsets stream their EEG into Silvia. Silvia turns it into LEFT or RIGHT commands, with how sure it is. Apps, robots and gloves only listen for those commands.",
  },
  product: {
    title: "What it looks like.",
    sub: "A researcher trains a profile for participant P-07, so that imagining a hand squeeze can move a robotic glove. Prototype screens, simulated data.",
  },
  customers: "Researchers first, then the teams who build on their work. What Silvia does for each:",
  codes: {
    problem: "01 · The problem",
    solution: "02 · The solution",
    product: "03 · One example, step by step",
    customers: "04 · Who it's for",
  },
  download: "Download the poster",
  downloadNote: "PDF · A3",
};

export const footer = {
  status: "Early development · accepting early access",
  colophon: "Next.js · three.js",
};

export const sectors = {
  hero: "[00] SILVIA",
  manifesto: "[01] SOLUTION",
  signal: "[02] HEADSETS",
  problem: "[03] PROBLEM",
  protocol: "[04] PRODUCT",
  amplifiers: "[05] CONTROLS",
  compat: "[06] WORKS WITH",
  developers: "[07] DEVELOPERS",
  usecases: "[08] WHO IT'S FOR",
  principles: "[09] PRINCIPLES",
  faq: "[10] FAQ",
  cta: "[11] EARLY ACCESS",
  footer: "[12] END",
} as const;
