import Image from "next/image";

export type TayoBrandVariant = "horizontal" | "dispatch" | "dispatch-compact" | "lockup" | "ticket";

interface TayoBrandProps {
  variant?: TayoBrandVariant;
  className?: string;
}

/**
 * Approved TAYO Executive Transit brand logo component.
 * Uses transparent PNG assets derived from the official emblem artwork
 * (`public/brand/tayo-mark.png` and `public/brand/tayo-lockup.png`).
 */
export function TayoBrand({ variant = "horizontal", className = "" }: TayoBrandProps) {
  if (variant === "lockup") {
    return (
      <span className={`inline-flex flex-col items-center ${className}`}>
        <Image
          src="/brand/tayo-lockup.png"
          alt="TAYO Executive Transit"
          width={640}
          height={742}
          priority
          className="h-auto w-[136px] select-none sm:w-[148px]"
        />
      </span>
    );
  }

  if (variant === "dispatch") {
    return (
      <span className={`inline-flex items-center gap-3 ${className}`}>
        <span className="flex h-10 w-11 shrink-0 items-center justify-center rounded-lg bg-paper p-1">
          <Image
            src="/brand/tayo-mark.png"
            alt=""
            width={512}
            height={397}
            priority
            className="h-full w-auto object-contain select-none"
          />
        </span>
        <span className="flex flex-col leading-none">
          <span className="text-lg font-extrabold tracking-[-0.03em] text-white">TAYO</span>
          <span className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9BA1AE]">
            DISPATCH
          </span>
        </span>
      </span>
    );
  }

  if (variant === "dispatch-compact") {
    return (
      <span className={`inline-flex items-center gap-2.5 ${className}`}>
        <span className="flex h-8 w-9 shrink-0 items-center justify-center rounded-md bg-paper p-1">
          <Image
            src="/brand/tayo-mark.png"
            alt=""
            width={512}
            height={397}
            priority
            className="h-full w-auto object-contain select-none"
          />
        </span>
        <span className="text-base font-extrabold tracking-[-0.03em] text-white">TAYO</span>
        <span className="rounded bg-obsidian-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B5BBC8]">
          Dispatch
        </span>
      </span>
    );
  }

  if (variant === "ticket") {
    return (
      <span className={`inline-flex items-center gap-2 ${className}`}>
        <Image
          src="/brand/tayo-mark.png"
          alt="TAYO"
          width={512}
          height={397}
          priority
          unoptimized
          className="h-6 w-auto shrink-0 object-contain select-none"
        />
        <span className="text-sm font-extrabold tracking-[-0.03em] text-ink">TAYO</span>
      </span>
    );
  }

  // Default: "horizontal" for passenger navbar (compact 30px emblem beside crisp wordmark)
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Image
        src="/brand/tayo-mark.png"
        alt=""
        width={512}
        height={397}
        priority
        className="h-[30px] w-auto shrink-0 object-contain select-none"
      />
      <span className="text-lg font-extrabold tracking-[-0.03em] text-ink">TAYO</span>
    </span>
  );
}
