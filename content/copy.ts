/**
 * Every user-facing string on the page (SILVIA_LANDING.md §9, §12).
 * A string is shared by every mode. An object swaps with the mode switch:
 * `plain` is required, and `technical` / `pitch` fall back to it when missing.
 * PITCH is the 3-minute presentation, made to fit one A3 poster: what it is,
 * then the problem, the solution, what it looks like and who it's for
 * (components/Story.tsx, app/poster). Literal titles, light theme, nothing hidden.
 */
export type Copy = string | { plain: string; technical?: string; pitch?: string };

/** A giant title, one string per line; `*word*` is the blue italic accent. */
export type Lines = string[] | { plain: string[]; pitch: string[] };

export const nav = {
  links: [
    { label: "How it works", href: "#protocol" },
    { label: "Amplifiers", href: "#amplifiers" },
    { label: "Developers", href: "#developers" },
    { label: "FAQ", href: "#questions" },
  ],
  /** PITCH: the four things the audience must understand. */
  pitchLinks: [
    { label: "Problem", href: "#problem" },
    { label: "Solution", href: "#manifesto" },
    { label: "Product", href: "#protocol" },
    { label: "Customers", href: "#use-cases" },
  ],
  cta: "Get early access",
};

export const modeSwitch = {
  label: { plain: "Plain", technical: "Technical", pitch: "Pitch" },
  short: { plain: "Plain", technical: "Tech", pitch: "Pitch" },
  hint: {
    plain: "Rewrite this page in plain words",
    technical: "Rewrite this page for engineers",
    pitch: "Turn this page into a 3-minute pitch",
  },
};

export const hero = {
  hud: ["[ SILVIA // CORTEX_001 ]", "CH 08 · 256 HZ · SIMULATED", "The platform between minds and machines."],
  line1: "Brain in.",
  line2: "World out.",
  /** PITCH: say what it is, literally, before anything else. */
  pitch: {
    hud: ["[ SILVIA ]", "Early development · 2026"],
    title: ["Software that", "connects brain", "headsets to any", "interface."],
    /** the poster's wider headline: three lines */
    posterTitle: ["Software that connects", "brain headsets to", "any interface."],
    qr: "Scan to open the live page",
  },
  lead: {
    plain:
      "Silvia is one place to connect brain-sensing headsets, teach software what a person's signals mean, and use them to control apps, robots and virtual worlds.",
    technical:
      "A hardware-agnostic platform for brain-computer interfaces. Ingest signals from any supported headset, train and evaluate per-user decoders, and route outputs to any application, robot or XR endpoint in real time.",
    pitch:
      "Headsets can already read the brain's electrical signals. Silvia turns them into commands for any interface: apps, robots or virtual reality.",
  } satisfies Copy,
  primary: "Get early access",
  secondary: "See how it works",
  hint: "Move your cursor through the brain",
  hintTouch: "Touch the brain",
  ticker: {
    plain: "Protocol ↘ Connect · Prepare · Train · Amplify · Iterate",
    pitch: "Problem · Solution · What it looks like · Who it's for",
  } satisfies Copy,
};

export const manifesto = {
  code: { plain: "[ 01 ] // MANIFESTO", pitch: "[ 02 ] // THE_SOLUTION" } satisfies Copy,
  title: {
    plain: ["We don't make the headset.", "We make everything", "*between* the brain", "and the world."],
    pitch: ["Silvia connects", "everything once."],
  } satisfies Lines,
  spec: [
    { key: "Product", value: { plain: "Brain-computer interface platform", technical: "BCI developer platform" } },
    { key: "Input", value: { plain: "Headsets from any brand", technical: "EEG · biosensing · multi-vendor" } },
    { key: "Output", value: { plain: "Apps · robots · VR · AR", technical: "Any app via API · ROS 2 · Unity · WebXR" } },
    { key: "Method", value: { plain: "Connect → Train → Amplify", technical: "Ingest → Decode → Route" } },
    { key: "Standards", value: { plain: "Open, not locked in", technical: "LSL · BrainFlow · MNE · PyTorch" } },
    { key: "Status", value: "Early access · open" },
  ] satisfies { key: string; value: Copy }[],
  body: {
    plain:
      "Brain-sensing headsets already exist. What's missing is the part in the middle: the software that makes any headset talk to any app or machine. That's Silvia.",
    technical:
      "Silvia is the neutral middleware layer between neurotech hardware and applications: device abstraction, synchronization, training infrastructure and output APIs, with no hardware lock-in.",
    pitch:
      "Silvia is the software in the middle. It reads the brain signals, learns what they mean and sends the commands. Each headset and each interface connects to it once.",
  } satisfies Copy,
};

export const signal = {
  code: "[ 02 ] // THE_SIGNAL",
  title: ["Your brain", "is already", "talking."] satisfies Lines,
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
    { term: "Amplifier", def: "In Silvia: any app, robot or virtual world a mind can control." },
  ],
};

