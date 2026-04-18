import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { agentSettings, leads, listingImages, listings, users } from '@/lib/db/schema';
import { eq, and, ne } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { deleteS3File, deleteS3Files, getS3Url } from '@/lib/s3-utils';
import { sendPriceDropEmail } from '@/lib/email-templates/follow-up';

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
        videoUrl: true,
        latitude: true,
        status: true,
        longitude: true,
      },
      where: and(eq(listings.id, listingId), eq(listings.agentId, agentId)),
      with: {
        images: {
          columns: {
            s3Key: true
          }
        }
      }
    });


    if (!agentListingWithImages) {
      return errorResponse('Listing not found or you do not have permission to view it.', 404);
    }

    const formattedListing = {
      ...agentListingWithImages,
      images: agentListingWithImages.images?.map(img => getS3Url(img.s3Key)) || [],
      videoUrl: agentListingWithImages.videoUrl && agentListingWithImages.videoUrl.startsWith("http") ? agentListingWithImages.videoUrl : agentListingWithImages.videoUrl ? getS3Url(agentListingWithImages.videoUrl) : null,
    };

    return successResponse("Listing retrieved successfully", formattedListing);

  } catch (error) {
    console.error(`Error fetching listing ${params.id}:`, error);
    return errorResponse("Internal server error. Please try again later.");
  }
}

export async function DELETE(request, { params }) {
  try {
    const agentIdHeader = request.headers.get("x-user-id");
    const agentId = parseInt(agentIdHeader, 10);

    if (!agentId) {
      return errorResponse("Unauthorized: Agent ID missing.", 401);
    }

    const resolvedParams = await params;
    const listingId = parseInt(resolvedParams.id, 10);
    if (isNaN(listingId)) {
      return errorResponse("Invalid listing ID provided.", 400);
    }

    const [listingData] = await db
      .select({
        id: listings.id,
        agentId: listings.agentId,
        videoUrl: listings.videoUrl,
      })
      .from(listings)
      .where(and(eq(listings.id, listingId), eq(listings.agentId, agentId)))
      .limit(1);

    if (!listingData) {
      return errorResponse("Listing not found or you do not have permission to delete it.", 404);
    }

    const imageRecords = await db
      .select({ s3Key: listingImages.s3Key })
      .from(listingImages)
      .where(eq(listingImages.listingId, listingId));

    const imageS3Keys = imageRecords.map((img) => img.s3Key);

    await db
      .delete(listings)
      .where(and(eq(listings.id, listingId), eq(listings.agentId, agentId)));

    if (imageS3Keys.length > 0) {
      await deleteS3Files(imageS3Keys);
    }

    const videoUrl = listingData.videoUrl;
    if (videoUrl && !videoUrl.startsWith("http")) {
      await deleteS3File(videoUrl);
    }

    return successResponse("Listing deleted successfully.", { deletedId: listingId });
  } catch (error) {
    console.error("Error deleting listing:", error);
    return errorResponse("Internal server error. Please try again later.");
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
    const { price, ...updateFields } = body; 

    const currentListing = await db.query.listings.findFirst({
      where: and(eq(listings.id, listingId), eq(listings.agentId, agentId)),
      columns: { price: true }
    });

    if (!currentListing) 
      return errorResponse('Listing not found or permission denied.', 404);

    const [updatedListing] = await db
      .update(listings)
      .set({
        price, 
        ...updateFields,
        updatedAt: new Date(),
      })
      .where(eq(listings.id, listingId))
      .returning();

    const newPrice = parseInt(price);
    const oldPrice = currentListing.price;

    if (newPrice && oldPrice && newPrice < oldPrice && currentListing.status === 'open-house') {
      (async () => {
        try {
          const settings = await db.query.agentSettings.findFirst({
            where: eq(agentSettings.agentId, agentId),
            columns: { enableEmailPriceDrop: true }
          });

          if (!settings?.enableEmailPriceDrop) return;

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
          const listingUrl = `${process.env.NEXT_PUBLIC_APP_URL}/guest/open-houses/${listingId}`;

          await Promise.all(
            listingLeads.map(lead => 
              sendPriceDropEmail({
                toEmail: lead.guestEmail,
                guestName: lead.guestName,
                listingAddress: updatedListing.address,
                listingImage: listingImageUrl,
                oldPrice: oldPrice,
                newPrice: newPrice,
                listingUrl: listingUrl,
                agent: agentObj,
                lender: lenderObj
              })
            )
          );
          console.log(`Price drop emails sent to ${listingLeads.length} leads.`);

        } catch (emailErr) {
          console.error("Background price drop email task failed:", emailErr);
        }
      })();
    }

    return successResponse('Listing updated successfully', updatedListing);

  } catch (error) {
    console.error(`Error updating listing ${params.id}:`, error);
    if (error.code === '23505') return errorResponse('This MLS number is already in use.', 409);
    return errorResponse(`Internal server error: ${error.message}`, 500);
  }
}