import { Resolver } from "node:dns/promises";
import { isIP } from "node:net";
import { isAllowedProbeAddress } from "./probeAddressPolicy.js";

const resolver = new Resolver({ timeout: 2000, tries: 1 });

export const resolveProbeDestination = async (
  target,
  { resolve4 = (hostname) => resolver.resolve4(hostname) } = {},
) => {
  if (typeof target !== "string") {
    throw new Error("Probe target must be a URL string");
  }

  const url = new URL(target);

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Probe target must use HTTP or HTTPS");
  }

  if (url.username || url.password || url.port) {
    throw new Error(
      "Probe target must use a default port and omit credentials",
    );
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
  const addresses = isIP(hostname) ? [hostname] : await resolve4(hostname);

  if (addresses.length === 0 || !addresses.every(isAllowedProbeAddress)) {
    throw new Error(
      "Probe target must resolve exclusively to allowed IPv4 addresses",
    );
  }

  url.hash = "";

  return {
    url: url.href,
    hostname,
    address: addresses[0],
    port: url.protocol === "https:" ? 443 : 80,
  };
};
