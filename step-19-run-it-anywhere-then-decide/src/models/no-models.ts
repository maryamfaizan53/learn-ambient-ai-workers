// Step 6: an empty model registry, for a Pi harness that runs only tasks that never call a model (a duty run waiting
// for an approval). Lives here because only src/models/ may import a model client.
import { createModels, type Models } from "@earendil-works/pi-ai/models"; // see port.ts

export const noModels = (): Models => createModels();