export const problem = {
  code: { plain: "[ 03 ] // THE_PROBLEM", pitch: "[ 01 ] // THE_PROBLEM" } satisfies Copy,
  title: {
    plain: ["Every team", "rebuilds the", "same machine."],
    pitch: ["Today, every", "team builds it", "from scratch."],
  } satisfies Lines,
  /** the poster's half-width column: two lines, level with the solution's title */
  posterTitle: ["Every team builds", "it from scratch."],
  lead: {
    plain:
      "Every headset speaks its own language. So every lab, startup and clinic builds the same plumbing again: capturing signals, syncing them, cleaning them, training models, wiring them to an app, a robot or a game. By the time anyone tests an idea, the setup has eaten the calendar.",
    technical:
      "BCI development is fragmented. Acquisition, synchronization, preprocessing and deployment layers are rebuilt per headset, per experiment and per application, raising cost and slowing every iteration.",
    pitch:
      "Headsets, apps, robots and VR don't speak the same language. So every lab, clinic and startup writes its own code to connect them, again and again.",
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
    plain: "5 headsets × 5 amplifiers = 25 custom bridges",
    pitch: "5 headsets × 5 interfaces = 25 custom connections",
  } satisfies Copy,
  flat: "No signal",
  after: "5 + 5 = 10 connections. Built once.",
  /** the two columns of both diagrams: the same equipment before and after, only the wiring changes */
  columns: ["Headsets", "Interfaces"],
  /** PITCH and the poster: what each of the two diagrams says, in words */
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
  /** labels of the static before/after frames (phones, reduced motion, PITCH) */
  beforeLabel: { plain: "Before", pitch: "Today" } satisfies Copy,
  afterLabel: { plain: "After", pitch: "With Silvia" } satisfies Copy,
  caption: {
    plain: "Connect each headset once. Connect each app or machine once. Silvia handles everything in between.",
    technical: "N × M point-to-point integrations become N + M adapters behind one common interface.",
  } satisfies Copy,
};

export const protocol = {
  code: { plain: "[ 04 ] // THE_PROTOCOL", pitch: "[ 03 ] // WHAT_IT_LOOKS_LIKE" } satisfies Copy,
  title: { plain: ["Five steps.", "One place."], pitch: ["What Silvia", "looks like."] } satisfies Lines,
  /** PITCH only */
  lead: "One app, five steps, from putting on the headset to the result. Screens use simulated data.",
  steps: [
    {
      n: "01",
      name: "Connect",
      text: {
        plain: "Put on any supported headset. Silvia recognizes it and checks the signal is good.",
        technical:
          "Auto-discovery for supported EEG and biosensing devices. Unified device model, channel metadata, impedance and signal-quality checks.",
        pitch: "Put on a headset. Silvia recognizes it and checks the signal.",
      },
    },
    {
      n: "02",
      name: "Prepare",
      text: {
        plain: "Watch brain signals live, record sessions, keep everything organized.",
        technical:
          "Real-time stream viewer, session and marker management, filtering, artifact rejection, versioned datasets.",
        pitch: "See the brain signals live and record every session.",
      },
    },
    {
      n: "03",
      name: "Train",
      text: {
        plain: "Teach Silvia what each pattern means for one person, like “imagine moving left”.",
        technical:
          "Calibration protocols, preprocessing pipelines, decoder training, cross-validation and per-user adaptation.",
        pitch: "Teach Silvia what one person's patterns mean, like “imagine moving left”.",
      },
    },
    {
      n: "04",
      name: "Amplify",
      text: {
        plain:
          "Send the result to an Amplifier: an everyday app, a robot in the physical world, or an experience in the digital one.",
        technical:
          "Route decoder outputs to any endpoint through SDKs and APIs: desktop and web apps, ROS 2, Unity, Unreal, WebXR, WebSocket.",
        pitch: "Send the result to an app, a robot or a virtual world, and watch it respond.",
      },
    },
    {
      n: "05",
      name: "Test & iterate",
      text: {
        plain: "Try it, see what happened, adjust, try again. Every run is saved.",
        technical: "Logged experiment runs with latency and accuracy, side-by-side comparison, one-click retraining.",
        pitch: "See what worked, adjust, and try again. Every run is saved.",
      },
    },
  ] satisfies { n: string; name: string; text: Copy }[],
};

