/**
 * Resend Webhook — 通用邮件转发服务
 *
 * 接收 Resend 的 email.received webhook，将邮件转发到指定邮箱。
 * 可用于 contact@escapemobius.cc 等别名邮箱，供多个网站共用。
 *
 * 部署: contact.escapemobius.cc
 * Webhook URL: https://contact.escapemobius.cc/webhook
 */

import http from 'node:http';

const PORT = parseInt(process.env.PORT || '3420', 10);
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const RESEND_FORWARD_TO = process.env.RESEND_FORWARD_TO || '';
const RESEND_FROM = process.env.RESEND_FROM || 'Contact <contact@escapemobius.cc>';

function json(res: http.ServerResponse, data: unknown, status = 200): void {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function getBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let d = '';
    req.on('data', (c: Buffer) => {
      d += c.toString();
      if (d.length > 1e6) {
        req.destroy();
        reject(new Error('Body too large'));
      }
    });
    req.on('end', () => resolve(d));
    req.on('error', reject);
  });
}

async function forwardReceivedEmail(emailId: string): Promise<{ ok: boolean; error?: string }> {
  const getRes = await fetch(`https://api.resend.com/emails/receiving/${emailId}`, {
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'User-Agent': 'resend-webhook-forward/1.0',
    },
  });
  if (!getRes.ok) {
    const err = await getRes.text();
    return { ok: false, error: `Resend get failed: ${getRes.status} ${err}` };
  }
  const email = (await getRes.json()) as {
    subject?: string;
    html?: string | null;
    text?: string | null;
    from?: string;
  };
  const subject = email.subject || '(no subject)';
  const html = email.html || undefined;
  const text = email.text || undefined;

  const sendRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'User-Agent': 'resend-webhook-forward/1.0',
    },
    body: JSON.stringify({
      from: RESEND_FROM,
      to: [RESEND_FORWARD_TO],
      subject: `[Fwd] ${subject}`,
      html: html ? `<!-- Forwarded from ${email.from || ''} --><br>${html}` : undefined,
      text: text ? `[Forwarded from ${email.from || ''}]\n\n${text}` : undefined,
    }),
  });
  if (!sendRes.ok) {
    const err = await sendRes.text();
    return { ok: false, error: `Resend send failed: ${sendRes.status} ${err}` };
  }
  return { ok: true };
}

async function handleRequest(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
  const method = req.method || 'GET';
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const path = url.pathname;

  // Health check
  if (path === '/health' || path === '/') {
    return json(res, {
      ok: true,
      service: 'resend-webhook-forward',
      configured: !!(RESEND_API_KEY && RESEND_FORWARD_TO),
    });
  }

  // Resend webhook
  if (method === 'POST' && path === '/webhook') {
    if (!RESEND_API_KEY || !RESEND_FORWARD_TO) {
      return json(res, { ok: false, error: 'Resend forwarding not configured' }, 503);
    }
    try {
      const body = await getBody(req);
      const event = JSON.parse(body) as { type?: string; data?: { email_id?: string } };
      if (event.type === 'email.received' && event.data?.email_id) {
        const result = await forwardReceivedEmail(event.data.email_id);
        if (!result.ok) {
          console.error('[Resend] Forward error:', result.error);
          return json(res, { ok: false, error: result.error }, 500);
        }
        console.log('[Resend] Forwarded to', RESEND_FORWARD_TO);
        return json(res, { ok: true });
      }
      return json(res, { ok: true });
    } catch (e) {
      console.error('[Resend] Webhook error:', e);
      return json(res, { ok: false, error: 'Invalid webhook payload' }, 400);
    }
  }

  json(res, { ok: false, error: 'Not found' }, 404);
}

const server = http.createServer(async (req, res) => {
  try {
    await handleRequest(req, res);
  } catch (err) {
    console.error('Error:', err);
    if (!res.headersSent) json(res, { ok: false, error: 'Internal error' }, 500);
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Resend Webhook — http://0.0.0.0:${PORT}`);
});
