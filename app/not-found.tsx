import { Button } from "@/components/ui/primitives";

export default function NotFound() {
  return (
    <section className="relative z-[2] mx-auto flex min-h-[100svh] max-w-[1600px] flex-col justify-center gap-10 px-4 md:px-8">
      <span className="mono-label text-muted">404 · Page not found</span>
      <h1 className="display-xxl text-bone">
        Page not
        <span className="block text-dim">found.</span>
      </h1>
      <p className="text-[19px] text-soft">This address doesn&apos;t exist on the Silvia site.</p>
      <div>
        <Button href="/">Back to Silvia</Button>
      </div>
    </section>
  );
}
