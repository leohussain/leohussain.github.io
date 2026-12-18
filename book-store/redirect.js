'use strict';

// Kindle marketplaces and their associated territories, from Amazon KDP.
const kindleMarkets = {
  GB: 'co.uk', GG: 'co.uk', IM: 'co.uk', IE: 'co.uk', GI: 'co.uk', JE: 'co.uk',
  DE: 'de', AT: 'de', LI: 'de', LU: 'de', CH: 'de',
  FR: 'fr', MC: 'fr', BE: 'fr', ES: 'es', AD: 'es', IT: 'it', SM: 'it', VA: 'it',
  JP: 'co.jp', NL: 'nl', BR: 'com.br', MX: 'com.mx',
  CA: 'ca', AU: 'com.au', NZ: 'com.au'
};

function storefront(region, retailer) {
  if (retailer === 'kindle') {
    const domain = kindleMarkets[region] || 'com';
    return 'https://www.amazon.' + domain + '/dp/B0HWLH7KDV';
  }
  const country = /^[A-Z]{2}$/.test(region) ? region.toLowerCase() : 'us';
  return 'https://books.apple.com/' + country + '/book/id6847605040';
}

function browserRegion() {
  for (const language of navigator.languages || []) {
    try {
      const region = new Intl.Locale(language).region;
      if (/^[A-Z]{2}$/.test(region)) return region;
    } catch {
      // Continue past an invalid language tag.
    }
  }
  return 'US';
}

async function redirect() {
  const retailer = new URLSearchParams(location.search).get('retailer');
  if (retailer !== 'kindle' && retailer !== 'apple') {
    location.replace('/?v=book-link#read-beside-my-grave');
    return;
  }

  let region = browserRegion();
  const link = document.getElementById('store-link');
  link.href = storefront(region, retailer);
  link.textContent = 'Continue to the store';

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1500);
  try {
    const response = await fetch('https://api.country.is/', {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: controller.signal
    });
    if (response.ok) {
      const { country } = await response.json();
      if (typeof country === 'string' && /^[A-Z]{2}$/.test(country)) region = country;
    }
  } catch {
    // Use the browser region if the location lookup fails or times out.
  } finally {
    clearTimeout(timeout);
  }

  link.href = storefront(region, retailer);
  location.replace(link.href);
}

redirect();
