// Shared public form credentials and fallback settings for the ZQ website.
const sharedFields = [
    { name: 'access_key', value: '1cad3f4a-ccaf-4011-8f65-31efed937c79' },
    { name: 'from_name', value: 'ZQ Removals Website' },
    { name: 'redirect', value: 'https://zqremovalsadelaide.com.au/thank-you/' },
];

export const web3formsEndpoint = 'https://api.web3forms.com/submit';

export function web3formsFields(subject) {
  const [accessKey, ...fallbackFields] = sharedFields;
  return [accessKey, { name: 'subject', value: subject }, ...fallbackFields];
}

export function clearanceWeb3FormsFields() {
  return web3formsFields('Clearance assessment request - ZQ Removals');
}
