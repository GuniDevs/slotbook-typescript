export type ErrorCode = "invalid" | "not_found" | "conflict" | "forbidden";

export class DomainError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export const invalid = (message: string): DomainError => new DomainError("invalid", message);
export const notFound = (what: string, id: string): DomainError => new DomainError("not_found", `${what} '${id}' was not found.`);
export const conflict = (message: string): DomainError => new DomainError("conflict", message);
export const forbidden = (message: string): DomainError => new DomainError("forbidden", message);
