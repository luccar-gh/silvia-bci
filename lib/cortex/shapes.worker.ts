/// <reference lib="webworker" />
import { buildShape, type ShapeKey } from "./shapes";

/**
 * Bakes the Cortex point clouds off the main thread (they take a few hundred
 * milliseconds on phones). Posts each shape as soon as it is ready, brain first.
 */
declare const self: DedicatedWorkerGlobalScope;

self.onmessage = (e: MessageEvent<{ count: number; keys: ShapeKey[] }>) => {
  const { count, keys } = e.data;
  let brain: Float32Array | undefined;
  for (const key of keys) {
    const data = buildShape(key, count, brain);
    if (key === "brain") brain = data.slice(); // keep a copy: the original is transferred
    self.postMessage({ key, data }, [data.buffer]);
  }
};
