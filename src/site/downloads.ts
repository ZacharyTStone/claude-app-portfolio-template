/* Fetching a file `downloads` names, for the build to serve as its own
   (src/integrations/downloads.ts). The request has a time limit and one
   more try (fetching.ts). A web page given in place of a file that isn't
   one is refused: it's a sign-in page, so the file isn't shared with
   whoever has its link, and the site would serve the page as the file. */
import { type Failure, type Fetch, unreachable, WAIT_MS, withOneMoreTry } from "./fetching.ts";

/** The answer is a web page, and the path isn't one's. */
const isWebPageInstead = (path: string, response: Response): boolean =>
  !/\.html?$/i.test(path) && (response.headers.get("content-type") ?? "").startsWith("text/html");

/** Why `response` isn't the file at `path`, or nothing. A busy server, or
    one that asks for less, may give it next time; any other no won't. */
function refusal(path: string, response: Response): Failure | undefined {
  const { status } = response;
  if (!response.ok) return { why: `the answer was ${status}`, mightPass: status >= 500 || status === 429 };
  if (isWebPageInstead(path, response)) {
    return { why: "the answer was a web page, not the file: share it with anyone who has the link", mightPass: false };
  }
  return undefined;
}

async function fetchOnce(path: string, address: string, fetch: Fetch): Promise<Uint8Array | Failure> {
  const service = new URL(address).hostname;
  const response = await fetch(address, { signal: AbortSignal.timeout(WAIT_MS.answer) }).catch((error: unknown) =>
    unreachable(service, error),
  );
  if (!(response instanceof Response)) return response;
  const refused = refusal(path, response);
  if (refused) return refused;
  const bytes = await response.arrayBuffer().catch((error: unknown) => unreachable(service, error));
  if (!(bytes instanceof ArrayBuffer)) return bytes;
  return bytes.byteLength ? new Uint8Array(bytes) : { why: "the file was empty", mightPass: false };
}

/** The file at `address`, to serve at `path` on the site, as `fetch` gets
    it, tried once more after a failure that might pass. Throws, saying why
    and at which address, if there's still none. */
export const fetchDownload = (
  path: string,
  address: string,
  fetch: Fetch,
  retryAfterMs: number = WAIT_MS.retry,
): Promise<Uint8Array> => withOneMoreTry(address, () => fetchOnce(path, address, fetch), retryAfterMs);
