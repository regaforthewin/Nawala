export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/** Parses `input` with a zod schema, or throws the contract's 400 response. */
export function validate(schema, input) {
  const result = schema.safeParse(input);
  if (result.success) {
    return result.data;
  }

  const details = result.error.issues.flatMap((issue) =>
    issue.code === "unrecognized_keys"
      ? issue.keys.map((key) => ({
          field: [...issue.path, key].join("."),
          message: "Unknown field",
        }))
      : [{ field: issue.path.join("."), message: issue.message }],
  );
  throw new HttpError(400, "Validation failed", details);
}

/**
 * Returns a wrapper for async handlers that need the database. Express 4 does not
 * forward rejected promises to the error handler itself.
 */
export function dataRoute(db) {
  return (handler) => async (req, res, next) => {
    try {
      if (!db) throw new HttpError(503, "Database unavailable");
      await handler(req, res, next);
    } catch (err) {
      next(err);
    }
  };
}
