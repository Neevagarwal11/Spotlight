import { cn } from "@/lib/utils";
import { Attendee } from "@prisma/client";
import { format } from "date-fns";
import { Clock, Mail } from "lucide-react";
import React from "react";

type Props = {
  customer: Attendee;
  tags: string[];
  className?: string;
};

const UserInfoCard = ({ customer, tags, className }: Props) => {
  const initials =
    customer.name
      ?.split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  const formattedUpdatedAt = customer.updatedAt
    ? format(new Date(customer.updatedAt), "MMM d, yyyy 'at' h:mm a")
    : "N/A";

  return (
    <div
      className={cn(
        "group relative flex w-full max-w-[310px] flex-col gap-3.5 overflow-hidden rounded-2xl border border-border/80 bg-card/90 p-4 text-card-foreground shadow-sm backdrop-blur-xl transition-all duration-200 hover:border-primary/40 hover:shadow-md",
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-primary/10 via-primary/[0.03] to-transparent" />

      <div className="relative flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-primary/15 text-xs font-semibold tracking-wide text-primary shadow-xs">
          {initials}
        </div>

        <div className="min-w-0 flex-1 space-y-0.5">
          <h3 className="truncate text-sm font-semibold tracking-tight text-foreground">
            {customer.name || "Unnamed User"}
          </h3>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Mail className="h-3.5 w-3.5 shrink-0 text-primary/70" />
            <span className="truncate" title={customer.email}>
              {customer.email}
            </span>
          </div>
        </div>
      </div>

      {tags && tags.length > 0 && (
        <div className="relative flex flex-wrap gap-1.5">
          {tags.map((tag, idx) => (
            <span
              key={`${tag}-${idx}`}
              className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary transition-colors group-hover:border-primary/30"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="relative flex items-center justify-between border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Clock className="h-3 w-3 text-muted-foreground/80" />
          <span>Last updated</span>
        </span>
        <span className="font-medium text-foreground/80">
          {formattedUpdatedAt}
        </span>
      </div>
    </div>
  );
};

export default UserInfoCard;
   