export const amplifiers = {
  code: "[ 05 ] // AMPLIFIERS",
  title: ["Any interface.", "One *mind*."] satisfies Lines,
  intro: {
    plain:
      "We call the things Silvia controls Amplifiers, because they amplify what a person can do with a thought. Most are everyday software. Others live in the physical world, or in virtual ones.",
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
  code: { plain: "[ 08 ] // USE_CASES", pitch: "[ 04 ] // WHO_ITS_FOR" } satisfies Copy,
  title: { plain: ["Built for", "the people", "building it."], pitch: ["Who", "it's for."] } satisfies Lines,
  rows: [
    {
      n: "01",
      title: "Research labs",
      hook: { plain: "Run the study, not the setup.", pitch: "Scientists who study the brain." },
      text: {
        plain:
          "Use different headsets in the same study, keep every session organized, and repeat experiments without starting over.",
        technical: "Multi-device studies, versioned sessions and datasets, reproducible pipelines, exportable results.",
        pitch:
          "Today, much of their time goes into setting up equipment. With Silvia they plug in, run the study and repeat it anytime.",
      },
      tags: "Neuroscience · HCI · Psychology",
    },
    {
      n: "02",
      title: { plain: "Rehab in XR", pitch: "Rehab teams" },
      hook: { plain: "Practice movement in virtual worlds.", pitch: "Therapists helping people move again." },
      text: {
        plain:
          "Rehabilitation teams can design guided exercises in VR that respond to a person's brain signals, and see progress session by session.",
        technical:
          "Closed-loop XR training protocols with synchronized stimuli, per-session metrics and adaptive difficulty.",
        pitch:
          "They can create VR exercises that respond to a patient's brain signals, and track progress session by session.",
      },
      tags: "Neurorehab · XR · Research",
      note: "Silvia is a research and development tool, not a medical device.",
    },
    {
      n: "03",
      title: { plain: "Robotics", pitch: "Robotics teams" },
      hook: { plain: "Move machines with intention.", pitch: "Engineers building robots and assistive devices." },
      text: {
        plain:
          "Prototype robot arms and assistive devices controlled by brain signals, with a person always able to stop or correct them.",
        technical:
          "BCI-driven teleoperation and assistive control prototypes over ROS 2, with confidence gating and human-in-the-loop override.",
        pitch: "They can test a robot arm controlled by brain signals, with a person always able to stop it.",
      },
      tags: "Robotics · Assistive tech · HRI",
    },
    {
      n: "04",
      title: { plain: "Apps & games", pitch: "Software teams" },
      hook: { plain: "Brain input for everyday software.", pitch: "Developers adding brain input to apps and games." },
      text: {
        plain:
          "Let a person type, click or play with brain signals inside the apps they already use, from games to communication tools.",
        technical:
          "Map decoder outputs to keyboard, pointer and app events; build spellers, neurofeedback loops and BCI-controlled games.",
        pitch:
          "They can let a person type, click or play with brain signals, without building the headset and decoding part themselves.",
      },
      tags: "Accessibility · Neurofeedback · Games",
    },
  ] satisfies { n: string; title: Copy; hook: Copy; text: Copy; tags: string; note?: string }[],
};

export const marquee = {
  rowA: ["Any headset", "Any app", "Any robot", "Any world", "Open standards", "Human in the loop"],
  rowB: ["Connect", "Prepare", "Train", "Amplify", "Iterate"],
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
      a: "Any interface: everyday software like apps, games and communication tools, robots in the real world, and virtual reality. We call them Amplifiers.",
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
    { q: "When can I try it?", a: "Silvia is in early development. Join early access and you'll hear first." },
  ],
};

export const openChannel = {
  code: "[ 11 ] // OPEN_CHANNEL",
  title: ["Be first", "to *connect*."] satisfies Lines,
  lead: "Silvia is in early development. Leave your email and we'll open the channel when it's ready. Brutal honesty, both directions.",
  roles: ["Researcher", "Developer", "Clinician / rehab", "Robotics", "XR", "Student", "Just curious"],
  small: "We'll only email you about Silvia. Unsubscribe anytime.",
  states: {
    loading: "> transmitting… ▮▮▯▯▯",
    success: "> access requested · signal locked · we'll write to you first.",
    invalid: "[ ! ] that email doesn't parse. try again.",
    error: "[ ! ] channel dropped. your data wasn't sent. try again in a moment.",
  },
};

/** The A3 poster (app/poster): the PITCH story on one sheet. Everything else reuses PITCH copy. */
export const poster = {
  label: "[ SILVIA // A3 POSTER ]",
  status: "Early development · early access open",
  help: "A3 portrait, one sheet. Print with npm run poster:pdf, or ⌘P → A3, margins none, background graphics on.",
};

export const footer = {
  status: "Early development · accepting early access",
  colophon: "Next.js · three.js · custom GLSL · zero templates",
};

export const sectors = {
  hero: "[00] INDEX",
  manifesto: "[01] MANIFESTO",
  signal: "[02] SIGNAL",
  problem: "[03] PROBLEM",
  protocol: "[04] PROTOCOL",
  amplifiers: "[05] AMPLIFIERS",
  compat: "[06] COMPAT",
  developers: "[07] DEVELOPERS",
  usecases: "[08] USE CASES",
  principles: "[09] PRINCIPLES",
  faq: "[10] FAQ",
  cta: "[11] CHANNEL",
  footer: "[12] END",
} as const;

/** The HUD's sector labels in PITCH, numbered in the order the pitch tells the story. */
export const pitchSectors: Record<keyof typeof sectors, string> = {
  ...sectors,
  hero: "[00] SILVIA",
  problem: "[01] PROBLEM",
  manifesto: "[02] SOLUTION",
  protocol: "[03] PRODUCT",
  usecases: "[04] CUSTOMERS",
  footer: "[END]",
};
