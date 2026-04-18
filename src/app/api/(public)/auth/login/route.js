import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { lenders, users } from "@/lib/db/schema";
import { verifyPassword, generateToken } from "@/lib/auth";
import { and, eq } from "drizzle-orm";
import { errorResponse, successResponse } from "@/lib/response.handle";
import { getS3Url } from "@/lib/s3-utils";

export async function POST(request) {

  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return errorResponse("Email and password are required", 400);
    }

    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    if (!user) {
      return errorResponse("No user is registered with this email address", 401);
    }

    if (!user.isActive) {
      return errorResponse("Account is deactivated. Please contact support.", 403);
    }

    if (user.password) {
      const isValidPassword = await verifyPassword(password, user.password);
      if (!isValidPassword) {
        return errorResponse("Invalid email or password", 401);
      }
    } else {
      return errorResponse("Please sign in with your social account (e.g., Google)", 401);
    }

    const payload = {
      id: user.id,
      email: user.email,
      role: user.role,
    };

    const token = await generateToken(payload);

    const loggeduser = await db.query.users.findFirst({
      columns: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        parentUserId: true,
        isTeamOwner: true,
        stripeCustomerId: true,
        brokerage: true,
        headshotS3Key: true,
        logoS3Key: true,
        createdAt: true,
      },
      where: eq(users.id, user.id),
      with: {
        agentSettings: true,
        subscription: {
          with: {
            plan: true,
          },
        },
      },
    });


    const formattedUser = {
      ...loggeduser,
      headshotS3Key: loggeduser.headshotS3Key ? getS3Url(loggeduser.headshotS3Key) : null,
      logoS3Key: loggeduser.logoS3Key ? getS3Url(loggeduser.logoS3Key) : null,
    };


    return successResponse(
      "Login successful",
      {
        token,
        user: formattedUser
      }
    );

  } catch (error) {
    console.error("Login error:", error);
    return errorResponse("Internal server error. Please try again later.");
  }
}