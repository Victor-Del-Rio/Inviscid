import { Resolver } from "node:dns/promises";
import { isIP } from "node:net";
import ipaddr from "ipaddr.js";

const isPublicAddress = (address) => {
  const parsed = ipaddr.process(address);

  return parsed.range() === "unicast";
};

export const validateMonitorUrl = async (input) => {
  if (typeof input !== "string") {
    throw new Error("URL must be a string");
  }

  let url;

  try {
    url = new URL(input);
  } catch {
    throw new Error("Invalid URL");
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are supported");
  }

  if (url.username || url.password) {
    throw new Error("URLs must not contain credentials");
  }

  // Explicit default ports are normalized to an empty string by URL.
  if (url.port) {
    throw new Error("Only default HTTP and HTTPS ports are supported");
  }

  const hostname = url.hostname
    .replace(/^\[|\]$/g, "")
    .replace(/\.$/, "")
    .toLowerCase();

  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname === "host.docker.internal" ||
    hostname === "gateway.docker.internal"
  ) {
    throw new Error("Internal hostnames are not allowed");
  }

  let addresses;

  if (isIP(hostname)) {
    addresses = [hostname];
  } else {
    const resolver = new Resolver({ timeout: 2000, tries: 1 });

    const resolve = async (method) => {
      try {
        return await resolver[method](hostname);
      } catch (error) {
        if (["ENODATA", "ENOTFOUND"].includes(error.code)) {
          return [];
        }

        throw error;
      }
    };

    const results = await Promise.all([
      resolve("resolve4"),
      resolve("resolve6"),
    ]);

    addresses = results.flat();
  }

  if (addresses.length === 0) {
    const error = new Error("Hostname has no usable DNS addresses");
    error.code = "TARGET_DNS_FAILURE";
    throw error;
  }

  if (!addresses.every(isPublicAddress)) {
    throw new Error("URL must resolve only to public addresses");
  }

  url.hash = "";

  return url.href;
};
