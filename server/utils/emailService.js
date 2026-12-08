const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');

const LOGO_PATH = path.join(__dirname, '..', '..', 'public', 'retailmind-logo.png');

function isSmtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
  );
}

function createTransporter() {
  if (!isSmtpConfigured()) {
    throw new Error(
      'SMTP email service is not configured. Please set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS.'
    );
  }

  const port = Number(process.env.SMTP_PORT) || 587;
  const secure =
    String(process.env.SMTP_SECURE || '').toLowerCase() === 'true' || port === 465;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

function buildResetEmailText(otp) {
  return [
    'Hello,',
    '',
    'We received a request to reset your RetailMind AI account password.',
    '',
    'Your verification code is:',
    '',
    otp,
    '',
    'This code expires in 10 minutes.',
    '',
    'If you did not request this password reset, please ignore this email.',
    '',
    'For your security, never share this verification code with anyone.',
    '',
    'Regards,',
    'RetailMind AI Security Team',
  ].join('\n');
}

function buildResetEmailHtml(otp, hasInlineLogo) {
  const logoMarkup = hasInlineLogo
    ? `<img src="cid:retailmind-logo" alt="RetailMind AI" width="44" height="44" style="display:block;border-radius:10px;border:1px solid #27272a;" />`
    : `<div style="width:44px;height:44px;border-radius:10px;background:#ffffff;color:#050508;font-weight:700;font-size:18px;line-height:44px;text-align:center;">RM</div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>RetailMind AI — Password Reset Verification Code</title>
</head>
<body style="margin:0;padding:0;background-color:#050508;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#e4e4e7;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#050508;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#0b0b10;border:1px solid #27272a;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px 20px 32px;border-bottom:1px solid #18181b;">
              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle;padding-right:14px;">
                    ${logoMarkup}
                  </td>
                  <td style="vertical-align:middle;">
                    <div style="font-size:20px;font-weight:700;color:#ffffff;letter-spacing:-0.02em;">RetailMind AI</div>
                    <div style="font-size:12px;color:#a1a1aa;margin-top:2px;">Intelligent Enterprise Retail Platform</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#e4e4e7;">Hello,</p>
              <p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#d4d4d8;">
                We received a request to reset your RetailMind AI account password.
              </p>
              <p style="margin:0 0 12px 0;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:0.12em;color:#a1a1aa;">
                Your verification code is:
              </p>
              <div style="margin:0 0 24px 0;padding:18px 24px;background-color:#050508;border:1px solid #3f3f46;border-radius:12px;text-align:center;">
                <span style="font-family:'Courier New',Courier,monospace;font-size:32px;font-weight:700;letter-spacing:0.32em;color:#ffffff;">${otp}</span>
              </div>
              <p style="margin:0 0 16px 0;font-size:14px;line-height:1.6;color:#f4f4f5;font-weight:600;">
                This code expires in 10 minutes.
              </p>
              <p style="margin:0 0 14px 0;font-size:14px;line-height:1.6;color:#a1a1aa;">
                If you did not request this password reset, please ignore this email.
              </p>
              <p style="margin:0 0 24px 0;font-size:13px;line-height:1.6;color:#a1a1aa;">
                For your security, never share this verification code with anyone.
              </p>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#d4d4d8;">
                Regards,<br />
                <strong style="color:#ffffff;">RetailMind AI Security Team</strong>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:#07070a;border-top:1px solid #18181b;font-size:11px;color:#71717a;text-align:center;">
              Automated security notification from RetailMind AI
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendPasswordResetOtpEmail({ to, otp }) {
  const transporter = createTransporter();
  const hasInlineLogo = fs.existsSync(LOGO_PATH);
  const from = process.env.MAIL_FROM || `RetailMind AI <${process.env.SMTP_USER}>`;

  const attachments = hasInlineLogo
    ? [
        {
          filename: 'retailmind-logo.png',
          path: LOGO_PATH,
          cid: 'retailmind-logo',
        },
      ]
    : [];

  await transporter.sendMail({
    from,
    to,
    subject: 'RetailMind AI — Password Reset Verification Code',
    text: buildResetEmailText(otp),
    html: buildResetEmailHtml(otp, hasInlineLogo),
    attachments,
  });
}

module.exports = {
  isSmtpConfigured,
  sendPasswordResetOtpEmail,
};
