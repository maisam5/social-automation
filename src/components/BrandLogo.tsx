import Link from "next/link";

interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  showTag?: boolean;
}

export default function BrandLogo({
  href = "/",
  size = "md",
  showTag = false,
}: BrandLogoProps) {
  const iconSizes = {
    sm: "size-7",
    md: "size-8",
    lg: "size-9",
  };

  const textSizes = {
    sm: "text-lg",
    md: "text-xl",
    lg: "text-2xl",
  };

  const content = (
    <span className="inline-flex items-center gap-2.5 group">
      <span
        className={`${iconSizes[size]} rounded-[11px] bg-[#FF5A5F] flex items-center justify-center shadow-[0_4px_14px_rgba(255,90,95,0.28)] transition-transform duration-200 group-hover:-rotate-3`}
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className="size-full"
          aria-hidden="true"
        >
          <path
            d="M11 14.2C11 12.1 12.7 10.5 14.8 10.5H21.2C23.3 10.5 25 12.1 25 14.2V14.8C25 16.9 23.3 18.5 21.2 18.5H14.8C12.7 18.5 11 20.1 11 22.2V23.5"
            stroke="#FFF8F3"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="23.8" cy="23.8" r="3.6" fill="#FFB400" />
        </svg>
      </span>
      <span className="flex items-center gap-2">
        <span
          className={`${textSizes[size]} font-heading font-bold tracking-tight text-[#2D2A32]`}
        >
          Scheduler
        </span>
        {showTag && (
          <span className="hidden sm:inline-flex items-center px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider rounded-full bg-[#FFB400]/15 text-[#9A6B00] border border-[#FFB400]/30">
            Studio
          </span>
        )}
      </span>
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A5F] rounded-xl">
      {content}
    </Link>
  );
}
