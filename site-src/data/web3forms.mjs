// Shared public form credentials and fallback settings for the ZQ website.
const sharedFields = [
    { name: 'access_key', value: '80c3ff0c-7ae6-4aa7-bb66-567612739824' },
    { name: 'from_name', value: 'ZQ Removals Website' },
    { name: 'redirect', value: 'https://zqremovalsadelaide.com.au/thank-you/' },
];

export const web3formsEndpoint = 'https://api.web3forms.com/submit';

export function web3formsFields(subject) {
  const [accessKey, ...fallbackFields] = sharedFields;
  return [accessKey, { name: 'subject', value: subject }, ...fallbackFields];
}
