import { clerkMiddleware } from "@clerk/nextjs/server";

const PROTECTED_PATHS = ["/dashboard", "/accounts", "/schedule", "/ai-composer"];

function isProtectedPath(pathname: string) {
  return PROTECTED_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

export default clerkMiddleware(
  async (auth, req) => {
    if (!isProtectedPath(req.nextUrl.pathname)) return;

    const { userId, redirectToSignIn } = await auth();
    if (!userId) {
      return redirectToSignIn({ returnBackUrl: req.url });
    }
  },
  { signInUrl: "/login" }
);

export const config = {
  matcher: [

    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
   
    "/(api|trpc)(.*)",
  ],
};
