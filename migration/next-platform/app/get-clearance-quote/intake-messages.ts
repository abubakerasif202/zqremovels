export const intakeMessages = {
  accepted: 'Synthetic enquiry saved. No real email was sent.',
  duplicate: 'This synthetic enquiry was already saved. No second enquiry was created.',
  conflict: 'This submission reference is already in use with different details. Reload the form to start a new enquiry.',
  invalid: 'Check the required fields and consent, then try again.',
  pending: 'The enquiry could not be confirmed yet. Retry with the same details; do not start a second enquiry.',
  limited: 'Too many local requests. Wait before retrying with the same details.',
  unavailable: 'Local test intake is unavailable. No delivery has been confirmed.',
} as const;

export function intakeMessage(value: unknown): string {
  return typeof value === 'string' && Object.hasOwn(intakeMessages, value)
    ? intakeMessages[value as keyof typeof intakeMessages]
    : intakeMessages.unavailable;
}
