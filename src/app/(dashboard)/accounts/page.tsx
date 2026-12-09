"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircleIcon,
  CreditCardIcon,
  Loader2Icon,
  PlusIcon,
  SparklesIcon,
} from "lucide-react";
import { toast } from "sonner";
import AccountsList from "@/components/AccountsList";
import PlatformpickerModal from "@/components/PlatformpickerModal";
import { PLATFORMS } from "@/assets/assets";
import type { PlatformId, SocialAccount } from "@/types/social";

interface ZernioAccountRow {
  id: string;
  _id?: string;
  userId: string;
  platform: PlatformId;
  zernioAccountId: string;
  username: string;
  displayName: string;
  status: "connected" | "disconnected";
  createdAt: string;
}

interface BillingStatus {
  plan: "STARTER" | "PRO_STUDIO" | "AGENCY";
  planLabel: string;
  maxConnectedAccounts: number | null;
  hasActiveSubscription: boolean;
  hasBillingAccount: boolean;
}

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [billing, setBilling] = useState<BillingStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState<PlatformId | null>(null);
  const [billingLoading, setBillingLoading] = useState<string | null>(null);
  const [showPlatformPicker, setShowPlatformPicker] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAccountsAndBilling = useCallback(
    async (sync = false, sessionId?: string | null) => {
      try {
        const accountsUrl = sync
          ? "/api/social/accounts?sync=true"
          : "/api/social/accounts";
        const billingUrl = sessionId
          ? `/api/billing/status?sync=true&session_id=${encodeURIComponent(
              sessionId
            )}`
          : "/api/billing/status";

        const [accountsRes, billingRes] = await Promise.all([
          fetch(accountsUrl, { cache: "no-store" }),
          fetch(billingUrl, { cache: "no-store" }),
        ]);

      if (!accountsRes.ok) {
        const body = (await accountsRes.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(body.error ?? "Failed to load accounts");
      }

      const json = (await accountsRes.json()) as {
        accounts?: ZernioAccountRow[];
      };
      const mapped: SocialAccount[] = (json.accounts ?? []).map((acc) => ({
        _id: acc.id,
        zernioAccountId: acc.zernioAccountId,
        handle: acc.username,
        displayName: acc.displayName,
        platform: acc.platform,
        followers: "—",
        status: acc.status,
        createdAt: acc.createdAt,
        updatedAt: acc.createdAt,
        user: acc.userId,
      }));
      setAccounts(mapped);

      if (billingRes.ok) {
        const billingJson = (await billingRes.json()) as BillingStatus;
        setBilling(billingJson);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load accounts"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let shouldSync = false;
    let checkoutSessionId: string | null = null;
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const connected = params.get("socialConnected");
      const socialError = params.get("socialError");
      const billingStatus = params.get("billing");
      checkoutSessionId = params.get("session_id");

      if (connected) {
        shouldSync = true;
        toast.success(`Connected your ${connected} account.`);
        params.delete("socialConnected");
      } else if (socialError) {
        toast.error(socialError);
        params.delete("socialError");
      }

      if (billingStatus === "success") {
        toast.success("Subscription activated! Your plan limits are updated.");
        params.delete("billing");
        params.delete("plan");
        params.delete("session_id");
      } else if (billingStatus === "canceled") {
        toast.info("Checkout was canceled.");
        params.delete("billing");
      }

      const nextUrl = `${window.location.pathname}${
        params.toString() ? `?${params.toString()}` : ""
      }`;
      window.history.replaceState({}, "", nextUrl);
    }
    const timer = window.setTimeout(() => {
      void loadAccountsAndBilling(shouldSync, checkoutSessionId);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAccountsAndBilling]);

  const handleConnect = async (platformId: PlatformId) => {
    setConnecting(platformId);
    setError(null);
    try {
      const res = await fetch(
        `/api/social/connect/${platformId}?returnTo=/accounts&format=json`,
        {
          headers: { Accept: "application/json" },
        }
      );
      const json = (await res.json().catch(() => ({}))) as {
        authUrl?: string;
        error?: string;
      };
      if (!res.ok || !json.authUrl) {
        throw new Error(json.error ?? "Unable to start OAuth connection");
      }

      window.location.href = json.authUrl;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to connect channel";
      setError(msg);
      toast.error(msg);
      setShowPlatformPicker(false);
      setConnecting(null);
    }
  };

  const handleDisconnect = async (accountId: string) => {
    setError(null);
    try {
      const res = await fetch(`/api/social/accounts/${accountId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? "Failed to disconnect account");
      }
      setAccounts((prev) => prev.filter((a) => a._id !== accountId));
      toast.success("Account disconnected.");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to disconnect account";
      setError(msg);
      toast.error(msg);
    }
  };

  const handleUpgrade = async (plan: "plus" | "pro_plus") => {
    setBillingLoading(plan);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, interval: "monthly" }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };
      if (!res.ok || !json.url) {
        throw new Error(json.error ?? "Failed to start Stripe checkout.");
      }
      window.location.href = json.url;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to start checkout."
      );
      setBillingLoading(null);
    }
  };

  const handleManageBilling = async () => {
    setBillingLoading("portal");
    try {
      const res = await fetch("/api/billing/portal", { method: "POST" });
      const json = (await res.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };
      if (!res.ok || !json.url) {
        throw new Error(json.error ?? "Failed to open billing portal.");
      }
      window.location.href = json.url;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to open billing portal."
      );
      setBillingLoading(null);
    }
  };

  const connectedIds = accounts.map((a) => a.platform);
  const maxAccounts = billing?.maxConnectedAccounts ?? 2;

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-heading font-bold text-2xl text-[#2D2A32]">
            Connected Channels
          </h2>
          <p className="text-sm text-[#635E6B] mt-1">
            {accounts.length} of {maxAccounts} connected accounts used on{" "}
            <span className="font-bold text-[#2D2A32]">
              {billing?.planLabel ?? "Starter"}
            </span>{" "}
            plan.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowPlatformPicker(true)}
          disabled={accounts.length >= PLATFORMS.length}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#FF5A5F] hover:bg-[#E0484D] disabled:opacity-50 text-white rounded-full text-sm font-bold shadow-[0_8px_20px_rgba(255,90,95,0.24)] transition-all w-full sm:w-auto cursor-pointer"
        >
          <PlusIcon className="size-4" />
          Connect Account
        </button>
      </div>

      {/* Plan & Billing Strip */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-5 py-4 rounded-2xl bg-[#FFFFFF] border border-[#EFE4DC] shadow-[0_8px_30px_rgb(45,42,50,0.03)]">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-[#FFF8F3] border border-[#EFE4DC] flex items-center justify-center text-[#FF5A5F] shrink-0">
            <CreditCardIcon className="size-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-[#2D2A32]">
              {billing?.planLabel ?? "Starter"} Plan
              <span className="ml-2 text-xs font-semibold text-[#635E6B]">
                ({maxAccounts} accounts max)
              </span>
            </div>
            <div className="text-xs text-[#635E6B]">
              Starter: Free (2 accounts) · Plus: $15/mo (4 accounts) · Pro Plus:
              $30/mo (10 accounts)
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {billing?.plan !== "PRO_STUDIO" && billing?.plan !== "AGENCY" && (
            <button
              type="button"
              disabled={billingLoading !== null}
              onClick={() => handleUpgrade("plus")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[#FF5A5F] hover:bg-[#E0484D] disabled:opacity-60 text-white transition-all cursor-pointer"
            >
              {billingLoading === "plus" ? (
                <Loader2Icon className="size-3.5 animate-spin" />
              ) : (
                <SparklesIcon className="size-3.5" />
              )}
              Upgrade to Plus ($15/mo)
            </button>
          )}

          {billing?.plan !== "AGENCY" && (
            <button
              type="button"
              disabled={billingLoading !== null}
              onClick={() => handleUpgrade("pro_plus")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[#2D2A32] hover:bg-[#3F3B46] disabled:opacity-60 text-white transition-all cursor-pointer"
            >
              {billingLoading === "pro_plus" && (
                <Loader2Icon className="size-3.5 animate-spin" />
              )}
              Pro Plus ($30/mo)
            </button>
          )}

          {billing?.hasBillingAccount && (
            <button
              type="button"
              disabled={billingLoading !== null}
              onClick={handleManageBilling}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[#FFF8F3] hover:bg-[#F3EAE3] border border-[#EFE4DC] text-[#2D2A32] disabled:opacity-60 transition-all cursor-pointer"
            >
              {billingLoading === "portal" && (
                <Loader2Icon className="size-3.5 animate-spin" />
              )}
              Manage Billing
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#FF5A5F]/10 border border-[#FF5A5F]/30 text-xs font-semibold text-[#2D2A32]">
          <AlertCircleIcon className="size-4 text-[#FF5A5F] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Platform Picker Modal */}
      {showPlatformPicker && (
        <PlatformpickerModal
          connectedIds={connectedIds}
          connecting={connecting}
          onClose={() => setShowPlatformPicker(false)}
          onConnect={handleConnect}
        />
      )}

      {/* Connected Accounts List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-pulse">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="h-36 rounded-2xl bg-[#FFFFFF] border border-[#EFE4DC]"
            />
          ))}
        </div>
      ) : (
        <AccountsList
          accounts={accounts}
          onDisconnect={handleDisconnect}
          onOpenConnect={() => setShowPlatformPicker(true)}
        />
      )}
    </div>
  );
}
