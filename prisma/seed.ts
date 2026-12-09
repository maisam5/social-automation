import "dotenv/config";
import {
  AccountStatus,
  ActivityType,
  MediaType,
  Plan,
  PostStatus,
  PrismaClient,
  SocialPlatform,
  Tone,
} from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { encryptToken } from "../src/lib/crypto";

const connectionString =
  process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("Missing DATABASE_URL or DATABASE_URL_POOLED in .env");
}

const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding Scheduler Studio database...");

  const now = new Date();
  const daysFromNow = (days: number, hour = 14, minute = 30) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    d.setHours(hour, minute, 0, 0);
    return d;
  };
  const daysAgo = (days: number, hour = 13, minute = 0) => {
    const d = new Date(now);
    d.setDate(d.getDate() - days);
    d.setHours(hour, minute, 0, 0);
    return d;
  };

  // 1. Upsert primary demo user
  const user = await prisma.user.upsert({
    where: { email: "william@studiosolaris.co" },
    update: {
      name: "William Carter",
      plan: Plan.PRO_STUDIO,
      aiCreditsUsed: 18,
      aiCreditsLimit: 250,
      publishingStreak: 14,
      lastPublishedAt: daysAgo(0, 11, 15),
    },
    create: {
      email: "william@studiosolaris.co",
      name: "William Carter",
      plan: Plan.PRO_STUDIO,
      aiCreditsUsed: 18,
      aiCreditsLimit: 250,
      publishingStreak: 14,
      lastPublishedAt: daysAgo(0, 11, 15),
    },
  });

  // 2. Upsert 3 connected social accounts
  const igAccount = await prisma.socialAccount.upsert({
    where: {
      userId_platform: { userId: user.id, platform: SocialPlatform.INSTAGRAM },
    },
    update: {
      handle: "@studio.solaris",
      displayName: "Studio Solaris",
      followersCount: 28400,
      status: AccountStatus.CONNECTED,
    },
    create: {
      userId: user.id,
      platform: SocialPlatform.INSTAGRAM,
      handle: "@studio.solaris",
      displayName: "Studio Solaris",
      followersCount: 28400,
      accessToken: encryptToken("sandbox_ig_access_token"),
      refreshToken: encryptToken("sandbox_ig_refresh_token"),
      tokenExpiresAt: daysFromNow(60),
      status: AccountStatus.CONNECTED,
    },
  });

  const liAccount = await prisma.socialAccount.upsert({
    where: {
      userId_platform: { userId: user.id, platform: SocialPlatform.LINKEDIN },
    },
    update: {
      handle: "Studio Solaris HQ",
      displayName: "Studio Solaris",
      followersCount: 14200,
      status: AccountStatus.CONNECTED,
    },
    create: {
      userId: user.id,
      platform: SocialPlatform.LINKEDIN,
      handle: "Studio Solaris HQ",
      displayName: "Studio Solaris",
      followersCount: 14200,
      accessToken: encryptToken("sandbox_li_access_token"),
      refreshToken: encryptToken("sandbox_li_refresh_token"),
      tokenExpiresAt: daysFromNow(60),
      status: AccountStatus.CONNECTED,
    },
  });

  const xAccount = await prisma.socialAccount.upsert({
    where: {
      userId_platform: { userId: user.id, platform: SocialPlatform.X },
    },
    update: {
      handle: "@studiosolaris",
      displayName: "Studio Solaris",
      followersCount: 19800,
      status: AccountStatus.CONNECTED,
    },
    create: {
      userId: user.id,
      platform: SocialPlatform.X,
      handle: "@studiosolaris",
      displayName: "Studio Solaris",
      followersCount: 19800,
      accessToken: encryptToken("sandbox_x_access_token"),
      refreshToken: encryptToken("sandbox_x_refresh_token"),
      tokenExpiresAt: daysFromNow(60),
      status: AccountStatus.CONNECTED,
    },
  });

  // Clear existing seeded posts/drafts/logs for idempotency on re-seed
  await prisma.post.deleteMany({ where: { userId: user.id } });
  await prisma.aiDraft.deleteMany({ where: { userId: user.id } });
  await prisma.activityLog.deleteMany({ where: { userId: user.id } });

  // 3. Create 6 realistic posts (3 SCHEDULED, 3 PUBLISHED)
  await prisma.post.create({
    data: {
      userId: user.id,
      caption:
        "We just cut our weekly content prep from 6 hours to 35 minutes by batching LinkedIn essays and Instagram carousels in one sitting. Consistency stops feeling heavy when the queue runs itself.\n\n#CreatorWorkflow #SocialAutomation #BuildInPublic",
      mediaType: MediaType.NONE,
      targetPlatforms: [SocialPlatform.LINKEDIN, SocialPlatform.X],
      status: PostStatus.SCHEDULED,
      scheduledFor: daysFromNow(1, 14, 30),
      targets: {
        create: [
          { socialAccountId: liAccount.id },
          { socialAccountId: xAccount.id },
        ],
      },
    },
  });

  await prisma.post.create({
    data: {
      userId: user.id,
      caption:
        "Behind the scenes of our Q4 brand refresh: warm alabaster surfaces, tactile typography, and zero clutter. Swipe through the 4 design principles we used to make every post recognizable in under a second.\n\n#DesignSystems #BrandStrategy #CreativeDirection",
      mediaType: MediaType.NONE,
      targetPlatforms: [SocialPlatform.INSTAGRAM],
      status: PostStatus.SCHEDULED,
      scheduledFor: daysFromNow(2, 16, 0),
      targets: {
        create: [{ socialAccountId: igAccount.id }],
      },
    },
  });

  await prisma.post.create({
    data: {
      userId: user.id,
      caption:
        "Hiring a Founding Product Designer to shape how 14,000+ creators plan their weekly publishing calendar. Remote-friendly, calm culture, high craft.\n\nDrop a note or share with someone who loves clean tools.\n\n#DesignJobs #Hiring #ProductDesign",
      mediaType: MediaType.NONE,
      targetPlatforms: [SocialPlatform.LINKEDIN],
      status: PostStatus.SCHEDULED,
      scheduledFor: daysFromNow(3, 13, 0),
      targets: {
        create: [{ socialAccountId: liAccount.id }],
      },
    },
  });

  await prisma.post.create({
    data: {
      userId: user.id,
      caption:
        "Three metrics that actually matter when growing an organic audience:\n\n1. Saves per impression (signals real utility)\n2. Reply depth within the first 45 minutes\n3. Weekly publishing streak without burnout\n\nEverything else is noise. #ContentStrategy #AudienceGrowth",
      mediaType: MediaType.NONE,
      targetPlatforms: [SocialPlatform.LINKEDIN],
      status: PostStatus.PUBLISHED,
      scheduledFor: daysAgo(1, 14, 0),
      publishedAt: daysAgo(1, 14, 0),
      reachCount: 18420,
      targets: {
        create: [
          {
            socialAccountId: liAccount.id,
            externalPostId: "li-ext-98231",
            publishedAt: daysAgo(1, 14, 0),
          },
        ],
      },
    },
  });

  await prisma.post.create({
    data: {
      userId: user.id,
      caption:
        "Introducing Smart Time Slots: Scheduler now analyzes your past 30 days of audience activity and automatically nudges drafts into your highest-engagement windows.\n\n#ProductLaunch #CreatorTools #SaaS",
      mediaType: MediaType.NONE,
      targetPlatforms: [SocialPlatform.INSTAGRAM, SocialPlatform.X],
      status: PostStatus.PUBLISHED,
      scheduledFor: daysAgo(2, 17, 15),
      publishedAt: daysAgo(2, 17, 15),
      reachCount: 24910,
      targets: {
        create: [
          {
            socialAccountId: igAccount.id,
            externalPostId: "ig-ext-44120",
            publishedAt: daysAgo(2, 17, 15),
          },
          {
            socialAccountId: xAccount.id,
            externalPostId: "x-ext-77109",
            publishedAt: daysAgo(2, 17, 15),
          },
        ],
      },
    },
  });

  await prisma.post.create({
    data: {
      userId: user.id,
      caption:
        "A small habit that doubled our newsletter signups from X: pairing every deep-dive thread with a crisp visual summary card and a single calm CTA at the end. #GrowthPlaybook #Creators",
      mediaType: MediaType.NONE,
      targetPlatforms: [SocialPlatform.X],
      status: PostStatus.PUBLISHED,
      scheduledFor: daysAgo(3, 12, 30),
      publishedAt: daysAgo(3, 12, 30),
      reachCount: 11240,
      targets: {
        create: [
          {
            socialAccountId: xAccount.id,
            externalPostId: "x-ext-55012",
            publishedAt: daysAgo(3, 12, 30),
          },
        ],
      },
    },
  });

  // 4. Create 4 AI Drafts
  await prisma.aiDraft.createMany({
    data: [
      {
        userId: user.id,
        prompt: "Announce our Smart Time Slots release for busy solo founders",
        tone: Tone.CONVERSATIONAL,
        generatedCaption:
          "Stop guessing when your audience is online. Smart Time Slots reads your last 30 days of engagement and automatically queues every draft into your peak publishing windows — so you can write once on Monday and stay present all week.\n\n#CreatorTools #SocialAutomation #BuildInPublic",
        includeVisual: true,
        createdAt: daysAgo(0, 9, 40),
      },
      {
        userId: user.id,
        prompt: "Share 4 design principles from our warm editorial brand refresh",
        tone: Tone.STORYTELLER,
        generatedCaption:
          "Most SaaS dashboards feel like an airplane cockpit at midnight. For our latest refresh, we went the opposite direction: sunlit alabaster surfaces, generous breathing room, and tactile card depth that keeps your focus on the words you are publishing.\n\n#DesignSystems #ProductCraft #BrandRefresh",
        includeVisual: true,
        createdAt: daysAgo(1, 15, 20),
      },
      {
        userId: user.id,
        prompt: "Hiring post for a Founding Product Designer who loves creator tools",
        tone: Tone.PROFESSIONAL,
        generatedCaption:
          "We're looking for a Founding Product Designer who obsesses over typography, micro-interactions, and calm workflows. Join a small, senior team building the publishing studio used by 14,000+ independent creators.\n\n#Hiring #ProductDesign #RemoteJobs",
        includeVisual: false,
        createdAt: daysAgo(2, 13, 15),
      },
      {
        userId: user.id,
        prompt: "Short, punchy Monday reminder about batching social content",
        tone: Tone.WITTY,
        generatedCaption:
          "Hot take: you don't have a consistency problem—you have a Tuesday-afternoon blank-page problem. Batch 4 posts in 30 minutes on Monday morning, let the queue handle distribution, and spend the rest of the week actually talking to replies.\n\n#ContentWorkflow #CreatorEconomy",
        includeVisual: false,
        createdAt: daysAgo(3, 10, 5),
      },
    ],
  });

  // 5. Create 5 Activity Logs
  await prisma.activityLog.createMany({
    data: [
      {
        userId: user.id,
        type: ActivityType.PUBLISHED,
        platform: SocialPlatform.LINKEDIN,
        message: "Published essay on organic audience metrics to LinkedIn",
        createdAt: daysAgo(0, 13, 45),
      },
      {
        userId: user.id,
        type: ActivityType.SCHEDULED,
        platform: SocialPlatform.INSTAGRAM,
        message: "Queued Q4 brand refresh carousel for Instagram",
        createdAt: daysAgo(0, 11, 20),
      },
      {
        userId: user.id,
        type: ActivityType.AI_DRAFT_CREATED,
        platform: SocialPlatform.X,
        message: "Generated AI draft in Conversational tone for Smart Time Slots",
        createdAt: daysAgo(0, 9, 50),
      },
      {
        userId: user.id,
        type: ActivityType.PUBLISHED,
        platform: SocialPlatform.INSTAGRAM,
        message: "Published Smart Time Slots announcement to Instagram & X",
        createdAt: daysAgo(2, 17, 15),
      },
      {
        userId: user.id,
        type: ActivityType.ACCOUNT_CONNECTED,
        platform: SocialPlatform.X,
        message: "Verified OAuth token & synced audience window for @studiosolaris",
        createdAt: daysAgo(3, 14, 2),
      },
    ],
  });

  console.log(
    `Seeded user ${user.email} (${user.plan}) with 3 social accounts, 6 posts, 4 AI drafts, and 5 activity logs.`
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
