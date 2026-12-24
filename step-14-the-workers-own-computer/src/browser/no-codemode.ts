// Step 13: the agents package's browser module also carries a runtime for code a model writes (@cloudflare/codemode).
// This worker runs no such code (my design call), so the package isn't installed and wrangler.jsonc points its name
// here. Anything that tries to use it fails.
class NotHere { constructor() { throw new Error("this worker runs no code a model writes"); } }
export { NotHere as CodemodeConnector, NotHere as CodemodeRuntime };
