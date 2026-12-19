import { createRoot, type Root } from "react-dom/client";

import {
  deleteBrandPreset,
  listBrandPresets,
  setDefaultBrandPreset,
  upsertBrandPreset,
} from "@/lib/brand-presets.functions";

import { BrandPresetsManager, type BrandPresetsDeps } from "./BrandPresetsManager";

/**
 * Mount adapter for the Brand Presets manager.
 *
 * The legacy runtime calls this once per host element (Presentations and
 * Account Brand). Each mount owns its own React root; the instances keep each
 * other fresh through a window event the manager sends after every change.
 */
export interface MountedBrandPresets {
  destroy(): void;
}

export const defaultBrandPresetsDeps: BrandPresetsDeps = {
  load: () => listBrandPresets(),
  save: (input) => upsertBrandPreset({ data: input }),
  setDefault: (id) => setDefaultBrandPreset({ data: { id } }),
  remove: (id) => deleteBrandPreset({ data: { id } }),
};

export function mountBrandPresets(
  container: HTMLElement,
  deps: BrandPresetsDeps = defaultBrandPresetsDeps,
): MountedBrandPresets {
  const slot = document.createElement("div");
  slot.className = "bp-slot";
  container.replaceChildren(slot);
  const root: Root = createRoot(slot);
  root.render(<BrandPresetsManager {...deps} />);

  let destroyed = false;
  return {
    // The legacy runtime tears the shell down from inside a React commit, so
    // the unmount is deferred by one microtask to let that render finish.
    //
    // In development React runs the legacy boot, its teardown and the boot
    // again, and the second boot is a no-op by design. A teardown that finds
    // the host still on the page is that rehearsal, not a real exit, so the
    // panel stays mounted.
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      queueMicrotask(() => {
        if (container.isConnected) {
          destroyed = false;
          return;
        }
        root.unmount();
        slot.remove();
      });
    },
  };
}
