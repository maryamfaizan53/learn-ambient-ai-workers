// Step 13: what every browser session starts with, and what the rest of the code may ask of one. It opens nothing.
import type { CompanyBrowser } from "./company-file.ts";
import type { Driver } from "./driver.ts";
import { BROWSER_RULES } from "./rules.ts";

export type Opened = { driver: Driver; /** True when this is a new session: nobody is signed in. */ fresh: boolean; sessionId: string };
export interface Sessions {
  /** The run's own session: the open one if it still lives, or a new one. */
  open(runId: string): Promise<Opened>;
  /** Ends it, with its cookies. */
  close(runId: string): Promise<void>;
  /** A link to watch and control the open tab. A secret: only src/browser/takeover.ts asks for one. */
  liveView(runId: string): Promise<string | undefined>;
}

/** What a session of this company starts with. */
export const sessionOptions = (file: CompanyBrowser) => ({
  guardrails: { allowedDomains: [...file.allowedDomains] },
  recording: true,
  // Longer than the wait for a person, and never past the platform's own 20 minutes.
  keepAliveMs: Math.min(20, BROWSER_RULES.wait_minutes + 5) * 60_000,
});
