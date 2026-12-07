// What the list writes: the confirmation message, and the few pages it answers with itself.

export function confirmationMessage({ config, email, confirmToken, leaveToken }) {
  const confirmUrl = `${config.apiBase}/confirm?t=${confirmToken}`;
  const leaveUrl = `${config.apiBase}/leave?t=${leaveToken}`;

  const text = [
    'Hello,',
    '',
    'Someone, most likely you, asked on themaestro.dev to hear when a part of The Maestro is added or changed.',
    '',
    'To say yes, open this link and press the button. The link works for seven days:',
    confirmUrl,
    '',
    'If you did not ask, do nothing. You will get no further mail, and the address is forgotten after seven days.',
    '',
    'To remove this address and get nothing more from this list, open this link and press the button:',
    leaveUrl,
    'Once removed, the address is not kept anywhere. If someone enters it again, it is sent one new confirmation message like this one.',
    '',
    'The Maestro, by Farid Gurbanov',
    '',
  ].join('\n');

  return {
    to: email,
    subject: 'Confirm your address for news of The Maestro',
    text,
    headers: [
      { Name: 'List-Unsubscribe', Value: `<${leaveUrl}>` },
      { Name: 'List-Unsubscribe-Post', Value: 'List-Unsubscribe=One-Click' },
    ],
  };
}

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function page(title, body) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>${escapeHtml(title)}</title></head>
<body><main><h1>${escapeHtml(title)}</h1>
${body}</main></body></html>
`;
}

// The page a link in a message opens. Opening it changes nothing, so a mail scanner that follows
// every link does no harm; only the button, which posts, does. No script is on it.
export function buttonPage({ title, text, action, button }) {
  return page(
    title,
    `<p>${escapeHtml(text)}</p>
<form method="post" action="${escapeHtml(action)}"><button type="submit">${escapeHtml(button)}</button></form>
`,
  );
}

export const FAILURE_PAGE = page('Something went wrong', '<p>The list could not take your address just now. Nothing was kept. Please try again later.</p>\n');
