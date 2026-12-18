import { cn } from "@/lib/utils";

type BrandMarkProps = {
  inverted?: boolean;
  className?: string;
};

export function BrandMark({ inverted = false, className }: BrandMarkProps) {
  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-lg",
        inverted ? "bg-white text-emerald-800" : "bg-emerald-700 text-white",
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="size-5"
      >
        <path
          d="M6.5 3.5h8.2L18 6.8v12.3l-2-1.2-2 1.2-2-1.2-2 1.2-1.9-1.2-1.6 1.2V5.5a2 2 0 0 1 2-2Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M9 8.5h5.5M9 12h6M9 15.5h3.5"
          stroke="currentColor"
          strokeWidth="1.7"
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
    <span className={cn("flex items-center gap-2", className)}>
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
