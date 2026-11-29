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
    { n: "05", label: "Developers", href: "#developers", chapter: "developers" },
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
  audience: {
    plain: "For BCI researchers and developers who set up EEG sessions. Not a medical product for patients.",
    technical: "For BCI researchers and ML engineers who run EEG sessions. A research tool, not a medical device.",
  } satisfies Copy,
  /** LP-01: what it does, in two sentences: the product vision (the prototype shows one case of it) */
  lead: {
    plain:
      "Silvia connects brain headsets from any maker and learns each person's brain signals. It turns them into commands for apps, games, robots, VR and other devices.",
    technical:
      "A hardware-agnostic BCI platform: acquire EEG from any supported headset, train and evaluate per-user decoders, and route their commands to apps, robots and XR in real time.",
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
  lead: {
    plain:
      "Small sensors on the scalp pick up the brain's electrical activity, called EEG. When someone imagines squeezing one hand, the signal on the other side of the head changes a little. Silvia learns that change for one person and turns it into a command, like LEFT or RIGHT.",
    technical:
      "Non-invasive EEG from the scalp. In motor imagery, imagining a left- or right-hand movement weakens the mu and beta rhythms over the opposite motor cortex. A per-user decoder learns that pattern from labelled trials and maps it to a command, such as LEFT or RIGHT.",
  } satisfies Copy,
  /** LP-05: the longer explanation, folded away */
  more: {
    label: "More detail",
    text: {
      plain:
        "The signals are tiny: 10 to 100 millionths of a volt. The change happens over the part of the brain that controls movement, on top of the head. Imagining a movement quiets a rhythm there that beats 8 to 30 times a second. This is called motor imagery. A system that turns it into commands is a brain-computer interface (BCI). It needs no surgery, and it isn't mind reading: the software only learns this one pattern, which the person practises on purpose.",
      technical:
        "Amplitudes of 10 to 100 µV. Imagining a left-hand movement suppresses 8–30 Hz mu and beta power over C4, and a right-hand movement over C3 (event-related desynchronization). The default pipeline band-passes 8–30 Hz, learns common spatial patterns, and classifies with LDA, cross-validated per person.",
    } satisfies Copy,
  },
  steps: [
    {
      n: "01",
      name: { plain: "Sense", technical: "Acquire" },
      text: {
        plain: "Sensors over the hand areas of the brain record EEG, 256 times a second.",
        technical: "Multi-channel EEG at 256 Hz over C3, Cz and C4, timestamped and synchronized.",
      },
    },
    {
      n: "02",
      name: { plain: "Learn", technical: "Decode" },
      text: {
        plain: "Silvia learns how one person's EEG changes when they imagine using their left or right hand.",
        technical: "Filtering, feature extraction and per-user classification of left- vs right-hand motor imagery.",
      },
    },
    {
      n: "03",
      name: { plain: "Act", technical: "Actuate" },
      text: {
        plain: "It sends the command to an app, a game, a robot arm or a VR world.",
        technical: "Commands with their confidence, to any app over a WebSocket, and to robots and XR through adapters.",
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
    plain:
      "Every headset sends its data in its own format, and every app or robot expects its own commands. So each lab writes its own code to connect them, again and again.",
    technical:
      "Acquisition, synchronization, preprocessing and deployment code is rebuilt for each headset, experiment and application.",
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
  after: "5 + 5 = 10 connections. Built once.",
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
    plain: "Connect each headset once. Connect each app or machine once. Silvia handles everything in between.",
    technical: "N × M point-to-point integrations become N + M adapters behind one common interface.",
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
    plain:
      "These are screens from the Silvia prototype, in the order a researcher uses them. The example: a stroke patient, P-07, imagines squeezing a hand; Silvia learns that brain signal and uses it to close a robotic glove. The headset and the data are simulated.",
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
        plain: "The researcher names the study and chooses what P-07 will control: left or right hand.",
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
        plain: "The researcher puts the headset on P-07. Silvia finds it and checks the 4 sensors over the hand areas.",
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
        plain: "P-07 sees “Imagine squeezing your left hand” or “right hand”, 20 times. Silvia records each try and sets aside the ones with a blink.",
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
        plain: "Silvia learns how P-07's EEG differs between left and right. It then says how often it tells them apart, on tries it didn't learn from.",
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
        plain: "Choose where LEFT and RIGHT go, and how sure Silvia must be before it sends anything: 75% by default.",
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
        plain: "A live test: P-07 moves a dot to 10 targets by imagining a hand. Then a verdict, next to what guessing would score.",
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
        plain: "What the researcher builds with it: when P-07 imagines squeezing the weak hand, a robotic glove closes it.",
        technical: "The LEFT / RIGHT profile triggers a hand orthosis, gated by the confidence minimum, with the therapist able to pause.",
      },
    },
  ] satisfies { n: string; name: string; step: Copy; shot: string; demo: number; alt: string; text: Copy; open?: boolean; poster?: boolean }[],
  /** the block that closes the tour (id "try") */
  tryIt: {
    title: "Try the prototype",
    text: "Click through the whole flow as the operator. The headset and the person wearing it are simulated, so no hardware is needed.",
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

export const developers = {
  code: "05 · Developers",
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
  lead: "The people who set up and run BCI sessions: researchers first, then the teams who build on their work.",
  rows: [
    {
      n: "01",
      title: "BCI researchers & ML engineers",
      hook: "Silvia's first users.",
      /** icons from components/ui/Mark.tsx: a brand's own mark, or a line icon */
      marks: ["eeg", "python"],
      example: {
        plain: "Record EEG from any headset, train a left/right hand profile for each person, and compare test results. No setup scripts.",
        technical: "Multi-headset EEG recording, per-user decoders with cross-validation, versioned profiles and runs; export planned.",
      },
      tags: "Neuroscience · Machine learning · HCI",
    },
    {
      n: "02",
      title: "Rehab research teams",
      hook: "Collaborators.",
      marks: ["hand"],
      example: {
        plain: "After a stroke, a robotic glove closes the patient's weak hand when their EEG shows they imagine squeezing it.",
        technical: "Motor-imagery-triggered hand orthosis for stroke rehab, with a confidence minimum and therapist override.",
      },
      tags: "Neurorehab · Assistive tech",
      note: "Silvia is a research and development tool, not a medical device.",
    },
    {
      n: "03",
      title: "Robotics teams",
      hook: "Collaborators.",
      marks: ["ros"],
      example: {
        plain: "A robot arm turns left or right when the wearer imagines moving that hand. A person can always stop it.",
        technical: "BCI teleoperation over ROS 2, behind a confidence minimum, with a human-in-the-loop stop.",
      },
      tags: "Robotics · Assistive devices",
    },
    {
      n: "04",
      title: "Software & game teams",
      hook: "Collaborators.",
      marks: ["code", "unity", "unreal"],
      example: {
        plain: "A game or an app gets LEFT and RIGHT commands from the player's EEG, without building the EEG part.",
        technical: "LEFT / RIGHT commands over a WebSocket (JSON) into any app or game engine; no decoding code to write.",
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
  items: [
    { code: "T.01", title: "Hardware-neutral", text: "We don't sell headsets. Silvia is built to work with headsets from different makers." },
    { code: "T.02", title: "Human in the loop", text: "A person can always pause, correct or override." },
    {
      code: "T.03",
      title: "No magic",
      // iteration 4: two lines, like the other principles
      text: "No mind reading, no miracle claims. Signals, models and results you can check.",
    },
  ],
  /** data privacy: what the design intends, not what's built (the prototype only uses simulated data) */
  privacy: {
    code: "T.04",
    title: "Private by design",
    text: "Brain recordings are personal data. Silvia is designed so they stay protected, and so apps get commands, never your brain signals, unless you allow it.",
    status: "This is how we're designing it. It isn't built yet: the prototype only uses simulated data.",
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
  items: [
    {
      q: "Who is Silvia for?",
      a: "For researchers and developers who set up EEG sessions with a person wearing a headset. It isn't a product for patients.",
    },
    { q: "Do I need surgery?", a: "No. Silvia works with headsets you wear, like a cap or a headband." },
    {
      q: "Can Silvia read my thoughts?",
      a: "No. It only learns one pattern a person practises on purpose, like imagining squeezing their left or right hand. Nothing else.",
    },
    {
      q: "What happens to the brain recordings?",
      a: "They're personal data, so Silvia is designed to keep them protected: stored encrypted in your project, and apps get commands, not brain signals, unless you allow it. This is planned; the prototype only uses simulated data.",
    },
    {
      q: "Is Silvia a medical device?",
      a: "No. Today it's a tool for research and development teams. Any clinical use would come later, with the right approvals.",
    },
    {
      q: "When can I try it?",
      a: "Now, as a clickable prototype: open it on a laptop and use a simulated headset. The full product is in early development; join early access to hear first.",
    },
  ],
};

export const openChannel = {
  code: "08 · Early access",
  title: ["Get early", "*access*."] satisfies Lines,
  lead: "Silvia is in early development. Leave your email and we'll write to you first when you can try it.",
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
  roles: ["Researcher", "Developer", "Clinician / rehab", "Robotics", "XR", "Student", "Just curious"],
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
