/**
 * Extracts the root domain from a given hostname
 * For subdomains like test.example.com or test.demo.example.com, returns example.com
 * For root domains like example.com, returns example.com unchanged
 *
 * Examples:
 * - getRootDomain('test.example.com') → 'example.com'
 * - getRootDomain('test.demo.example.com') → 'example.com'
 * - getRootDomain('example.com') → 'example.com'
 * - getRootDomain('localhost') → 'localhost'
 * - getRootDomain('192.168.1.1') → '192.168.1.1'
 */
export function getRootDomain(host: string): string {
  if (!host || typeof host !== "string") {
    console.warn("Invalid hostname provided to getRootDomain:", host);
    return host || "";
  }

  const hostname = host.trim().toLowerCase();

  if (!hostname) {
    return hostname;
  }

  if (isIPAddress(hostname)) {
    return hostname;
  }

  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local")
  ) {
    return hostname;
  }

  const parts = hostname.split(".");

  if (parts.length <= 2) {
    return hostname;
  }

  // For subdomains with 3+ parts, extract the last two parts as the root domain
  // This handles cases like:
  // - test.example.com → example.com
  // - test.demo.example.com → example.com
  // - www.subdomain.example.com → example.com
  return parts.slice(-2).join(".");
}

function isIPAddress(hostname: string): boolean {
  const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
  const ipv6Regex = /^([0-9a-f]{0,4}:){2,7}[0-9a-f]{0,4}$/i;
  return (
    ipv4Regex.test(hostname) ||
    ipv6Regex.test(hostname) ||
    hostname.includes(":")
  );
}

export function getCurrentRootDomain(): string {
  try {
    if (
      typeof window !== "undefined" &&
      window.location &&
      window.location.hostname
    ) {
      return getRootDomain(window.location.hostname);
    }
    console.warn("Window object or location.hostname not available");
    return "";
  } catch (error) {
    console.error("Error getting current hostname:", error);
    return "";
  }
}
