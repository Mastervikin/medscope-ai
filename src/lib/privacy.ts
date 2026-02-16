export function sanitizeScenarioForAudit(input: string): string {
  return input
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted-email]")
    .replace(/\b\d{6,}\b/g, "[redacted-id]")
    .replace(/\b(?:mrn|uhid|aadhaar|ssn)\s*[:#-]?\s*[a-z0-9-]+\b/gi, "[redacted-identifier]")
    .trim();
}
