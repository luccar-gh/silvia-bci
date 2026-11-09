import { Button } from "@/components/ui/primitives";

export default function NotFound() {
  return (
    <section className="relative z-[2] mx-auto flex min-h-[100svh] max-w-[1600px] flex-col justify-center gap-10 px-4 md:px-8">
      <span className="mono-label text-muted">[ 404 ] // FLATLINE</span>
      <h1 className="display-xxl text-bone">
        No
        <span className="block text-dim">signal.</span>
      </h1>
      <p className="text-[19px] text-soft">This page flatlined.</p>
      <div>
        <Button href="/">Back to Silvia</Button>
      </div>
    </section>
  );
}
