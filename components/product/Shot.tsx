import Image, { type StaticImageData } from "next/image";
import setup from "@/public/screens/00-setup.webp";
import setupLight from "@/public/screens/00-setup-light.webp";
import connect from "@/public/screens/01-connect.webp";
import connectLight from "@/public/screens/01-connect-light.webp";
import record from "@/public/screens/02-record.webp";
import recordLight from "@/public/screens/02-record-light.webp";
import train from "@/public/screens/03-train.webp";
import trainLight from "@/public/screens/03-train-light.webp";
import send from "@/public/screens/04-send.webp";
import sendLight from "@/public/screens/04-send-light.webp";
import test from "@/public/screens/05-test.webp";
import testLight from "@/public/screens/05-test-light.webp";
import use from "@/public/screens/06-use.webp";
import useLight from "@/public/screens/06-use-light.webp";

/** Screenshots of the prototype in both themes, made by `npm run screens` (scripts/screens.mjs). */
export const SHOTS: Record<string, { dark: StaticImageData; light: StaticImageData }> = {
  "00-setup": { dark: setup, light: setupLight }, // iteration 4: the landing only, not the poster
  "01-connect": { dark: connect, light: connectLight },
  "02-record": { dark: record, light: recordLight },
  "03-train": { dark: train, light: trainLight },
  "04-send": { dark: send, light: sendLight },
  "05-test": { dark: test, light: testLight },
  "06-use": { dark: use, light: useLight },
};

/**
 * The poster's window on each 1440 × 940 screenshot (in CSS px): the step's cards, without
 * the side menu, the top bar and the chain, or the action bar. All the same size, so the
 * screens line up; each placed where that step's content is. The poster shows only this,
 * so the content reads bigger on paper (and the poster names the step itself).
 */
const FULL = 1440;
const AREA = { x: 320, w: 1100, h: 500 };
/** iteration 4 layout: no chain under the top bar, a 280 px menu, a role line on some steps (measured at 1440 × 940) */
const AREA_Y: Record<string, number> = {
  "01-connect": 180,
  "02-record": 250,
  "03-train": 215,
  "04-send": 131,
  "05-test": 224,
  "06-use": 206,
};

/** The window around a screenshot: product layer, sharp corners, no glow (iteration 4, G-06). */
export const SHOT_FRAME =
  // print:shadow-none: PDF viewers such as macOS Preview turn a blurred shadow into solid blue boxes
  "overflow-hidden rounded-lg border border-raised bg-carbon print:shadow-none";

/**
 * A screenshot in the page's theme: both are in the HTML, CSS shows the one that
 * matches (.only-dark / .only-light in globals.css), and a hidden lazy image never
 * downloads. `theme` forces one (the light poster).
 */
export function ShotImage({
  shot,
  alt,
  sizes,
  eager = false,
  theme,
  crop = false,
}: {
  shot: string;
  alt: string;
  sizes: string;
  eager?: boolean;
  theme?: "dark" | "light";
  /** show only the poster's window on it (see AREA); `sizes` is then the width of the whole screenshot */
  crop?: boolean;
}) {
  const loading = eager ? "eager" : "lazy";
  if (theme && crop)
    return (
      <div className="overflow-hidden" style={{ aspectRatio: `${AREA.w} / ${AREA.h}` }}>
        <Image
          src={SHOTS[shot][theme]}
          alt={alt}
          sizes={sizes}
          loading={loading}
          className="block h-auto max-w-none"
          // percentages of the crop's width, margins included
          style={{
            width: `${(FULL / AREA.w) * 100}%`,
            marginLeft: `${(-AREA.x / AREA.w) * 100}%`,
            marginTop: `${(-(AREA_Y[shot] ?? 248) / AREA.w) * 100}%`,
          }}
        />
      </div>
    );
  if (theme) return <Image src={SHOTS[shot][theme]} alt={alt} sizes={sizes} loading={loading} className="block h-auto w-full" />;
  return (
    <>
      <Image src={SHOTS[shot].dark} alt={alt} sizes={sizes} loading={loading} className="only-dark block h-auto w-full" />
      <Image src={SHOTS[shot].light} alt={alt} sizes={sizes} loading={loading} className="only-light block h-auto w-full" />
    </>
  );
}

/**
 * One screenshot of the prototype in its window. `sizes` tells the browser how wide it's shown;
 * `eager` loads it at once (the poster is printed, so nothing may wait for a scroll).
 */
export function Shot({
  shot,
  alt,
  sizes,
  eager = false,
  theme,
  crop = false,
  className = "",
}: {
  shot: string;
  alt: string;
  sizes: string;
  eager?: boolean;
  theme?: "dark" | "light";
  crop?: boolean;
  className?: string;
}) {
  return (
    <div className={`${SHOT_FRAME} ${className}`}>
      <ShotImage shot={shot} alt={alt} sizes={sizes} eager={eager} theme={theme} crop={crop} />
    </div>
  );
}
