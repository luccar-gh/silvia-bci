import Image, { type StaticImageData } from "next/image";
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

/** Screenshots of the prototype in both themes, made by `npm run screens` (scripts/screens.mjs). */
export const SHOTS: Record<string, { dark: StaticImageData; light: StaticImageData }> = {
  "01-connect": { dark: connect, light: connectLight },
  "02-record": { dark: record, light: recordLight },
  "03-train": { dark: train, light: trainLight },
  "04-send": { dark: send, light: sendLight },
  "05-test": { dark: test, light: testLight },
};

/**
 * The work area of a 1440 × 940 screenshot (in CSS px): the step itself, without the
 * side menu (264 px), the top bar (56 px), the step's action bar or the status bar
 * (the bottom 140 px; every step's content ends above them). The poster shows only
 * this, so the content reads bigger on paper.
 */
const WORK = { x: 264, y: 56, w: 1176, h: 744, full: 1440 };

/** The window around a screenshot: product layer (8px radius), with a soft blue glow. */
export const SHOT_FRAME =
  // print:shadow-none: PDF viewers such as macOS Preview turn a blurred shadow into solid blue boxes
  "overflow-hidden rounded-lg border border-raised bg-carbon shadow-[0_40px_120px_-40px_rgba(37,99,235,0.35)] print:shadow-none";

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
  /** show only the work area (see WORK); `sizes` is then the width of the whole screenshot */
  crop?: boolean;
}) {
  const loading = eager ? "eager" : "lazy";
  if (theme && crop)
    return (
      <div className="overflow-hidden" style={{ aspectRatio: `${WORK.w} / ${WORK.h}` }}>
        <Image
          src={SHOTS[shot][theme]}
          alt={alt}
          sizes={sizes}
          loading={loading}
          className="block h-auto max-w-none"
          // percentages of the crop's width, margins included
          style={{
            width: `${(WORK.full / WORK.w) * 100}%`,
            marginLeft: `${(-WORK.x / WORK.w) * 100}%`,
            marginTop: `${(-WORK.y / WORK.w) * 100}%`,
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
