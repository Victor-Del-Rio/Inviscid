import { isIPv4 } from "node:net";
import ipaddr from "ipaddr.js";

const blockedNetworks = [
  "0.0.0.0/8",
  "10.0.0.0/8",
  "100.64.0.0/10",
  "127.0.0.0/8",
  "169.254.0.0/16",
  "172.16.0.0/12",
  "192.0.0.0/24",
  "192.0.2.0/24",
  "192.88.99.0/24",
  "192.168.0.0/16",
  "198.18.0.0/15",
  "198.51.100.0/24",
  "203.0.113.0/24",
  "224.0.0.0/3",
].map((range) => ipaddr.parseCIDR(range));

export const isAllowedProbeAddress = (address) => {
  if (typeof address !== "string" || !isIPv4(address)) {
    return false;
  }

  const parsed = ipaddr.parse(address);

  return !blockedNetworks.some(([network, prefix]) =>
    parsed.match(network, prefix),
  );
};
