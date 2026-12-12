export type MoveScope = 'local' | 'office' | 'interstate';
export const scopes = { local: 'Local / household move', office: 'Office relocation', interstate: 'Interstate move' } as const;
const messages = {
  accepted: 'Synthetic moving enquiry saved. No real email was sent.',
  duplicate: 'This synthetic enquiry was already saved. No second enquiry was created.',
  conflict: 'This submission reference already has different details. Reload the page to start a separate enquiry.',
  invalid: 'Check the required details, package eligibility and consent, then try again.',
  pending: 'The enquiry could not yet be confirmed. Retry with the same details and reference.',
  unavailable: 'Local test intake is unavailable. No delivery has been confirmed.',
} as const;

export function isMoveScope(value: unknown): value is MoveScope {
  return typeof value === 'string' && Object.hasOwn(scopes, value);
}

export function movingMessage(value: unknown): string {
  return typeof value === 'string' && Object.hasOwn(messages, value)
    ? messages[value as keyof typeof messages]
    : messages.unavailable;
}
