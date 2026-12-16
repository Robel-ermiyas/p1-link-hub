const VALID_CV_CATEGORIES = ['experience', 'education', 'skill', 'credential'];

export function validateProfilePayload(body = {}) {
  const errors = [];
  if (!body.full_name || String(body.full_name).trim().length < 2) errors.push('full_name is required');
  if (!body.headline || String(body.headline).trim().length < 4) errors.push('headline is required');
  if (!body.bio || String(body.bio).trim().length < 10) errors.push('bio must be at least 10 characters');
  return errors;
}

export function validateCvEntryPayload(body = {}) {
  const errors = [];
  if (!VALID_CV_CATEGORIES.includes(body.category)) {
    errors.push(`category must be one of: ${VALID_CV_CATEGORIES.join(', ')}`);
  }
  if (!body.title || String(body.title).trim().length < 2) errors.push('title is required');
  if (!body.organization || String(body.organization).trim().length < 2) errors.push('organization is required');
  if (!body.period || String(body.period).trim().length < 2) errors.push('period is required');
  if (!body.summary || String(body.summary).trim().length < 5) errors.push('summary is required');
  return errors;
}

export function validateProjectPayload(body = {}) {
  const errors = [];
  if (!body.title || String(body.title).trim().length < 2) errors.push('title is required');
  if (!body.summary || String(body.summary).trim().length < 5) errors.push('summary is required');
  return errors;
}

export function normalizeTechStack(input) {
  if (Array.isArray(input)) {
    return input.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof input === 'string') {
    return input.split(',').map((item) => item.trim()).filter(Boolean);
  }
  return [];
}
