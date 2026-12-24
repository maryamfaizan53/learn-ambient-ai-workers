// Step 13: the only file that opens a browser session (scripts/check-architecture.sh). One company's list of hosts goes
// into the session when it starts, so the browser itself refuses any other host, whatever a page, a link or this code
// asks for. A session belongs to one run of one company: its name holds the run, so nothing is shared and nothing kept.
import { Browser, browserRun, DurableBrowserSessionStore, type BrowserBinding } from "agents/browser";
import type { CompanyBrowser } from "./company-file.ts";
import { cdpDriver } from "./cdp.ts";
import { sessionOptions, type Sessions } from "./session-options.ts";

type Storage = ConstructorParameters<typeof DurableBrowserSessionStore>[0];
export function browserSessions(binding: BrowserBinding, storage: Storage, file: CompanyBrowser): Sessions {
  const browserFor = (runId: string) =>
    new Browser({ provider: browserRun(binding, sessionOptions(file)), name: `${file.orgId}:${runId}`, store: new DurableBrowserSessionStore(storage) });
  const known = (runId: string) => `browser-session:${runId}`;
  return {
    async open(runId) {
      const browser = browserFor(runId);
      const { sessionId } = await browser.resolve();
      const fresh = (await storage.get<string>(known(runId))) !== sessionId;
      await storage.put(known(runId), sessionId);
      return { sessionId, fresh, driver: cdpDriver(browser.session({ scope: "run" }), async () => (await browser.resolve()).sessionId === sessionId) };
    },
    async close(runId) {
      await browserFor(runId).close();
      await storage.delete(known(runId));
    },
    async liveView(runId) {
      return (await browserFor(runId).liveView({ mode: "tab" }))?.targets[0]?.url;
    },
  };
}
