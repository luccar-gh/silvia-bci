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
type NavLink = { label: Copy; href: string; small?: string };

export const nav = {
  links: [
    { label: "How it works", href: "#protocol" },
    { label: { plain: "What it controls", technical: "Amplifiers" }, href: "#amplifiers" },
    { label: "Developers", href: "#developers" },
    { label: "FAQ", href: "#questions" },
    { label: "Early access", href: "#open-channel" },
  ] as NavLink[],
  /** the footer's way to the prototype (its main button is in the top bar) */
  prototype: { label: "Prototype", href: "/prototype", small: "#try" } as NavLink,
  /** the main call to action everywhere: the prototype (below 1024 px it scrolls to the "Try the prototype" block) */
  cta: "Try the prototype",
  /** the poster PDF, always one click away */
  poster: "Download poster",
  posterHint: "Download the poster (PDF, A3)",
};

export const modeSwitch = {
  label: { plain: "Plain", technical: "Technical" },
  short: { plain: "Plain", technical: "Tech" },
  hint: {
    plain: "Rewrite this page in plain words",
    technical: "Rewrite this page for developers",
  },
};

export const hero = {
  /** the small lines above the title; the last is the old headline, kept small */
  hud: ["[ SILVIA ]", "Early development · 2026", "Brain in. World out."],
  /** what it is, literally, before anything else */
  title: ["Software that", "connects brain", "headsets to any", "interface."],
  lead: {
    plain:
      "Headsets can already read the brain's electrical signals. Silvia turns them into commands for any interface: apps, robots or virtual reality.",
    technical:
      "A hardware-agnostic platform for brain-computer interfaces. Ingest signals from any supported headset, train and evaluate per-user decoders, and route outputs to any application, robot or XR endpoint in real time.",
  } satisfies Copy,
  /** the main button: opens the prototype from 1024 px up, scrolls to the "Try the prototype" block below */
  tryIt: "Try the prototype",
  /** the second button: scrolls to the tour */
  secondary: "See how it works",
  hint: "Move your cursor through the brain",
  hintTouch: "Touch the brain",
  ticker: "Five steps ↘ Connect · Record · Train · Send · Test",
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
  code: "[ 02 ] // HOW_A_HEADSET_WORKS",
  title: ["How a brain", "headset", "*works*."] satisfies Lines,
  lead: {
    plain:
      "Every time you think about moving your hand, your brain sends out tiny electrical signals. A brain-computer interface (BCI) is a headset that picks up those signals and turns them into commands a machine can follow. No surgery. No mind reading. Just patterns, learned with practice.",
    technical:
      "Non-invasive BCIs record electrical brain activity (EEG) from the scalp. Task-related patterns, such as motor imagery, are detected by a trained decoder and mapped to discrete or continuous control signals.",
  } satisfies Copy,
  steps: [
    {
      n: "01",
      name: { plain: "Sense", technical: "Acquire" },
      text: { plain: "A headset picks up brain signals.", technical: "Multi-channel EEG, timestamped and synchronized." },
    },
    {
      n: "02",
      name: { plain: "Learn", technical: "Decode" },
      text: {
        plain: "Software learns what a person's patterns mean.",
        technical: "Filtering, feature extraction, per-user classification.",
      },
    },
    {
      n: "03",
      name: { plain: "Act", technical: "Actuate" },
      text: {
        plain: "Something responds: an app, a robot or a virtual world.",
        technical: "Commands streamed to app, robotics and XR endpoints.",
      },
    },
  ] satisfies { n: string; name: Copy; text: Copy }[],
  glossaryLabel: "Glossary · hover, focus or tap",
  glossary: [
    { term: "BCI", def: "Brain-computer interface: a way for brain signals to control a machine." },
    { term: "EEG", def: "Electroencephalography: reading the brain's electrical activity through sensors on the scalp." },
    { term: "VR / AR", def: "Virtual and augmented reality: digital worlds you see through a headset." },
    { term: "Amplifier", def: "In Silvia: any app, robot or virtual world a mind can control.", only: "technical" },
  ] as { term: string; def: string; only?: "technical" }[],
};

