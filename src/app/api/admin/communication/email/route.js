import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { leads, users } from '@/lib/db/schema'; 
import { eq, inArray } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { sendCustomEmail } from '@/lib/email-templates/custom';

export async function POST(request) {
  try {
    const adminIdHeader = request.headers.get('x-user-id');
    const adminId = parseInt(adminIdHeader, 10);

    if (!adminId || isNaN(adminId)) {
      return errorResponse('Unauthorized: Admin ID missing.', 401);
    }

    const body = await request.json();
    const { 
      recipientIds, 
      recipientType, 
      subject, 
      message 
    } = body; 

    if (!recipientIds || recipientIds.length === 0 || !subject || !message || !recipientType) {
      return errorResponse('Missing required fields.', 400);
    }

    const adminData = await db.query.users.findFirst({
      where: eq(users.id, adminId),
      columns: { firstName: true, lastName: true, email: true, phone: true }
    });

    if (!adminData) return errorResponse('Admin user not found.', 404);

    const senderObj = {
      name: `${adminData.firstName} ${adminData.lastName}`,
      email: adminData.email,
      phone: adminData.phone || ""
    };

    const lenderObj = null;

    let targetEmails = [];

    if (recipientType === 'leads') {
      const targets = await db
        .select({
          email: leads.guestEmail
        })
        .from(leads)
        .where(inArray(leads.id, recipientIds));
      
      targetEmails = targets.map(t => t.email);

    } else if (recipientType === 'agents') {
      const targets = await db
        .select({
          email: users.email
        })
        .from(users)
        .where(inArray(users.id, recipientIds));
        
      targetEmails = targets.map(t => t.email);
    } else {
      return errorResponse('Invalid recipient type. Must be "leads" or "agents".', 400);
    }

    if (targetEmails.length === 0) {
      return errorResponse('No valid recipients found.', 404);
    }

    const sendPromises = targetEmails.map(email => {
      return sendCustomEmail({
        toEmail: email,
        subject: subject,
        messageBody: message, 
        agent: senderObj,
        lender: lenderObj 
      });
    });

    await Promise.allSettled(sendPromises);

    return successResponse(`Emails sent successfully to ${targetEmails.length} recipient(s).`, { count: targetEmails.length });

  } catch (error) {
    console.error('Error sending admin emails:', error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}