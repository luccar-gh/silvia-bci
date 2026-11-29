/**
 * Points 7 and 8 · how to get each headset ready, and how to fit it.
 * Drafted from the makers' public guides (sources below, read 2026-11-19), in plain
 * words. TO VERIFY before a test with real hardware: see ITERATION_3_DECISIONS.md.
 * The plain names of the sensor places are ours, from the 10–20 system, not the makers'.
 */

export type Guide = {
  /** how it talks to the computer, in plain words */
  link: string;
  /** a limit worth knowing before choosing it for left or right hand */
  warn?: string;
  /** before searching: power, charge, the receiver or Bluetooth */
  prepare: string[];
  /** a hint for this headset when the search finds nothing */
  notFound: string;
  /** where it sits on the head */
  sits: string;
  /** dry, gel or saline */
  sensors: string;
  /** hair and skin */
  prep: string;
  /** how long to wait for a steady signal */
  wait: string;
  sources: string[];
};

export const GUIDES: Record<string, Guide> = {
  sim: {
    link: "Nothing to connect",
    prepare: [
      "Nothing to charge or plug in: the simulated headset is part of Silvia.",
      "It acts like a small cap with 4 sensors over the parts of the brain that move the hands, worn by a pretend wearer.",
    ],
    notFound: "In real life, check the headset is on and charged and that the computer can reach it. Here, Search again finds the simulated headset.",
    sits: "Nothing to fit: the simulated headset plays a pretend wearer.",
    sensors: "With a real cap, the sensors sit on top of the head, over the areas that move the hands.",
    prep: "With a real headset, this card says where it sits and how to prepare hair and skin.",
    wait: "A few seconds.",
    sources: [],
  },
  muse: {
    link: "Bluetooth (no plug needed)",
    warn: "Its sensors are on the forehead and behind the ears, not over the hand areas: left or right hand profiles from it usually score close to guessing.",
    prepare: [
      "Charge it if the lights show orange or red: USB-C on the Muse S Athena, Micro-USB on the Gen 2.",
      "Turn on Bluetooth on this computer.",
      "Press the small button next to the charging port. Three orange lights move back and forth while it looks for a connection.",
    ],
    notFound: "Check the three orange lights are moving. If not, charge it, then press the button again.",
    sits: "Logo upright, the band across the forehead, the ear sensors behind the ears facing down. Close the magnetic clips at the back, then tighten.",
    sensors: "Dry: conductive fabric. No gel.",
    prep: "Move hair off the sensors. If the signal is poor, wipe the sensors, forehead and behind the ears with a cloth dampened with water.",
    wait: "A few moments for the band to settle.",
    sources: ["https://choosemuse.com/blogs/news/muse-s-gen-2-starter-guide", "https://choosemuse.com/products/muse-s-athena"],
  },
  openbci: {
    link: "USB receiver (the small plug that comes with it)",
    prepare: [
      "Plug the USB receiver (the dongle) into this computer first, with its switch on GPIO6, not RESET.",
      "Charge the battery until the charger light is green (older kits: 4 AA batteries).",
      "Move the board's switch from OFF to PC. A blue light comes on.",
      "Windows 8/10 and macOS 10.9–10.15 need the FTDI driver, once.",
    ],
    notFound: "Turn the board off and unplug the receiver. Plug the receiver in first, then turn the board on.",
    sits: "The Ultracortex frame: the back node as far above the bump at the back of the skull as the front node is above the nose. The ear clips are the reference.",
    sensors: "Dry: spiky sensors go through the hair. (With the gel cap, a little gel at each sensor.)",
    prep: "For left or right hand, the 8 sensors go over the top of the head. Twist each one clockwise until snug but comfortable.",
    wait: "Until the lines are steady (OpenBCI gives no time).",
    sources: ["https://docs.openbci.com/GettingStarted/Boards/CytonGS/", "https://docs.openbci.com/AddOns/Headwear/MarkIV/"],
  },
  emotiv: {
    link: "USB receiver (the small plug that comes with it) or Bluetooth",
    prepare: [
      "Soak the felt pads in contact-lens saline, squeeze out the extra, and push one into each arm.",
      "Plug the USB receiver into this computer, or turn on Bluetooth.",
      "Press the power button. It beeps and a white light comes on. No white light: charge it (USB-C, up to 2 hours).",
    ],
    notFound: "Charge it fully, then turn it off and on. Move closer, away from power cables and microwaves, or use the USB receiver.",
    sits: "Front sensors near the hairline, about three fingers above the eyebrows; the references on the bone behind the ears.",
    sensors: "Saline: wet felt pads.",
    prep: "With thick hair, work each sensor through to the scalp. Add saline after about an hour, as the felts dry out.",
    wait: "Keep still at least 5 seconds after each adjustment.",
    sources: ["https://emotiv.gitbook.io/epoc-x-user-manual/getting-started/turning-your-headset-on", "https://emotiv.gitbook.io/epoc-x-user-manual/getting-started/fitting-your-epoc-x"],
  },
};
