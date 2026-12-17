export const ALEX_EMAIL = 'thealexjobbrighten@gmail.com';

const DEFAULT_MAIL_SUBJECT = '15-min call — Adside 90-day remote Growth Intern';
const DEFAULT_MAIL_BODY = [
  'Hey Alex,',
  '',
  'Saw the unprompted Adside dashboard & audit agent you built. Let’s grab 15 mins to chat about the 90-day remote Growth Intern role.',
  '',
  'Best time for us:',
].join('\n');

export function buildAlexMailtoHref(
  subject: string = DEFAULT_MAIL_SUBJECT,
  body: string = DEFAULT_MAIL_BODY
): string {
  const params = new URLSearchParams({ subject, body });
  // URLSearchParams encodes spaces as '+', while mailto handlers expect '%20'.
  return `mailto:${ALEX_EMAIL}?${params.toString().replace(/\+/g, '%20')}`;
}

export const ALEX_CALL_MAILTO = buildAlexMailtoHref();
