// One line of JSON per event. Whatever is written passes through redact(), so even an error
// message from AWS that quotes an address (SES does) reaches the log without it.

import { redact } from './address.mjs';

export function createLogger(write = (line) => console.log(line)) {
  return function log(level, event, fields = {}) {
    const record = { level, event, ...fields };
    write(redact(JSON.stringify(record)));
  };
}

// What may be said about a failure: its kind and a redacted message, never the object itself.
export function describeError(error) {
  return {
    error: redact(error && error.name ? error.name : 'Error'),
    message: redact(error && error.message ? error.message : ''),
  };
}
