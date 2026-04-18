import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { leads, leadAnswers, listings, agentSettings, users, listingImages } from '@/lib/db/schema';
import { and, eq } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { sendOpenHouseFollowUp } from '@/lib/email-templates/follow-up'; 
import { getS3Url } from '@/lib/s3-utils'; 
import { NEXT_PUBLIC_APP_URL } from '@/lib/constants';

export async function POST (request, { params }) {
  try {
    const resolvedParams = await params;
    const listingId = parseInt(resolvedParams.id, 10);
    if (isNaN(listingId)) {
      return errorResponse('Invalid listing ID.', 400);
    }

    const body = await request.json();
    const {
      guestName,
      guestEmail,
      guestPhone,
      hasAgent,
      answers,
      agentId 
    } = body;

    if (!guestName || !guestEmail || !guestPhone) {
      return errorResponse('Name, email, and phone are required.', 400);
    }

    const { newLeadId } = await db.transaction(async (tx) => {
      const existingLead = await tx
        .select()
        .from(leads)
        .where(and(
          eq(leads.listingId, listingId),
          eq(leads.guestEmail, guestEmail)
        ))
        .limit(1);

      if (existingLead.length > 0) {
        throw new Error('This email has already been registered for this open house.');
      }

      const [newLead] = await tx
        .insert(leads)
        .values({
          listingId,
          guestName,
          guestEmail,
          guestPhone,
          hasAgent,
        })
        .returning({ id: leads.id });

      const newLeadId = newLead.id;

      if (answers && Object.keys(answers).length > 0) {
        const answersToInsert = Object.keys(answers).map(openHouseQuestionIdStr => {
          const openHouseQuestionId = parseInt(openHouseQuestionIdStr, 10);
          const answer = answers[openHouseQuestionIdStr];
          return {
            leadId: newLeadId,
            openHouseQuestionId: openHouseQuestionId,
            answer: answer,
          };
        });
        await tx.insert(leadAnswers).values(answersToInsert);
      }

      return { newLeadId };
    });

    (async () => {
      try {
        const [listingData, settingsData, agentData] = await Promise.all([
          db.query.listings.findFirst({
            where: eq(listings.id, listingId),
            with: {
              images: { limit: 1 },
              preferredLender: true 
            }
          }),
          db.query.agentSettings.findFirst({
            where: eq(agentSettings.agentId, agentId),
          }),
          db.query.users.findFirst({
            where: eq(users.id, agentId),
            columns: { 
              firstName: true, 
              lastName: true, 
              email: true, 
              phone: true } 
          })
        ]);

        if (!listingData || !settingsData || !agentData) return;

        if (settingsData.enableEmailFollowUp && listingData.enableEmailFollowUp) {
          
          const listingImageUrl = listingData.images?.[0]?.s3Key ? getS3Url(listingData.images[0].s3Key) : null;
          const welcomePageUrl = `${NEXT_PUBLIC_APP_URL}/guest/welcome/${newLeadId}`;

          const agentObj = {
            name: `${agentData.firstName} ${agentData.lastName}`,
            email: agentData.email,
            phone: agentData.phone || "" 
          };

          let lenderObj = null;
          if (listingData.preferredLender) {
            lenderObj = {
              name: listingData.preferredLender.name,
              email: listingData.preferredLender.email,
              phone: listingData.preferredLender.phone
            };
          }

          await sendOpenHouseFollowUp({
            toEmail: guestEmail,
            guestName: guestName,
            listingAddress: listingData.address,
            listingImage: listingImageUrl,
            welcomePageUrl: welcomePageUrl,
            agent: agentObj,   
            lender: lenderObj,
          });
        }

      } catch (emailError) {
        console.error("Background email task failed:", emailError);
      }
    })();

    return successResponse('Thank you for signing in!', { leadId: newLeadId });

  } catch (error) {
    console.error(`Error registering lead for listing ${params.id}:`, error);

    if (error.message.includes('already been registered')) {
      return errorResponse(error.message, 409);
    }

    const errorMessage = error.cause?.message || error.message || "Internal server error";
    return errorResponse(errorMessage, 500);
  }
}