import { createRoot, type Root } from "react-dom/client";

import {
  deleteBudgetItem,
  listBudgetItems,
  listBudgetProperties,
  listBudgetRoomThumbnails,
  seedBudgetStarterTemplate,
  shareBudgetProposal,
  upsertBudgetItem,
} from "@/lib/project-budget.functions";
import { listProducts } from "@/lib/project-products";

import { ProjectBudgetView, type ProjectBudgetDeps } from "./ProjectBudgetView";

/**
 * Mount adapter for the Budget screen. The legacy runtime calls this
 * once for the #projectBudgetRoot host; the screen owns its own React root.
 */
export interface MountedProjectBudget {
  destroy(): void;
}

export const defaultProjectBudgetDeps: ProjectBudgetDeps = {
  loadProperties: () => listBudgetProperties(),
  loadItems: (property_id) => listBudgetItems({ data: { property_id } }),
  save: (input) => upsertBudgetItem({ data: input }),
  remove: (id) => deleteBudgetItem({ data: { id } }),
  seed: (property_id) => seedBudgetStarterTemplate({ data: { property_id } }),
  loadThumbnails: (property_id) => listBudgetRoomThumbnails({ data: { property_id } }),
  share: (input) => shareBudgetProposal({ data: input }),
  savedProducts: () => listProducts(),
};

export function mountProjectBudget(
  container: HTMLElement,
  deps: ProjectBudgetDeps = defaultProjectBudgetDeps,
): MountedProjectBudget {
  const slot = document.createElement("div");
  slot.className = "pb-slot";
  container.replaceChildren(slot);
  const root: Root = createRoot(slot);
  root.render(<ProjectBudgetView {...deps} />);

  let destroyed = false;
  return {
    // The legacy runtime tears the shell down from inside a React commit, so
    // the unmount is deferred by one microtask to let that render finish.
    //
    // In development React runs the legacy boot, its teardown and the boot
    // again, and the second boot is a no-op by design. A teardown that finds
    // the host still on the page is that rehearsal, not a real exit, so the
    // screen stays mounted.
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