export const problem = {
  code: "[ 03 ] // THE_PROBLEM",
  title: ["Today, every", "team builds it", "from scratch."] satisfies Lines,
  /** the poster's half-width column: two lines, level with the solution's title */
  posterTitle: ["Every team builds", "it from scratch."],
  lead: {
    plain:
      "Headsets, apps, robots and VR don't speak the same language. So every lab, clinic and startup writes its own code to connect them, again and again.",
    technical:
      "BCI development is fragmented. Acquisition, synchronization, preprocessing and deployment layers are rebuilt per headset, per experiment and per application, raising cost and slowing every iteration.",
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
    technical: "5 headsets × 5 amplifiers = 25 custom bridges",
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
  /** labels of the static before/after frames (phones, reduced motion) */
  beforeLabel: "Today",
  afterLabel: "With Silvia",
  caption: {
    plain: "Connect each headset once. Connect each app or machine once. Silvia handles everything in between.",
    technical: "N × M point-to-point integrations become N + M adapters behind one common interface.",
  } satisfies Copy,
};

export const protocol = {
  code: "[ 04 ] // WHAT_IT_LOOKS_LIKE",
  title: ["What Silvia", "looks like."] satisfies Lines,
  lead: "One app, five steps, from putting on the headset to the result. These are screens from the clickable prototype, with simulated data.",
  /**
   * The prototype's steps after Set up (a form). `name` is set very large, `step` is the
   * prototype's own menu name, `shot` its screenshot in public/screens (npm run screens),
   * `demo` the ?demo= link that opens that step with sample data.
   */
  steps: [
    {
      n: "01",
      name: "Connect",
      step: "Connect headset",
      shot: "01-connect",
      demo: 2,
      alt: "The Connect headset screen: a simulated headset is connected, a 3D head shows the sensor TP10 with poor contact, and the live signal runs below.",
      text: {
        plain: "Put on a headset. Silvia finds it and checks every sensor.",
        technical:
          "Auto-discovery for supported EEG headsets, then a contact and signal-quality check on every sensor, with a guided fix before you record.",
      },
    },
    {
      n: "02",
      name: "Record",
      step: "Record data",
      shot: "02-record",
      demo: 3,
      alt: "The Record data screen: the cue “Imagine moving your LEFT hand” during trial 4 of 8, the live signal, and a list of trials with one flagged as noisy.",
      text: {
        plain: "Follow the cues on screen while Silvia records the brain signals.",
        technical:
          "Cue-based recording: every trial is labeled and marked on the signal, and blinks or movement are flagged automatically.",
      },
    },
    {
      n: "03",
      name: "Train",
      step: "Train model",
      shot: "03-train",
      demo: 4,
      alt: "The Train model screen: 83% accuracy, 162 ms, the model marked ready to use, and the trials where it was unsure.",
      text: {
        plain: "Silvia learns what one person's signals mean, and says how accurate it is.",
        technical: "Per-user decoder training with cross-validated accuracy, latency, and the trials where the model is unsure.",
      },
    },
    {
      n: "04",
      name: "Send",
      step: "Send to an app",
      shot: "04-send",
      demo: 5,
      alt: "The Send to an app screen: the demo game is chosen, LEFT and RIGHT are mapped to moves, and only commands at least 75% sure are sent.",
      text: {
        plain: "Choose what the commands control: a game or your own app today, robots and VR later.",
        technical:
          "Map decoded classes to actions in your app through the SDK, behind a confidence gate. Adapters for Unity, ROS 2 and WebXR are planned.",
      },
    },
    {
      n: "05",
      name: "Test",
      step: "Test and improve",
      shot: "05-test",
      demo: 6,
      alt: "The Test and improve screen: a live run moves a dot toward a target, and a log lists each command and whether it moved the dot.",
      text: {
        plain: "Try it live, see what worked, and improve it.",
        technical: "Live closed-loop runs with per-command confidence and latency, a manual override, and saved runs to compare.",
      },
    },
  ] satisfies { n: string; name: string; step: string; shot: string; demo: number; alt: string; text: Copy }[],
  /** the block that closes the tour (id "try") */
  tryIt: {
    title: "Try the prototype",
    text: "Click through the whole flow with a simulated headset: connect, record, train, send and test. No hardware needed.",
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
      ["REST", "select"],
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
  code: "[ 07 ] // DEVELOPERS",
  lead: {
    plain: "If you write code, this is how short it gets. If you don't, this is all the work your team gets to skip.",
    technical: "Python and TypeScript SDKs, a CLI and real-time APIs. Same five calls, any headset, any Amplifier.",
  } satisfies Copy,
  features: [
    { key: "SDKs", value: "Python · TypeScript · C# for Unity" },
    { key: "CLI", value: "init, connect, record, train, amplify" },
    { key: "Streams", value: "Real-time over WebSocket" },
    { key: "Formats", value: "Works with LSL, BrainFlow and MNE data" },
    { key: "Safety", value: "Confidence gates, rate limits, human override" },
  ],
  note: "SDK and API names are illustrative.",
  code_samples: {
    python: `import silvia

headset = silvia.connect("muse-s")                       # any supported headset
session = headset.record(minutes=5, task="left-vs-right")
decoder = silvia.train(session, model="motor-imagery")
decoder.amplify(to="ros2://robot-arm/gripper")           # or "app://speller", "xr://quest/hand"`,
    typescript: `import { connect, train } from "@silvia/sdk";

const headset = await connect("openbci-cyton");
const session = await headset.record({ minutes: 5, task: "left-vs-right" });
const decoder = await train(session, { model: "motor-imagery" });
await decoder.amplify({ to: "xr://webxr/hand" });`,
    cli: `$ npx silvia init
$ silvia connect --device muse-s
✓ Muse S connected · 4 ch · 256 Hz · signal quality: good
$ silvia train --task motor-imagery
✓ decoder v3 trained · ready
$ silvia amplify --to ros2://robot-arm/gripper
● streaming · press ⌃C to stop`,
  },
  output: [
    ["LEFT", "0.86", "gripper.rotate(-15°)"],
    ["REST", "0.74", "hold"],
    ["RIGHT", "0.81", "gripper.rotate(+15°)"],
    ["RIGHT", "0.77", "gripper.rotate(+15°)"],
    ["REST", "0.69", "hold"],
    ["LEFT", "0.84", "gripper.rotate(-15°)"],
  ],
};

export const useCases = {
  code: "[ 08 ] // WHO_ITS_FOR",
  title: ["Who", "it's for."] satisfies Lines,
  rows: [
    {
      n: "01",
      title: "Research labs",
      hook: "Scientists who study the brain.",
      text: {
        plain:
          "Today, much of their time goes into setting up equipment. With Silvia they plug in, run the study and repeat it anytime.",
        technical: "Multi-device studies, versioned sessions and datasets, reproducible pipelines, exportable results.",
      },
      tags: "Neuroscience · HCI · Psychology",
    },
    {
      n: "02",
      title: "Rehab teams",
      hook: "Therapists helping people move again.",
      text: {
        plain: "They can create VR exercises that respond to a patient's brain signals, and track progress session by session.",
        technical:
          "Closed-loop XR training protocols with synchronized stimuli, per-session metrics and adaptive difficulty.",
      },
      tags: "Neurorehab · XR · Research",
      note: "Silvia is a research and development tool, not a medical device.",
    },
    {
      n: "03",
      title: "Robotics teams",
      hook: "Engineers building robots and assistive devices.",
      text: {
        plain: "They can test a robot arm controlled by brain signals, with a person always able to stop it.",
        technical:
          "BCI-driven teleoperation and assistive control prototypes over ROS 2, with confidence gating and human-in-the-loop override.",
      },
      tags: "Robotics · Assistive tech · HRI",
    },
    {
      n: "04",
      title: "Software teams",
      hook: "Developers adding brain input to apps and games.",
      text: {
        plain:
          "They can let a person type, click or play with brain signals, without building the headset and decoding part themselves.",
        technical:
          "Map decoder outputs to keyboard, pointer and app events; build spellers, neurofeedback loops and BCI-controlled games.",
      },
      tags: "Accessibility · Neurofeedback · Games",
    },
  ] satisfies { n: string; title: Copy; hook: Copy; text: Copy; tags: string; note?: string }[],
};

export const marquee = {
  rowA: ["Any headset", "Any app", "Any robot", "Any world", "Open standards", "Human in the loop"],
  rowB: ["Connect", "Record", "Train", "Send", "Test"],
};

export const principles = {
  code: "[ 09 ] // PRINCIPLES",
  items: [
    { code: "T.01", title: "Hardware-neutral", text: "We don't sell headsets. We make all of them work together." },
    { code: "T.02", title: "Open standards", text: "Built on tools the research community already trusts." },
    { code: "T.03", title: "Human in the loop", text: "A person can always pause, correct or override." },
    {
      code: "T.04",
      title: "No magic",
      text: "No mind reading. No miracle claims. Just signals, models and results you can inspect.",
    },
  ],
};

export const questions = {
  code: "[ 10 ] // QUESTIONS",
  email: "hello@silvia.[tbd]",
  items: [
    { q: "Do I need surgery?", a: "No. Silvia works with headsets you wear, like a cap or a headband." },
    {
      q: "What can it control?",
      a: "Any interface: everyday software like apps, games and communication tools, robots in the real world, and virtual reality.",
    },
    {
      q: "Can Silvia read my thoughts?",
      a: "No. It only learns specific patterns a person practices on purpose, like imagining moving their left hand. Nothing else.",
    },
    {
      q: "Is Silvia a medical device?",
      a: "No. Today it's a tool for research and development teams. Any clinical use would come later, with the right approvals.",
    },
    {
      q: "Which headsets will work?",
      a: "We're designing Silvia for the most common research and consumer EEG headsets. Early-access members help decide which come first.",
    },
    {
      q: "Do I need to know how to code?",
      a: "To build new integrations, yes. To run sessions and studies, Silvia's interface is designed for non-coders too.",
    },
    {
      q: "When can I try it?",
      a: "Now, as a clickable prototype: open it on a laptop and use a simulated headset. The full product is in early development; join early access to hear first.",
    },
  ],
};

export const openChannel = {
  code: "[ 11 ] // EARLY_ACCESS",
  title: ["Get early", "*access*."] satisfies Lines,
  lead: "Silvia is in early development. Leave your email and we'll write to you first when you can try it.",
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

/** The A3 poster (app/poster): the story on one sheet. Everything else reuses the landing's Plain copy. */
export const poster = {
  label: "[ SILVIA // A3 POSTER ]",
  status: "Early development · early access open",
  help: "A3 portrait, one sheet. Print with npm run poster:pdf, or ⌘P → A3, margins none, background graphics on.",
  /** the headline, three lines on the sheet's width */
  title: ["Software that connects", "brain headsets to", "any interface."],
  qr: "Scan to open the live page",
  /** the sheet tells the story in its own order: problem, solution, what it looks like, who it's for */
  agenda: "Problem · Solution · What it looks like · Who it's for",
  codes: {
    problem: "[ 01 ] // THE_PROBLEM",
    solution: "[ 02 ] // THE_SOLUTION",
    product: "[ 03 ] // WHAT_IT_LOOKS_LIKE",
    customers: "[ 04 ] // WHO_ITS_FOR",
  },
  download: "Download the poster",
  downloadNote: "PDF · A3",
};

export const footer = {
  status: "Early development · accepting early access",
  colophon: "Next.js · three.js · custom GLSL · zero templates",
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
