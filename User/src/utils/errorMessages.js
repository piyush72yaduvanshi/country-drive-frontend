/**
 * Sanitizes raw API/network error messages into simple, user-friendly text.
 * Prevents technical jargon, stack traces, or backend internals from
 * being shown to end users.
 */

const TECHNICAL_PATTERNS = [
  // Network / HTTP
  { test: /network request failed|failed to fetch|networkerror/i, msg: 'Unable to connect. Please check your internet connection and try again.' },
  { test: /econnrefused|enotfound|timeout|ETIMEDOUT/i, msg: 'Server is not responding. Please try again in a moment.' },
  // Auth
  { test: /jwt|token (expired|invalid|missing)|unauthorized|401/i, msg: 'Your session has expired. Please sign in again.' },
  { test: /forbidden|403/i, msg: 'You don\'t have permission to perform this action.' },
  // Not found
  { test: /not found|404|no record/i, msg: 'The requested item could not be found.' },
  // Conflict / duplicate
  { test: /already exists|duplicate|conflict|409/i, msg: 'This record already exists. Please check your details.' },
  // Validation
  { test: /validation (failed|error)|invalid (uuid|identifier|format)/i, msg: 'Some details are incorrect. Please review and try again.' },
  // Booking specific
  { test: /booking (expired|not found)|BOOKING_EXPIRED/i, msg: 'This booking has expired. Please start a new booking.' },
  { test: /vehicle.*already reserved|VEHICLE_ALREADY_RESERVED/i, msg: 'This vehicle is no longer available for the selected dates.' },
  { test: /payment.*pending|INVALID_BOOKING_STATUS/i, msg: 'Payment is pending for this booking. Please complete payment first.' },
  // KYC
  { test: /kyc|driving.?licen|license.*required/i, msg: 'Please complete your KYC verification before proceeding.' },
  // Server errors
  { test: /500|internal server error|prisma|database|sql/i, msg: 'Something went wrong on our end. Please try again.' },
  // Route not found (backend 404 for missing routes)
  { test: /route .* not found/i, msg: 'This feature is currently unavailable. Please try again later.' },
  // Razorpay
  { test: /razorpay|payment gateway|order.*creation/i, msg: 'Payment gateway is unavailable. Please try again.' },
];

/**
 * Returns a clean, user-friendly error message.
 * @param {string|Error} error - raw error string or Error object
 * @param {string} [fallback] - default message if no pattern matches
 */
export function friendlyError(error, fallback = 'Something went wrong. Please try again.') {
  const raw = typeof error === 'string' ? error : (error?.message || '');
  if (!raw) return fallback;

  for (const { test, msg } of TECHNICAL_PATTERNS) {
    if (test.test(raw)) return msg;
  }

  // If message looks clean (short, no code-like patterns), show it as-is
  const looksClean =
    raw.length < 120 &&
    !/[{}[\]<>]/.test(raw) &&
    !/\b(prisma|sql|stack|at [A-Z]|undefined|null)\b/i.test(raw) &&
    !/\bP\d{4}\b/.test(raw); // Prisma error codes like P2002

  return looksClean ? raw : fallback;
}
