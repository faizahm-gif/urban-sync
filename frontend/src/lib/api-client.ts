import { config } from "./config";

/** An HTTP failure from the backend. `status` is 0 when the server could not be reached. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH";
  /** JSON is serialised; a Blob (such as a photo) is sent as-is with its own type. */
  body?: unknown;
  /** Extra headers, such as a photo's file name. */
  headers?: Record<string, string>;
};

/** Sends a request to the backend with the session cookie and returns the parsed JSON body. */
export async function apiRequest<T>(path: string, { method = "GET", body, headers }: RequestOptions = {}): Promise<T> {
  const isBlob = body instanceof Blob;
  let response: Response;
  try {
    response = await fetch(`${config.apiBaseUrl}${path}`, {
      method,
      credentials: "include",
      headers: body === undefined ? headers : { "Content-Type": isBlob ? body.type : "application/json", ...headers },
      body: body === undefined ? undefined : isBlob ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }

  if (!response.ok) {
    throw new ApiError(response.status, await readErrorMessage(response));
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const data: unknown = await response.json();
    if (data && typeof data === "object" && "message" in data && typeof data.message === "string") {
      return data.message;
    }
  } catch {
    // The body was not JSON; fall back to the status text.
  }
  return response.statusText || "Something went wrong.";
}
