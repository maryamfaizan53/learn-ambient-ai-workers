// Step 13: Crescent Sweets's browser file. It has its own account and its own sign-in there. The portal is a stand-in in the sources Worker: everything it
// shows is simulation evidence.
export const CRESCENT = {
  orgId: "crescent-sweets",
  allowedDomains: ["ambient-step-19-sources.kiryana-ai.workers.dev"],
  portals: [
    {
      id: "metro-flour",
      supplier: "Metro Flour (Karachi)",
      host: "ambient-step-19-sources.kiryana-ai.workers.dev",
      mailDomain: "metroflour-khi.example.com",
      account: "MF-ACC-2077",
      signIn: "portal-metro-flour",
      paths: { signIn: "/portal/sign-in", statement: "/portal/statement", invoices: "/portal/invoices", remittance: "/portal/remittance" },
      reads: ["statement", "open-invoices", "invoice-file"],
      submits: ["remittance-advice"],
    },
  ],
};
