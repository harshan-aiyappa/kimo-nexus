// Strips contact details a visitor might type into a question before it leaves the server
// (to an LLM provider or to analytics). Deliberately broad: a false positive costs a word,
// a false negative leaks someone's phone number.
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
// +91 98765 43210, 098765-43210, (415) 555-0123, 4155550123 … 7+ digits with common separators.
const PHONE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{3,5}(?:[\s.-]?\d{2,4})?/g;
const URL_SECRET = /([?&](?:token|key|secret|sig|signature|auth|password)=)[^&\s]+/gi;

export function redact(text: string): string {
  return text
    .replace(EMAIL, "[email]")
    .replace(URL_SECRET, "$1[redacted]")
    .replace(PHONE, (m) => (m.replace(/\D/g, "").length >= 7 ? "[phone]" : m));
}
