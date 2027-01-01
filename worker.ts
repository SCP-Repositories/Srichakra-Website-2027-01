
// worker.ts - Handles /api/submit and serves static assets.
// Cloudflare Workers Static Assets + Resend email integration.

interface Env {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
  EMAIL_API_KEY: string; // Cloudflare Secret
  EMAIL_FROM: string;   // Runtime variable
  EMAIL_TO: string;     // Runtime variable
}

type FormType = 'contact' | 'epr' | 'careers';

interface CvAttachment {
  filename: string;
  content: string;
  contentType: string;
}

const MAX_CV_SIZE = 5 * 1024 * 1024;

const ALLOWED_CV_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

const json = (data: unknown, status = 200): Response =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
    },
  });

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Validate submitted form data.
function validateForm(
  type: FormType,
  data: FormData
): string | null {
  const required: Record<FormType, string[]> = {
    contact: ['full_name', 'email', 'message'],
    epr: [
      'full_name',
      'email',
      'company',
      'company_type',
      'plastic_tonnes_per_year',
    ],
    careers: [
      'full_name',
      'email',
      'qualification',
      'experience',
      'position',
    ],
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

  // CV is optional. Validate only when an actual file is supplied.
  if (type === 'careers') {
    const cv = data.get('cv');

    if (cv instanceof File && cv.name.trim() !== '') {
      if (cv.size === 0) {
        return 'The uploaded CV is empty.';
      }

      if (cv.size > MAX_CV_SIZE) {
        return 'CV file too large (max 5MB).';
      }

      if (!ALLOWED_CV_TYPES.includes(cv.type)) {
        return 'CV must be PDF or Word document.';
      }
    }
  }

  return null;
}

// Build the HTML notification email.
function buildEmailBody(
  type: FormType,
  data: FormData,
  origin: string
): string {
  const fields: Record<string, string> = {};
  let cvFileName = '';

  for (const [key, value] of data.entries()) {
    if (key === 'form') continue;

    if (value instanceof File) {
      if (value.name && value.size > 0) {
        cvFileName = value.name;

        fields[key] =
          `File: ${value.name} (${(value.size / 1024).toFixed(1)} KB, ${value.type})`;
      }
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
    .map(([key, value]) => {
      const label = labelMap[key] || key;

      return `
        <tr>
          <td style="padding:10px;border:1px solid #e0e0e0;font-weight:600;background:#f8f9fa">
            ${label}
          </td>
          <td style="padding:10px;border:1px solid #e0e0e0">
            ${escapeHtml(value)}
          </td>
        </tr>
      `;
    })
    .join('');

  return `
<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width">
</head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;line-height:1.6;color:#333;max-width:600px;margin:0 auto;padding:20px">

  <div style="background:#1a3a5c;padding:20px;border-radius:8px 8px 0 0">
    <h1 style="margin:0;color:#fff;font-size:22px">
      New ${type.toUpperCase()} Submission
    </h1>
    <p style="margin:8px 0 0;color:#a8c8e8;font-size:14px">
      Srichakra Polyplast Website
    </p>
  </div>

  <div style="background:#fff;padding:24px;border:1px solid #e0e0e0;border-top:none;border-radius:0 0 8px 8px">

    <table style="width:100%;border-collapse:collapse">
      ${rows}
    </table>

    ${
      cvFileName
        ? `<p style="margin-top:16px;padding:12px;background:#f0f4f8;border-radius:6px;font-size:14px;color:#555">
             <strong>CV attached:</strong> ${escapeHtml(cvFileName)}
           </p>`
        : ''
    }

    <hr style="margin:24px 0;border:none;border-top:1px solid #e0e0e0">

    <p style="margin:0;font-size:12px;color:#888">
      Submitted at ${new Date().toISOString()} from ${escapeHtml(origin)}
    </p>

  </div>
</body>
</html>
  `.trim();
}

// Convert ArrayBuffer to Base64 without exceeding argument limits.
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 8192;
  const chunks: string[] = [];

  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    chunks.push(String.fromCharCode(...chunk));
  }

  return btoa(chunks.join(''));
}

// Extract an optional CV attachment.
async function extractCvAttachment(
  type: FormType,
  data: FormData
): Promise<CvAttachment | null> {
  if (type !== 'careers') {
    return null;
  }

  const cv = data.get('cv');

  // Empty file input: submit application without an attachment.
  if (!(cv instanceof File) || !cv.name.trim() || cv.size === 0) {
    return null;
  }

  const arrayBuffer = await cv.arrayBuffer();

  return {
    filename: cv.name,
    content: arrayBufferToBase64(arrayBuffer),
    contentType: cv.type || 'application/octet-stream',
  };
}

// Handle all website form submissions.
async function handleFormSubmit(
  request: Request,
  env: Env
): Promise<Response> {
  const ct = request.headers.get('content-type') || '';

  if (
    !ct.includes('multipart/form-data') &&
    !ct.includes('application/x-www-form-urlencoded')
  ) {
    return json({ error: 'Unsupported content type' }, 415);
  }

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return json({ error: 'Invalid form data' }, 400);
  }

  const formValue = formData.get('form');

  if (
    typeof formValue !== 'string' ||
    !['contact', 'epr', 'careers'].includes(formValue)
  ) {
    return json({ error: 'Unknown or missing form type' }, 400);
  }

  const formType = formValue as FormType;

  const validationError = validateForm(formType, formData);

  if (validationError) {
    return json({ error: validationError }, 400);
  }

  if (!env.EMAIL_API_KEY || !env.EMAIL_FROM || !env.EMAIL_TO) {
    console.error('Email configuration is incomplete.');

    return json({
      error: 'Email service is not configured. Please try again later.',
    }, 503);
  }

  try {
    // Extract optional CV.
    const cvAttachment = await extractCvAttachment(
      formType,
      formData
    );

    const subject =
      `New ${formType} submission - Srichakra Website`;

    const origin = new URL(request.url).origin;

    const htmlBody = buildEmailBody(
      formType,
      formData,
      origin
    );

    // Construct Resend email payload.
    const emailPayload: Record<string, unknown> = {
      from: env.EMAIL_FROM,
      to: [env.EMAIL_TO],
      subject,
      html: htmlBody,
    };

    // Add actual CV attachment when available.
    if (cvAttachment) {
      emailPayload.attachments = [
        {
          filename: cvAttachment.filename,
          content: cvAttachment.content,
          content_type: cvAttachment.contentType,
        },
      ];
    }

    // Send email through Resend.
    const res = await fetch(
      'https://api.resend.com/emails',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.EMAIL_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(emailPayload),
      }
    );

    if (!res.ok) {
      const errText = await res.text();

      console.error(
        'Email send failed:',
        res.status,
        errText
      );

      return json({
        error: 'Failed to send notification. Please try again later.',
      }, 502);
    }

    const result = await res.json() as { id?: string };

    console.log(
      `Email sent successfully. Form: ${formType}, Email ID: ${result.id || 'unknown'}, CV attached: ${!!cvAttachment}`
    );

    return json({
      success: true,
      message: 'Thank you. Your message has been sent.',
    });

  } catch (error) {
    console.error('Form submission error:', error);

    return json({
      error: 'An unexpected error occurred. Please try again later.',
    }, 500);
  }
}

// Cloudflare Worker entry point.
export default {
  async fetch(
    request: Request,
    env: Env
  ): Promise<Response> {
    const url = new URL(request.url);

    // Handle form submissions.
    if (
      url.pathname === '/api/submit' &&
      request.method === 'POST'
    ) {
      return handleFormSubmit(request, env);
    }

    // Serve static website assets.
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
