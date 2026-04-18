import sgMail from '@sendgrid/mail';
import { SENDGRID_API_KEY, SENDGRID_FROM_EMAIL } from '../constants'; 
import { generateSignatureBlock } from '@/components/email-templates/signature';

sgMail.setApiKey(SENDGRID_API_KEY);

export async function sendCustomEmail({
  toEmail,
  subject,
  messageBody,
  agent, 
  lender 
}) {
  if (!SENDGRID_FROM_EMAIL) return;

  const signatureBlock = generateSignatureBlock(agent, lender);

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 8px; overflow: hidden; }
        .content { padding: 30px; background-color: #ffffff; }
        .footer { padding: 20px 30px; background-color: #f9fafb; border-top: 1px solid #eee; }
        
        .message-body { white-space: pre-wrap; font-family: inherit; font-size: 16px; color: #333; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="content">
          <div class="message-body">${messageBody}</div>

          ${signatureBlock}
        </div>

        <div class="footer">
           <p style="font-size: 12px; color: #999; margin: 0;">
             Sent securely via OpenHouseBuddy on behalf of ${agent.name}.
           </p>
        </div>
      </div>
    </body>
    </html>
  `;

  const msg = {
    to: toEmail,
    from: SENDGRID_FROM_EMAIL,
    replyTo: agent.email,
    subject: subject,
    html: html,
  };

  try {
    await sgMail.send(msg);
    return true;
  } catch (error) {
    console.error('SendGrid Custom Email Error:', error);
    return false;
  }
}