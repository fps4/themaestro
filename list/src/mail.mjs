// The one message the list sends at this stage: the confirmation.

export function confirmationMessage({ config, email, confirmToken, leaveToken }) {
  const confirmUrl = `${config.apiBase}/confirm?t=${confirmToken}`;
  const leaveUrl = `${config.apiBase}/leave?t=${leaveToken}`;

  const text = [
    'Hello,',
    '',
    'Someone, most likely you, asked on themaestro.dev to hear when a part of The Maestro is added or changed.',
    '',
    'To say yes, open this link. It works for seven days:',
    confirmUrl,
    '',
    'If you did not ask, do nothing. You will get no further mail, and the address is forgotten after seven days.',
    '',
    'To make sure this address is never written to by this list, open this link:',
    leaveUrl,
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

export const FAILURE_PAGE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Something went wrong</title></head>
<body><main><h1>Something went wrong</h1>
<p>The list could not take your address just now. Nothing was kept. Please try again later.</p></main></body></html>
`;
