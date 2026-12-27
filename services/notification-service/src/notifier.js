export function validateContactPayload(body = {}) {
  const errors = [];
  if (!body.sender_name || String(body.sender_name).trim().length < 2) {
    errors.push('sender_name is required');
  }
  const email = String(body.sender_email || '').trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('valid sender_email is required');
  }
  if (!body.subject || String(body.subject).trim().length < 3) {
    errors.push('subject is required');
  }
  if (!body.message || String(body.message).trim().length < 5) {
    errors.push('message must be at least 5 characters');
  }
  return errors;
}

export function formatContactEmail(event, ownerEmail) {
  return {
    to: ownerEmail,
    subject: `[Link Hub Contact] ${event.subject}`,
    text: [
      `New contact submission from ${event.sender_name} <${event.sender_email}>`,
      `Submitted at: ${event.submitted_at}`,
      '',
      event.message
    ].join('\n')
  };
}
