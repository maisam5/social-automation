import { auth, currentUser } from "@clerk/nextjs/server";
import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAiCreditsLimitForPlan } from "@/lib/limits";

const DEMO_USER_EMAIL = "william@studiosolaris.co";

/**
 * Resolves the authenticated Clerk user and syncs/creates their Prisma User record.
 * Falls back to the seeded demo studio user only when ALLOW_DEMO_FALLBACK !== "false"
 * and no Clerk session is present, so the preview workspace works seamlessly out-of-the-box
 * while real Clerk sessions always get their own isolated DB account.
 */
export async function getCurrentDbUser(): Promise<User | null> {
  const { userId } = await auth();

  if (userId) {
    const existingByClerkId = await prisma.user.findUnique({
      where: { clerkId: userId },
    });

    if (existingByClerkId) {
      return existingByClerkId;
    }

    const clerkUser = await currentUser();
    const primaryEmail =
      clerkUser?.emailAddresses.find(
        (e) => e.id === clerkUser.primaryEmailAddressId
      )?.emailAddress ??
      clerkUser?.emailAddresses[0]?.emailAddress ??
      `${userId}@users.scheduler.studio`;

    const fullName =
      [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(" ") ||
      clerkUser?.username ||
      "Studio Creator";

    // Link by email if a user record already exists (e.g. seeded account)
    const existingByEmail = await prisma.user.findUnique({
      where: { email: primaryEmail },
    });

    if (existingByEmail) {
      return prisma.user.update({
        where: { id: existingByEmail.id },
        data: {
          clerkId: userId,
          name: fullName,
          image: clerkUser?.imageUrl ?? existingByEmail.image,
        },
      });
    }

    return prisma.user.create({
      data: {
        clerkId: userId,
        email: primaryEmail,
        name: fullName,
        image: clerkUser?.imageUrl ?? null,
        plan: "STARTER",
        aiCreditsLimit: getAiCreditsLimitForPlan("STARTER"),
      },
    });
  }

  // Optional demo fallback only when explicitly enabled via ALLOW_DEMO_FALLBACK="true"
  if (process.env.ALLOW_DEMO_FALLBACK === "true") {
    const demoUser = await prisma.user.findUnique({
      where: { email: DEMO_USER_EMAIL },
    });
    if (demoUser) return demoUser;
  }

  return null;
}

/**
 * Strict helper for API Route Handlers: returns the DB user or null (caller returns 401).
 */
export async function requireDbUser(): Promise<User | null> {
  return getCurrentDbUser();
}
