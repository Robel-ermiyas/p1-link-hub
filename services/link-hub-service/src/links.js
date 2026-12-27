export function validateLinkPayload(body = {}) {
  const errors = [];
  if (!body.title || String(body.title).trim().length < 2) {
    errors.push('title is required');
  }
  if (!body.url || !isValidUrl(body.url)) {
    errors.push('valid http/https url is required');
  }
  return errors;
}

export function isValidUrl(value) {
  try {
    const parsed = new URL(String(value).trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function buildClickEvent({ link, country, device, referrer }) {
  const allowedDevices = ['desktop', 'mobile', 'tablet'];
  const normalizedDevice = allowedDevices.includes(device) ? device : 'desktop';
  return {
    link_id: link.id,
    link_title: link.title,
    country: (country && String(country).trim()) || 'Ethiopia',
    device: normalizedDevice,
    referrer: (referrer && String(referrer).trim()) || 'direct',
    clicked_at: new Date().toISOString()
  };
}
