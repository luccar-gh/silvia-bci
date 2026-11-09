/** Exposed 12-column grid, fixed to the viewport, behind everything (studio layer). */
export function GridLines() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
      <div className="mx-auto grid h-full max-w-[1600px] grid-cols-4 gap-x-6 px-4 md:grid-cols-8 md:px-8 lg:grid-cols-12">
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            className={`h-full border-l border-hair ${i === 3 ? "border-r md:border-r-0" : ""} ${i === 7 ? "md:border-r lg:border-r-0" : ""} ${i === 11 ? "border-r" : ""} ${i >= 4 ? "hidden md:block" : ""} ${i >= 8 ? "md:hidden lg:block" : ""}`}
          />
        ))}
      </div>
    </div>
  );
}
