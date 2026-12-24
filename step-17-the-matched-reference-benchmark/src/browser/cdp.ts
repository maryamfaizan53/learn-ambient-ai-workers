// Step 13: what the worker does in a page, over the DevTools protocol. It opens nothing: src/browser/session.ts hands it a
// session. The same code drives Browser Run and, in scripts/local-chrome.ts, a Chrome on this computer.
import { BlockedHost, EXTRACT, SessionLost, type Driver, type View } from "./driver.ts";

const LOAD_MS = 30_000;
/** The driver over the DevTools protocol. The values it types are never logged and never leave the session. */
export function cdpDriver(session: { send(x: { method: string; params?: Record<string, unknown>; sessionId?: string; timeoutMs?: number }): Promise<unknown> }, alive: () => Promise<boolean>): Driver {
  const send = async (method: string, params: Record<string, unknown>) => {
    try {
      if (!(await alive())) throw new SessionLost("the browser session closed");
      return (await session.send({ method, params, sessionId: "active", timeoutMs: LOAD_MS })) as any;
    } catch (e) {
      // A protocol error can quote what was typed, so its message goes no further.
      throw e instanceof SessionLost ? e : new SessionLost("the browser session stopped answering");
    }
  };
  const run = async (expression: string) => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r?.exceptionDetails) throw new Error("the page refused the step");
    return r?.result?.value;
  };
  const view = async (): Promise<View> => (await run(`${EXTRACT}(document, location, getComputedStyle.bind(window))`)) as View;
  /** Marks the open page, does something, and waits for a page without the mark. */
  const loaded = async (act: () => Promise<void>): Promise<View> => {
    await run("window.__ledger_desk = 1");
    await act();
    const until = Date.now() + LOAD_MS;
    for (;;) {
      const at = await run(`({ old: !!window.__ledger_desk, ready: document.readyState, status: (performance.getEntriesByType("navigation")[0] || {}).responseStatus })`).catch((e) => { if (e instanceof SessionLost) throw e; return undefined; });
      if (at && !at.old && at.ready === "complete") {
        if (at.status === 403) throw new BlockedHost("the session refused that address");
        return view();
      }
      if (Date.now() > until) throw new Error("the page didn't load in time");
      await new Promise((r) => setTimeout(r, 250));
    }
  };
  return {
    view,
    goto: (url) => loaded(async () => { await send("Page.navigate", { url }); }),
    submit: (form, values) =>
      loaded(async () => {
        const ok = await run(`(function (id, values) {
          var f = document.getElementById(id);
          if (!f) return false;
          for (var k in values) { var i = f.elements.namedItem(k); if (!i) return false; i.value = values[k]; i.dispatchEvent(new Event("input", { bubbles: true })); }
          setTimeout(function () { f.requestSubmit(); }, 0);
          return true;
        })(${JSON.stringify(form)}, ${JSON.stringify(values)})`);
        if (!ok) throw new Error("the form isn't the one I know");
      }),
    async download(url) {
      const r = await run(`(async function (url) {
        if (new URL(url, location.href).origin !== location.origin) return { error: "another host" };
        var r = await fetch(url, { credentials: "same-origin" });
        var b = new Uint8Array(await r.arrayBuffer());
        if (!r.ok || b.length > 1000000) return { error: "not a file I can keep" };
        var s = ""; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
        return { body: s };
      })(${JSON.stringify(url)})`);
      if (!r || r.error) throw new Error(r?.error ?? "the file didn't come");
      return r.body as string;
    },
  };
}
