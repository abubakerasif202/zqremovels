// Shared public form credentials and fallback settings for the ZQ website.
const sharedFields = [
    { name: 'access_key', value: 'f1d0342d-1fe8-4128-8432-23960e4249cd' },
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
