import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { listings, leads, agentSettings, users, listingImages } from '@/lib/db/schema';
import { eq, and, desc, ne } from 'drizzle-orm'; 
import { errorResponse, successResponse } from '@/lib/response.handle';
import { sendSoldEmail } from '@/lib/email-templates/follow-up';
import { getS3Url } from '@/lib/s3-utils';

export async function GET(request, { params }) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return errorResponse('Unauthorized: Agent ID missing.', 401);
    }

    const resolvedParams = await params;
    const listingId = parseInt(resolvedParams.id, 10);
    if (isNaN(listingId)) {
      return errorResponse('Invalid listing ID provided.', 400);
    }

    const agentListingWithImages = await db.query.listings.findFirst({
      columns: {
        id: true,
        address: true,
        price: true,
        squareFt: true,
        bedrooms: true,
        baths: true,
        mls: true,
        yearBuilt: true,
        description: true,
        status: true,
        videoUrl: true,
        latitude: true,
        longitude: true,
        openHouseStatus: true,
        openHouseStartTime: true,
        openHouseEndTime: true,
        qrCodeUrl: true, 
      },
      where: and(eq(listings.id, listingId), eq(listings.agentId, agentId), ne(listings.status, 'for-sale')),
      with: {
        images: {
          columns: { s3Key: true }
        },
        leads: true
      }
    });

    if (!agentListingWithImages) {
      return errorResponse('Open House not found or permission denied.', 404);
    }

    const previewLeads = await db
      .select({
        id: leads.id,
        guestName: leads.guestName,
        guestPhone: leads.guestPhone,
        createdAt: leads.createdAt,
      })
      .from(leads)
      .where(eq(leads.listingId, listingId))
      .orderBy(desc(leads.createdAt))
      .limit(2);


    const formattedListing = {
      ...agentListingWithImages,
      images: agentListingWithImages.images?.map((img) => getS3Url(img.s3Key)) || [],
      qrCodeUrl: agentListingWithImages.qrCodeUrl ? getS3Url(agentListingWithImages.qrCodeUrl) : null,
      videoUrl: agentListingWithImages.videoUrl && agentListingWithImages.videoUrl.startsWith("http") ? agentListingWithImages.videoUrl : agentListingWithImages.videoUrl ? getS3Url(agentListingWithImages.videoUrl) : null,
      leads: previewLeads,
    };

    return successResponse("Listing retrieved successfully", formattedListing);

  } catch (error) {
    console.error(`Error fetching listing ${params.id}:`, error);
    return errorResponse("Internal server error.", 500);
  }
}

export async function PATCH(request, { params }) {
  try {
    const agentIdHeader = request.headers.get('x-user-id');
    const agentId = parseInt(agentIdHeader, 10);
    if (!agentId) {
      return errorResponse('Unauthorized: Agent ID missing.', 401);
    }

    const resolvedParams = await params;
    const listingId = parseInt(resolvedParams.id, 10);
    if (isNaN(listingId)) {
      return errorResponse('Invalid listing ID provided.', 400);
    }

    const body = await request.json();
    const { 
      status, 
      openHouseStartTime, 
      openHouseEndTime,
    } = body;

    if (status === 'sold') {
        const [updatedListing] = await db
            .update(listings)
            .set({
                status: 'sold',
                openHouseStatus: 'closed',
                openHouseEndTime: new Date(), 
            })
            .where(and(eq(listings.id, listingId), eq(listings.agentId, agentId)))
            .returning();

        if (!updatedListing) return errorResponse('Listing not found.', 404);

        (async () => {
            try {
                const settings = await db.query.agentSettings.findFirst({
                    where: eq(agentSettings.agentId, agentId),
                    columns: { enableEmailSold: true }
                });

                if (!settings?.enableEmailSold) return;

                const [listingData, agentData, listingLeads] = await Promise.all([
                    db.query.listings.findFirst({
                        where: eq(listings.id, listingId),
                        with: {
                            images: { limit: 1 },
                            preferredLender: true
                        }
                    }),
                    db.query.users.findFirst({
                        where: eq(users.id, agentId),
                        columns: { firstName: true, lastName: true, email: true, phone: true }
                    }),
                    db.select().from(leads).where(eq(leads.listingId, listingId))
                ]);

                if (!listingLeads.length) return;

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

                const listingImageUrl = listingData.images?.[0]?.s3Key ? getS3Url(listingData.images[0].s3Key) : null;

                await Promise.all(listingLeads.map(lead => 
                    sendSoldEmail({
                        toEmail: lead.guestEmail,
                        guestName: lead.guestName,
                        listingAddress: updatedListing.address,
                        listingImage: listingImageUrl,
                        agent: agentObj,
                        lender: lenderObj
                    })
                ));
                console.log(`Sold emails sent to ${listingLeads.length} leads.`);

            } catch (err) {
                console.error("Sold email task failed:", err);
            }
        })();

        return successResponse('Listing marked as sold. Emails sending in background.', updatedListing);
    }

    if (openHouseStartTime || openHouseEndTime) {
        const updateData = {};
        if (openHouseStartTime) updateData.openHouseStartTime = new Date(openHouseStartTime);
        if (openHouseEndTime) updateData.openHouseEndTime = new Date(openHouseEndTime);
        
        const currentListing = await db.query.listings.findFirst({
            where: eq(listings.id, listingId),
            columns: { openHouseStatus: true }
        });
        
        if (currentListing?.openHouseStatus === 'closed') {
            updateData.openHouseStatus = 'inactive';
        }

        const [updatedSchedule] = await db
            .update(listings)
            .set(updateData)
            .where(and(eq(listings.id, listingId), eq(listings.agentId, agentId)))
            .returning();

        return successResponse('Schedule updated successfully', updatedSchedule);
    }

    return errorResponse('No valid update fields provided.', 400);

  } catch (error) {
    console.error(`Error updating open house ${params.id}:`, error);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}