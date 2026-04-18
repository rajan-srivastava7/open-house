import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { leads, users, listings, agentSettings, lenders } from '@/lib/db/schema';
import { eq, inArray, and } from 'drizzle-orm';
import { getAgentId } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { sendCustomEmail } from '@/lib/email-templates/custom';

export async function POST(request) {
  try {
        const agentIdHeader = request.headers.get('x-user-id');
        const agentId = parseInt(agentIdHeader, 10);
        if (!agentId) {
            return new errorResponse('Unauthorized', 401);
        }

    const body = await request.json();
    const { leadIds, subject, message } = body; 

    if (!leadIds || leadIds.length === 0 || !subject || !message) {
      return errorResponse('Missing required fields.', 400);
    }

    const [agentData, settings, preferredLender] = await Promise.all([
      db.query.users.findFirst({
        where: eq(users.id, agentId),
        columns: { firstName: true, lastName: true, email: true, phone: true }
      }),
      db.query.agentSettings.findFirst({
        where: eq(agentSettings.agentId, agentId),
      }),
      db.query.lenders.findFirst({
        where: and(eq(lenders.agentId, agentId), eq(lenders.preferred, true)),
      })
    ]);

    if (!agentData) return errorResponse('Agent not found.', 404);

    const agentObj = {
      name: `${agentData.firstName} ${agentData.lastName}`,
      email: agentData.email,
      phone: agentData.phone || ""
    };

    let lenderObj = null;
    if (preferredLender) {
      lenderObj = {
        name: preferredLender.name,
        email: preferredLender.email,
        phone: preferredLender.phone
      };
    }

    const targetLeads = await db
      .select({
        id: leads.id,
        email: leads.guestEmail,
      })
      .from(leads)
      .innerJoin(listings, eq(leads.listingId, listings.id))
      .where(and(
        inArray(leads.id, leadIds),
        eq(listings.agentId, agentId)
      ));

    if (targetLeads.length === 0) {
      return errorResponse('No valid leads found.', 404);
    }

    const sendPromises = targetLeads.map(lead => {
      return sendCustomEmail({
        toEmail: lead.email,
        subject: subject,
        messageBody: message, 
        agent: agentObj,
        lender: lenderObj
      });
    });

    await Promise.allSettled(sendPromises);

    return successResponse(`Emails sent to ${targetLeads.length} lead(s).`, { count: targetLeads.length });

  } catch (error) {
    console.error('Error sending custom emails:', error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}