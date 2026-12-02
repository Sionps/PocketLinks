export type AppErrorCode =
  | "TAG_NOT_FOUND"
  | "TAG_ALREADY_EXISTS"
  | "LINK_NOT_FOUND"
  | "UNAUTHORIZED_ACCESS"
  | "INVALID_CREDENTIALS"
  | "EMAIL_ALREADY_EXISTS"
  | "INVALID_TOKEN";

export class AppError extends Error {
  readonly code: AppErrorCode;

  constructor(code: AppErrorCode, message?: string) {
    super(message ?? code);
    this.name = "AppError";
    this.code = code;
  }
}
