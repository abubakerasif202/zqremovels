'use strict';

// Assessment categories describe the requested work. Acceptance still requires scope review.
const clearanceServices = Object.freeze({
  full: 'Full house or property clearance',
  partial: 'Partial house or property clearance',
  estate: 'Deceased estate clearance',
  downsizing: 'Senior downsizing',
  'aged-care': 'Aged care and retirement clearance',
  furniture: 'Furniture removal and disposal',
  'white-goods': 'White goods and appliance removal',
  'garage-shed': 'Garage and shed clearance',
  'storage-unit': 'Storage unit clearance',
  rubbish: 'Household rubbish removal',
  rental: 'Rental property clearance',
  commercial: 'Commercial and office clearance',
  'pre-sale': 'Pre-sale property clearance',
  other: 'Not sure yet',
});

module.exports = { clearanceServices };
