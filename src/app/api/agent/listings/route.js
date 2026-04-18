import { db } from '@/lib/db';
import { listings, listingImages } from '@/lib/db/schema';
import { eq, desc, ne, and, or, ilike, asc, SQL, sql } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/response.handle';
import { getAgentId } from '@/lib/auth';
import { getS3Url } from '@/lib/s3-utils';

export async function GET(request) {
    try {
        const agentIdHeader = request.headers.get('x-user-id');
        const agentId = parseInt(agentIdHeader, 10);
        if (!agentId) {
            return errorResponse('Unauthorized: Agent ID missing.', 401);
        }

        const { searchParams } = request.nextUrl;
        const page = parseInt(searchParams.get('page') || '1', 10);
        const status = searchParams.get('status');
        const search = searchParams.get('search') || '';
        const sortBy = searchParams.get('sortBy') || 'createdAt_desc';
        const limit = 10;
        const offset = (page - 1) * limit;

        const conditions = [eq(listings.agentId, agentId)];
        if (status && status !== 'all') {
            conditions.push(eq(listings.status, status));
        } else {
            conditions.push(ne(listings.status, 'open-house'));
        }
        if (search) {
            conditions.push(
                or(
                    ilike(listings.address, `%${search}%`),
                    ilike(listings.mls, `%${search}%`)
                )
            );
        }

        let orderBy;
        switch (sortBy) {
            case 'price_asc':
                orderBy = asc(listings.price);
                break;
            case 'price_desc':
                orderBy = desc(listings.price);
                break;
            case 'address_asc':
                orderBy = asc(listings.address);
                break;
            default:
                orderBy = desc(listings.createdAt);
                break;
        }

        const agentListingsWithImages = await db.query.listings.findMany({
            columns: {
                id: true,
                address: true,
                price: true,
                bedrooms: true,
                baths: true,
                squareFt: true,
                status: true,

            },
            where: and(...conditions),
            orderBy: [orderBy],
            limit: limit,
            offset: offset,
            with: {
                images: {
                    columns: {
                        s3Key: true
                    },
                    orderBy: (listingImages, { asc }) => [asc(listingImages.id)],
                    limit: 1
                }
            }
        });
        const formattedListings = agentListingsWithImages.map((listing) => ({
            ...listing,
            images: listing.images?.map((img) => getS3Url(img.s3Key)) || [],
        }));
        return successResponse("Agent Listings Retrieved", formattedListings);

    } catch (error) {
        console.error('Error fetching listings:', error);
        return errorResponse("Internal server error. Please try again later.");
    }
}