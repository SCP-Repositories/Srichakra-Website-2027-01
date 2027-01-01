// worker.ts - Handles /api/submit, serves static assets for everything else
// Compatible with Cloudflare Workers Static Assets (2025+)

interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
  EMAIL_API_KEY: string;      // Secret (set in dashboard)
  EMAIL_FROM: string;         // From vars
  EMAIL_TO: string;           // From vars
}

type FormType = 'contact' | 'epr' | 'careers';

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function validateForm(type: FormType, data: FormData): string | null {
  const required: Record<FormType, string[]> = {
    contact: ['full_name', 'email', 'message'],
    epr: ['full_name', 'email', 'company', 'company_type', 'plastic_tonnes_per_year'],
    careers: ['full_name', 'email', 'qualification', 'experience', 'position'],
  };

  for (const field of required[type]) {
    const value = data.get(field);
    if (!value || value.toString().trim() === '') {
      return `Missing required field: ${field}`;
    }
  }

  const email = data.get('email')?.toString().trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Invalid email format';
  }

  if (type === 'careers') {
    const cv = data.get('cv');
    if (cv instanceof File && cv.size > 5 * 1024 * 1024) {
      return 'CV file too large (max 5MB)';
    }
    if (cv instanceof File && !['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(cv.type)) {
      return 'CV must be PDF or Word document';
    }
  }

  return null;
}

function buildEmailBody(type: FormType, data: FormData, origin: string): string {
  const fields: Record<string, string> = {};
  let cvFileName = '';

  for (const [key, value] of data.entries()) {
    if (key === 'form') continue;
    if (value instanceof File) {
      cvFileName = value.name;
      fields[key] = `File: ${value.name} (${(value.size / 1024).toFixed(1)} KB, ${value.type})`;
    } else {
      fields[key] = value.toString();
    }
  }

  const labelMap: Record<string, string> = {
    full_name: 'Full Name',
    email: 'Email',
    country_code: 'Country Code',
    phone: 'Phone',
    topic: 'Topic',
    message: 'Message',
    company: 'Company',
    company_type: 'Company Type',
    epr_registered: 'EPR Registered',
    plastic_tonnes_per_year: 'Plastic Tonnes/Year',
    qualification: 'Qualification',
    experience: 'Experience',
    position: 'Position Applied',
    cv: 'CV',
  };

  const rows = Object.entries(fields)
    .map(([k, v]) => {
      const label = labelMap[k] || k;
      return `<tr><td style="padding:10px;border:1px solid #e0e0e0;font-weight:600;background:#f8f9fa">${label}</td><td style="padding:10px;border:1px solid #e0e0e0">${escapeHtml(v)}</td></tr>`;
    })
    .join('');

  return `
<!doctype html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;line-height:1.6;color:#333;max-width:600px;margin:0 auto;padding:20px">
  <div style="background:#1a3a5c;padding:20px;border-radius:8px 8px 0 0">
    <h1 style="margin:0;color:#fff;font-size:22px">New ${type.toUpperCase()} Submission</h1>
    <p style="margin:8px 0 0;color:#a8c8e8;font-size:14px">Srichakra Polyplast Website</p>
  </div>
  <div style="background:#fff;padding:24px;border:1px solid #e0e0e0;border-top:none;border-radius:0 0 8px 8px">
    <table style="width:100%;border-collapse:collapse">${rows}</table>
    ${cvFileName ? `<p style="margin-top:16px;padding:12px;background:#f0f4f8;border-radius:6px;font-size:14px;color:#555"><strong>CV attached:</strong> ${escapeHtml(cvFileName)}</p>` : ''}
    <hr style="margin:24px 0;border:none;border-top:1px solid #e0e0e0">
    <p style="margin:0;font-size:12px;color:#888">Submitted at ${new Date().toISOString()} from ${origin}</p>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Chunked base64 encoding to avoid "Maximum call stack size exceeded" / argument-limit errors
 * when converting large ArrayBuffers via String.fromCharCode.apply.
 */
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 8192;
  let result = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    result += String.fromCharCode(...chunk);
  }
  return btoa(result);
}

async function handleFormSubmit(request: Request, env: Env): Promise<Response> {
  const ct = request.headers.get('content-type') || '';
  if (!ct.includes('multipart/form-data') && !ct.includes('application/x-www-form-urlencoded')) {
    return json({ error: 'Unsupported content type' }, 415);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return json({ error: 'Invalid form data' }, 400);
  }

  const formType = formData.get('form') as FormType | null;
  if (!formType || !['contact', 'epr', 'careers'].includes(formType)) {
    return json({ error: 'Unknown or missing form type' }, 400);
  }

  const validationError = validateForm(formType, formData);
  if (validationError) {
    return json({ error: validationError }, 400);
  }

  // Extract CV attachment for careers form (if provided)
  let cvAttachment: { filename: string; content: string; type: string } | null = null;
  if (formType === 'careers') {
    const cv = formData.get('cv');
    if (cv instanceof File && cv.name && cv.size > 0) {
      const arrayBuffer = await cv.arrayBuffer();
      const base64 = arrayBufferToBase64(arrayBuffer);
      cvAttachment = {
        filename: cv.name,
        content: base64,
        type: cv.type || 'application/octet-stream',
      };
    }
  }

  const subject = `New ${formType} submission - Srichakra Website`;
  const origin = new URL(request.url).origin;
  const htmlBody = buildEmailBody(formType, formData, origin);

  // Build email payload with optional attachment
  const emailPayload: Record<string, unknown> = {
    from: env.EMAIL_FROM,
    to: [env.EMAIL_TO],
    subject,
    html: htmlBody,
  };

  if (cvAttachment) {
    emailPayload.attachments = [
      {
        filename: cvAttachment.filename,
        content: cvAttachment.content,
        type: cvAttachment.type,
      },
    ];
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.EMAIL_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(emailPayload),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error('Email send failed:', res.status, errText);
      return json({ error: 'Failed to send notification' }, 500);
    }
  } catch (e) {
    console.error('Email error:', e);
    return json({ error: 'Failed to send notification' }, 500);
  }

  return json({ success: true, message: 'Thank you. Your message has been sent.' });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Handle form submissions
    if (url.pathname === '/api/submit' && request.method === 'POST') {
      return handleFormSubmit(request, env);
    }

    // Serve static assets for everything else
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;