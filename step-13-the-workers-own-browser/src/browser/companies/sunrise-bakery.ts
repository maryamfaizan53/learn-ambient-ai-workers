// Step 13: Sunrise Bakery's browser file. The portal is a stand-in in the sources Worker: everything it
// shows is simulation evidence.
export const SUNRISE = {
  orgId: "sunrise-bakery",
  allowedDomains: ["ambient-step-13-sources.kiryana-ai.workers.dev"],
  portals: [
    {
      id: "metro-flour",
      supplier: "Metro Flour",
      host: "ambient-step-13-sources.kiryana-ai.workers.dev",
      mailDomain: "metroflour.example.com",
      account: "MF-ACC-1042",
      signIn: "portal-metro-flour",
      paths: { signIn: "/portal/sign-in", statement: "/portal/statement", invoices: "/portal/invoices", remittance: "/portal/remittance" },
      reads: ["statement", "open-invoices", "invoice-file"],
      submits: ["remittance-advice"],
    },
  ],
};
