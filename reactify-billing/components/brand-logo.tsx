import { cn } from "@/lib/utils";

type BrandMarkProps = {
  inverted?: boolean;
  className?: string;
};

export function BrandMark({ inverted = false, className }: BrandMarkProps) {
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-xl shadow-sm",
        inverted
          ? "bg-white text-emerald-800"
          : "bg-gradient-to-br from-emerald-600 to-emerald-800 text-white",
        className,
      )}
    >
      <svg
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="size-6"
      >
        <path
          d="M9 5.5h10.2L24 10v13.8l-2.4-1.5-2.4 1.5-2.4-1.5-2.4 1.5-2.4-1.5-2.4 1.5V9A3.5 3.5 0 0 1 9 5.5Z"
          fill="currentColor"
          fillOpacity="0.16"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="M19 5.7V10h4.8"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="m12.3 15 2.6 2.7 5.1-5.6"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.3 20.4h4.3"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

type BrandLogoProps = {
  inverted?: boolean;
  className?: string;
  textClassName?: string;
};

export function BrandLogo({
  inverted = false,
  className,
  textClassName,
}: BrandLogoProps) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <BrandMark inverted={inverted} />
      <span
        className={cn(
          "text-base font-semibold leading-tight tracking-tight sm:text-lg",
          inverted ? "text-white" : "text-slate-900",
          textClassName,
        )}
      >
        Digital Billing System
      </span>
    </span>
  );
}
