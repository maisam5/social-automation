AI Social Media Scheduler

An all-in-one, AI-powered social media management and scheduling platform. Connect your LinkedIn, X (Twitter), Instagram, and Facebook accounts, generate engaging content with Google Gemini AI, and publish or schedule posts across all platforms in a single click.

✨ Key Features

Multi-Platform Integration: Seamlessly connect and manage LinkedIn, X (Twitter), Instagram, and Facebook accounts from a single dashboard.

1-Click Cross-Posting & Scheduling: Select multiple platforms at once to publish immediately or schedule posts for later.

AI Content Generation: Powered by Google Gemini AI (@google/genai) to generate engaging captions, hashtags, and post ideas automatically—or write your own manually.

Media Management: Effortless image and media uploads powered by Cloudinary.

Tiered Subscription Billing: Full Stripe integration with automated plan limits and webhooks.

Modern & Responsive UI: Smooth animations with Framer Motion, clean iconography, and instant toast notifications via Sonner.

💳 Stripe subscription

Connected Social Accounts

AI Content Generation

1-Click Multi-Platform Posting


🛠️ Tech Stack

Framework: Next.js 16 & React 19

Authentication: Clerk (@clerk/nextjs)

Database & ORM: Neon (PostgreSQL) & Prisma (@prisma/adapter-neon)

AI Engine: Google GenAI (@google/genai)

Social Media API: Zernio (@zernio/node)

Payments & Billing: Stripe

Media Storage: Cloudinary

Forms & Validation: React Hook Form, Hookform Resolvers & Zod

UI & Animations: Framer Motion, Lucide React, React Simple Icons, Sonner

🚀 Getting Started

1. Clone the repository

git clone https://github.com/maisam5/social-automation.git
cd your-repo-name


2. Install dependencies

npm install
# or
pnpm install


3. Configure Environment Variables

Create a .env file in the root directory and add your credentials:

# Database (Neon PostgreSQL)
DATABASE_URL="your_neon_database_url"

# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="your_clerk_publishable_key"
CLERK_SECRET_KEY="your_clerk_secret_key"

# Google Gemini AI
GEMINI_API_KEY="your_google_genai_api_key"

# Zernio Social API
ZERNIO_API_KEY="your_zernio_api_key"
ZERNIO_WEBHOOK_SECRET

# Cloudinary
CLOUDINARY_CLOUD_NAME="your_cloud_name"
CLOUDINARY_API_KEY="your_cloudinary_api_key"
CLOUDINARY_API_SECRET="your_cloudinary_api_secret"

# Stripe Billing
STRIPE_SECRET_KEY="your_stripe_secret_key"
STRIPE_WEBHOOK_SECRET="your_stripe_webhook_secret"
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="your_stripe_publishable_key"

# App URL
NEXT_PUBLIC_APP_URL="http://localhost:3000"


4. Push Database Schema

npx prisma generate
npx prisma db push


5. Run the Development Server

npm run dev


Open http://localhost:3000 in your browser to see the application in action.