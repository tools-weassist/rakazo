import type { Session } from "electron";
import { net, session } from "electron";
import { sessionPartitionForServerUrl } from "./setup-config.js";

export interface ProbeRedirectInfo {
  statusCode: number;
  redirectUrl: string;
  headers: Record<string, string | string[] | undefined>;
}

/**
 * Resolves the persistent session for a server URL when available, falling back
 * to Electron's default net.fetch when no partition applies.
 */
export function probeSessionForUrl(url: string): Session | undefined {
  const partition = sessionPartitionForServerUrl(url);
  return partition !== null ? session.fromPartition(partition) : undefined;
}

/**
 * Electron's `fetch(..., { redirect: "manual" })` rejects on HTTP 3xx instead of
 * returning the redirect response. `net.request` surfaces the 3xx status and
 * headers via its `redirect` event so callers can classify access-gate challenges.
 */
export function inspectManualRedirect(options: {
  url: string;
  method: "GET" | "POST";
  headers?: Record<string, string>;
  body?: string;
  probeSession?: Session;
  signal?: AbortSignal;
}): Promise<ProbeRedirectInfo | null> {
  if (options.signal?.aborted) return Promise.resolve(null);

  return new Promise((resolve) => {
    let settled = false;
    const finish = (info: ProbeRedirectInfo | null) => {
      if (settled) return;
      settled = true;
      options.signal?.removeEventListener("abort", onAbort);
      resolve(info);
    };

    const request = net.request({
      method: options.method,
      url: options.url,
      redirect: "manual",
      ...(options.probeSession ? { session: options.probeSession } : {}),
    });

    const onAbort = () => {
      request.abort();
      finish(null);
    };
    options.signal?.addEventListener("abort", onAbort, { once: true });

    if (options.headers) {
      for (const [name, value] of Object.entries(options.headers)) {
        request.setHeader(name, value);
      }
    }

    request.on("redirect", (statusCode, _method, redirectUrl, responseHeaders) => {
      request.abort();
      finish({ statusCode, redirectUrl, headers: responseHeaders });
    });
    request.on("response", () => {
      request.abort();
      finish(null);
    });
    request.on("error", () => {
      finish(null);
    });

    if (options.body !== undefined) {
      request.write(options.body);
    }
    request.end();
  });
}
