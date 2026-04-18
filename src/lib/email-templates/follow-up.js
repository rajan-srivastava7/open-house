import sgMail from '@sendgrid/mail';
import { SENDGRID_API_KEY, SENDGRID_FROM_EMAIL } from '../constants';
import { generateSignatureBlock } from '@/components/email-templates/signature';

sgMail.setApiKey(SENDGRID_API_KEY);

export async function sendOpenHouseFollowUp({
  toEmail,
  guestName,
  listingAddress,
  listingImage,
  welcomePageUrl,
  agent, 
  lender, 
}) {
  if (!SENDGRID_FROM_EMAIL) {
    console.warn("SendGrid Config Missing");
    return;
  }

  const subject = `Thanks for stopping by today!`;
  const signatureBlock = generateSignatureBlock(agent, lender);

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 8px; overflow: hidden; }
        .hero { width: 100%; height: 250px; object-fit: cover; background-color: #f3f4f6; }
        .content { padding: 30px; background-color: #ffffff; }
        .h1 { color: #111; font-size: 24px; margin-bottom: 20px; }
        .button { display: inline-block; padding: 12px 24px; background-color: #facc15; color: #000; text-decoration: none; font-weight: bold; border-radius: 5px; margin-top: 20px; }
        .footer { padding: 20px 30px; background-color: #f9fafb; border-top: 1px solid #eee; }
      </style>
    </head>
    <body>
      <div class="container">
        ${listingImage ? `<img src="${listingImage}" alt="${listingAddress}" class="hero" />` : ''}
        
        <div class="content">
          <h1 class="h1">Hi ${guestName},</h1>
          <p>Thank you for stopping by the open house at <strong>${listingAddress}</strong> today. It was a pleasure meeting you!</p>
          
          <p>I've put together a personalized page for you with more details about the property, neighborhood insights, and financing options.</p>
          
          <center>
            <a href="${welcomePageUrl}" class="button">View Property Details</a>
          </center>
          
          <p style="margin-top: 30px;">If you have any questions or would like to schedule a private viewing, please don't hesitate to reach out.</p>
          
          <p>Best regards,<br/><strong>${agent.name}</strong></p>

          ${signatureBlock}
        </div>

        <div class="footer">
           <p style="font-size: 12px; color: #999; margin: 0;">
             You received this email because you signed in at an open house hosted by ${agent.name}.
           </p>
        </div>
      </div>
    </body>
    </html>
  `;

  const msg = {
    to: toEmail,
    from: SENDGRID_FROM_EMAIL, 
    subject: subject,
    html: html,
    replyTo: agent.email, 
  };

  try {
    await sgMail.send(msg);
    console.log(`Follow-up email sent to ${toEmail}`);
  } catch (error) {
    console.error('SendGrid Error:', error);
  }
}

export async function sendPriceDropEmail({
  toEmail,
  guestName,
  listingAddress,
  listingImage,
  oldPrice,
  newPrice,
  listingUrl,
  agent,
  lender,
}) {
  if (!SENDGRID_FROM_EMAIL) return;

  const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const formattedOld = formatter.format(oldPrice);
  const formattedNew = formatter.format(newPrice);

  const subject = `Price Drop Alert: ${listingAddress}`;
  const signatureBlock = generateSignatureBlock(agent, lender);

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 8px; overflow: hidden; }
        .hero { width: 100%; height: 250px; object-fit: cover; background-color: #f3f4f6; }
        .content { padding: 30px; background-color: #ffffff; }
        .price-box { background-color: #fefce8; border: 1px solid #fde047; padding: 15px; border-radius: 8px; text-align: center; margin: 20px 0; }
        .old-price { text-decoration: line-through; color: #999; font-size: 16px; }
        .new-price { color: #e11d48; font-size: 28px; font-weight: bold; margin-left: 10px; }
        .button { display: inline-block; padding: 12px 24px; background-color: #facc15; color: #000; text-decoration: none; font-weight: bold; border-radius: 5px; margin-top: 10px; }
        .footer { padding: 20px 30px; background-color: #f9fafb; border-top: 1px solid #eee; }
      </style>
    </head>
    <body>
      <div class="container">
        ${listingImage ? `<img src="${listingImage}" alt="${listingAddress}" class="hero" />` : ''}
        
        <div class="content">
          <h2>Price Improvement! 📉</h2>
          <p>Hi ${guestName},</p>
          <p>You previously visited the open house at <strong>${listingAddress}</strong>. I wanted to be the first to let you know that we have just adjusted the price.</p>
          
          <div class="price-box">
            <div>
              <span class="old-price">${formattedOld}</span>
              <span class="new-price">${formattedNew}</span>
            </div>
            <p style="margin: 5px 0 0 0; font-size: 14px; color: #666;">A great opportunity to take another look!</p>
          </div>
          
          <center>
            <a href="${listingUrl}" class="button">View Updated Listing</a>
          </center>
          
          <p style="margin-top: 30px;">If you'd like to schedule a private showing to see the property again, simply reply to this email.</p>
          
          <p>Best regards,<br/><strong>${agent.name}</strong></p>

          ${signatureBlock}
        </div>

        <div class="footer">
           <p style="font-size: 12px; color: #999; margin: 0;">
             You received this email because you signed in at an open house hosted by ${agent.name}.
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
  } catch (error) {
    console.error('SendGrid Price Drop Error:', error);
  }
}

export async function sendSoldEmail({
  toEmail,
  guestName,
  listingAddress,
  listingImage,
  agent,  
  lender, 
}) {
  if (!SENDGRID_FROM_EMAIL) return;

  const subject = `Property Sold: ${listingAddress}`;
  const signatureBlock = generateSignatureBlock(agent, lender);

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 8px; overflow: hidden; }
        .hero { width: 100%; height: 250px; object-fit: cover; background-color: #f3f4f6; }
        .content { padding: 30px; background-color: #ffffff; }
        .badge { display: inline-block; background-color: #ef4444; color: white; padding: 5px 10px; border-radius: 4px; font-weight: bold; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 15px; }
        .footer { padding: 20px 30px; background-color: #f9fafb; border-top: 1px solid #eee; }
      </style>
    </head>
    <body>
      <div class="container">
        ${listingImage ? `<img src="${listingImage}" alt="${listingAddress}" class="hero" />` : ''}
        
        <div class="content">
          <span class="badge">Just Sold</span>
          <h2>${listingAddress} is Officially Sold! 🏠</h2>
          <p>Hi ${guestName},</p>
          <p>I wanted to let you know that the property at <strong>${listingAddress}</strong>, which you previously visited, has officially been sold.</p>
          
          <p>The real estate market moves fast! If you are still looking for your dream home, I have several other listings that match similar criteria coming up soon.</p>
          
          <p style="margin-top: 20px;">Let's connect so I can help you find the perfect home before it's gone.</p>
          
          <p>Best regards,<br/><strong>${agent.name}</strong></p>

          <!-- New Signature Block -->
          ${signatureBlock}
        </div>

        <div class="footer">
           <p style="font-size: 12px; color: #999; margin: 0;">
             You received this email because you signed in at an open house hosted by ${agent.name}.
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
  } catch (error) {
    console.error('SendGrid Sold Email Error:', error);
  }
}

export async function sendSequenceEmail({
  toEmail,
  guestName,
  agentName,
  agentEmail,
  agentSignature,
  lenderSignature,
  subject,
  bodyText,
  ctaText
}) {
  if (!SENDGRID_API_KEY) return;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 8px; overflow: hidden; }
        .content { padding: 30px; background-color: #ffffff; }
        .footer { padding: 20px 30px; background-color: #f9fafb; border-top: 1px solid #eee; }
        .cta { font-weight: bold; margin-top: 20px; display: block; color: #d97706; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="content">
          <p>Hi ${guestName},</p>
          <p>${bodyText}</p>
          
          ${ctaText ? `<span class="cta">${ctaText}</span>` : ''}
          
          <p style="margin-top: 30px;">Best regards,<br/><strong>${agentName}</strong></p>
        </div>

        <div class="footer">
           <div style="display: flex; align-items: center; gap: 20px;">
              ${agentSignature ? `<div><img src="${agentSignature}" alt="Agent Signature" style="max-height: 60px;" /></div>` : ''}
              ${lenderSignature ? `<div><img src="${lenderSignature}" alt="Lender Signature" style="max-height: 60px; border-left: 1px solid #ddd; padding-left: 20px;" /></div>` : ''}
           </div>
        </div>
      </div>
    </body>
    </html>
  `;

  const msg = {
    to: toEmail,
    from: SENDGRID_FROM_EMAIL, 
    replyTo: agentEmail, 
    subject: subject,
    html: html,
  };

  try {
    await sgMail.send(msg);
    return true;
  } catch (error) {
    console.error('SendGrid Sequence Error:', error);
    return false;
  }
}