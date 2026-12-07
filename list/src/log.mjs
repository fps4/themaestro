// One line of JSON per event. Whatever is written passes through redact(), so even an error
// message from AWS that quotes an address (SES does) reaches the log without it.
//
// The function's log format is JSON (see terraform/main.tf). Lambda then wraps each line in an
// object of its own, whose top-level "level" comes from the console method used: console.error
// is ERROR and console.warn is WARN. The metric filters read that level, so the method matters.

import { redact } from './address.mjs';

const METHOD = { error: 'error', warn: 'warn', info: 'info' };

function toConsole(line, level) {
  console[METHOD[level] || 'info'](line);
}

export function createLogger(write = toConsole) {
  return function log(level, event, fields = {}) {
    const record = { level, event, ...fields };
    write(redact(JSON.stringify(record)), level);
  };
}

// What may be said about a failure: its kind and a redacted message, never the object itself.
export function describeError(error) {
  return {
    error: redact(error && error.name ? error.name : 'Error'),
    message: redact(error && error.message ? error.message : ''),
  };
}
