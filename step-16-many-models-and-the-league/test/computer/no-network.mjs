// The stand-in for "no internet": every way out of Node ends in the error a machine without a network gives.
import dns from "node:dns";
import net from "node:net";
import { syncBuiltinESMExports } from "node:module";
const no = () => { throw Object.assign(new Error("connect ENETUNREACH"), { code: "ENETUNREACH" }); };
net.Socket.prototype.connect = no;
dns.lookup = no;
dns.promises.lookup = async () => no();
globalThis.fetch = async () => no();
syncBuiltinESMExports();
