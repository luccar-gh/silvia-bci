import {
  siApple,
  siMeta,
  siPython,
  siPytorch,
  siRos,
  siUnity,
  siUnrealengine,
  type SimpleIcon,
} from "simple-icons";

/**
 * Logo wall data (SILVIA_LANDING.md §11). Brands with a Simple Icons entry (CC0)
 * render their official mark; the rest render as a mono wordmark until official
 * SVGs are added under public/logos/. Never redraw a logo.
 */
export type Brand = {
  name: string;
  icon?: SimpleIcon;
  caption: string;
};

export const bands: { key: string; label: string; brands: Brand[] }[] = [
  {
    key: "in",
    label: "[ IN ] Headsets",
    brands: [
      { name: "OpenBCI", caption: "Cyton · 8 ch · 250 Hz" },
      { name: "Emotiv", caption: "EPOC X · 14 ch · 128/256 Hz" },
      { name: "Muse", caption: "Muse S · 4 ch · 256 Hz" },
      { name: "Neurosity", caption: "Crown · 8 ch · 256 Hz" },
      { name: "g.tec", caption: "Research-grade amplifiers" },
      { name: "Brain Products", caption: "Research EEG systems" },
      { name: "Wearable Sensing", caption: "Dry-electrode EEG" },
      { name: "BrainBit", caption: "Headband EEG" },
    ],
  },
  {
    key: "core",
    label: "[ CORE ] Open standards",
    brands: [
      { name: "Lab Streaming Layer", caption: "Time-synced streams" },
      { name: "BrainFlow", caption: "Device-agnostic acquisition" },
      { name: "MNE-Python", caption: "EEG analysis" },
      { name: "Timeflux", caption: "Real-time pipelines" },
      { name: "PyTorch", icon: siPytorch, caption: "Model training" },
      { name: "Python", icon: siPython, caption: "SDK runtime" },
    ],
  },
  {
    key: "software",
    label: "[ OUT ] Software",
    brands: [
      { name: "Web apps", caption: "JavaScript SDK" },
      { name: "Desktop apps", caption: "Keyboard & pointer events" },
      { name: "Mobile apps", caption: "iOS · Android" },
      { name: "Games", caption: "Unity · web · native" },
      { name: "Assistive tools", caption: "Spellers · switch access" },
      { name: "Research software", caption: "Python · MATLAB · LSL" },
      { name: "WebSocket API", caption: "Real-time commands" },
      { name: "OSC & MIDI", caption: "Creative tools" },
    ],
  },
  {
    key: "physical",
    label: "[ OUT ] Physical world",
    brands: [
      { name: "ROS 2", icon: siRos, caption: "Robot middleware" },
      { name: "Universal Robots", caption: "Collaborative arms" },
      { name: "Franka Robotics", caption: "Research arms" },
      { name: "Kinova", caption: "Assistive arms" },
      { name: "Unitree", caption: "Legged robots" },
    ],
  },
  {
    key: "digital",
    label: "[ OUT ] Digital world",
    brands: [
      { name: "Unity", icon: siUnity, caption: "C# SDK" },
      { name: "Unreal Engine", icon: siUnrealengine, caption: "C++ plugin" },
      { name: "WebXR", caption: "Browser XR" },
      { name: "Meta Quest", icon: siMeta, caption: "Standalone VR" },
      { name: "Apple Vision Pro", icon: siApple, caption: "Spatial computing" },
      { name: "PICO", caption: "Standalone VR" },
    ],
  },
];

const band = (key: string) => bands.find((x) => x.key === key)!.brands;
export const physicalLogos = band("physical");
export const digitalLogos = band("digital");
export const headsetLogos = band("in").slice(0, 5);
export const outputLogos = [physicalLogos[0], physicalLogos[3], digitalLogos[0], digitalLogos[3], digitalLogos[2]];
