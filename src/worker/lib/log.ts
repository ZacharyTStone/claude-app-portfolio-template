/** Prints a line of the log, /ask's, /contact's or the rebuild's, as one
    line of JSON, for Workers Logs. Fields left undefined are left out. */
export const logToConsole = (line: object): void => console.log(JSON.stringify(line));

/** An error's kind ("TimeoutError"), never its message, which could repeat
    a question, an address or a secret. */
export const errorKind = (error: unknown): string =>
  error instanceof Error && /^\w+Error$/.test(error.name) ? error.name : "unknown";
