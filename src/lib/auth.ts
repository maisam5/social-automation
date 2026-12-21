import { auth, currentUser } from "@clerk/nextjs/server";
import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAiCreditsLimitForPlan } from "@/lib/limits";

const DEMO_USER_EMAIL = "william@studiosolaris.co";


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


  if (process.env.ALLOW_DEMO_FALLBACK === "true") {
    const demoUser = await prisma.user.findUnique({
      where: { email: DEMO_USER_EMAIL },
    });
    if (demoUser) return demoUser;
  }

  return null;
}


export async function requireDbUser(): Promise<User | null> {
  return getCurrentDbUser();
}
