"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { WebinarWithPresenter } from "@/lib/type";
import { AttendedTypeEnum, CtaTypeEnum } from "@prisma/client";
import { createCheckoutLink } from "@/actions/stripe";
import { changeAttendanceType } from "@/actions/attendace";
import { toast } from "sonner";
import {
  Calendar,
  Check,
  ChevronRight,
  Copy,
  Loader2,
  ShoppingBag,
  Sparkles,
  TicketPercent,
} from "lucide-react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  webinar: WebinarWithPresenter;
  userId: string;
};

const CTADialogBox = ({ open, onOpenChange, webinar, userId }: Props) => {
  const [loading, setLoading] = useState(false);
  const [copiedCoupon, setCopiedCoupon] = useState(false);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);

  const isBookACall = webinar.ctaType === CtaTypeEnum.BOOK_A_CALL;
  const ctaButtonText =
    webinar.ctaLabel?.trim() || (isBookACall ? "Book a Call" : "Buy Now");

  const presenterInitials =
    webinar.presenter?.name
      ?.split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "SP";

  const handleCopyCoupon = async () => {
    if (!webinar.couponCode) return;
    try {
      await navigator.clipboard.writeText(webinar.couponCode);
      setCopiedCoupon(true);
      toast.success("Coupon code copied to clipboard");
      setTimeout(() => setCopiedCoupon(false), 2000);
    } catch {
      toast.error("Could not copy coupon code");
    }
  };

  const handleClick = async () => {
    setLoading(true);
    try {
      if (isBookACall) {
        if (userId) {
          await changeAttendanceType(
            userId,
            webinar.id,
            AttendedTypeEnum.BREAKOUT_ROOM,
          );
        }

        if (webinar.ctaUrl) {
          window.open(webinar.ctaUrl, "_blank", "noopener,noreferrer");
          onOpenChange(false);
          return;
        }

        setBookingConfirmed(true);
        toast.success("Your call request has been confirmed!");
        return;
      }

      if (userId) {
        await changeAttendanceType(
          userId,
          webinar.id,
          AttendedTypeEnum.ADDED_TO_CART,
        );
      }

      if (webinar.priceId && webinar.priceId !== "no-price") {
        const res = await createCheckoutLink(
          webinar.priceId,
          webinar.presenter?.stripeConnectId || null,
          webinar.id,
          userId,
          true,
        );

        if (!res.success || !res.sessionUrl) {
          throw new Error(res.error || "Unable to start checkout");
        }

        window.location.href = res.sessionUrl;
        return;
      }

      if (webinar.ctaUrl) {
        window.open(webinar.ctaUrl, "_blank", "noopener,noreferrer");
        onOpenChange(false);
        return;
      }

      throw new Error("No product or checkout link configured for this webinar");
    } catch (error) {
      console.error("CTA action error:", error);
      toast.error(
        error instanceof Error ? error.message : "Something went wrong",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setBookingConfirmed(false);
      setCopiedCoupon(false);
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden border-border/80 bg-card text-card-foreground shadow-2xl">
        <div className="relative bg-gradient-to-br from-primary/20 via-primary/5 to-transparent px-6 pt-6 pb-5 border-b border-border/60">
          <div className="flex items-center justify-between gap-3 mb-4 pr-6">
            <Badge className="bg-primary/15 text-primary border border-primary/30 hover:bg-primary/20 gap-1.5 px-2.5 py-1 h-auto">
              <Sparkles className="h-3.5 w-3.5" />
              {isBookACall ? "1-on-1 Session" : "Live Special Offer"}
            </Badge>

            {webinar.presenter?.name && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Avatar size="sm">
                  <AvatarImage
                    src={webinar.presenter.profileImage}
                    alt={webinar.presenter.name}
                  />
                  <AvatarFallback>{presenterInitials}</AvatarFallback>
                </Avatar>
                <span className="font-medium text-foreground/90 truncate max-w-[140px]">
                  {webinar.presenter.name}
                </span>
              </div>
            )}
          </div>

          <DialogHeader className="text-left space-y-1.5">
            <DialogTitle className="text-xl font-semibold tracking-tight leading-snug">
              {webinar.title}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
              {webinar.description ||
                (isBookACall
                  ? "Reserve a dedicated 1-on-1 call to discuss your goals and next steps."
                  : "Unlock exclusive access to this offer while the live session is active.")}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="px-6 py-5 space-y-4">
          {webinar.tags && webinar.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {webinar.tags.slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  className="text-xs px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground border border-border/60"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {webinar.couponEnabled && webinar.couponCode && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-primary/40 bg-primary/5 px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <TicketPercent className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                    Promo Code
                  </p>
                  <p className="text-sm font-mono font-semibold text-foreground truncate">
                    {webinar.couponCode}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyCoupon}
                className="shrink-0 gap-1.5 border-primary/30 hover:bg-primary/10 hover:text-primary"
              >
                {copiedCoupon ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-primary" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </Button>
            </div>
          )}

          {bookingConfirmed && isBookACall ? (
            <div className="rounded-xl border border-primary/30 bg-primary/10 p-4 flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="h-4 w-4" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">
                  Spot reserved with {webinar.presenter?.name || "the host"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Your interest has been recorded. Stay in the session for next
                  steps from the presenter.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-border/70 bg-muted/30 p-3.5 flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                {isBookACall ? (
                  <Calendar className="h-4 w-4" />
                ) : (
                  <ShoppingBag className="h-4 w-4" />
                )}
              </div>
              <div className="text-xs text-muted-foreground leading-relaxed">
                {isBookACall
                  ? "Instant scheduling request — your attendance will be prioritized for a live follow-up."
                  : "Secure checkout powered by Stripe. You will return right back to the live stream."}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="mx-0 mb-0 px-6 py-4 bg-muted/30 border-t border-border/60 sm:justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Maybe later
          </Button>
          {bookingConfirmed && isBookACall ? (
            <Button
              type="button"
              onClick={() => onOpenChange(false)}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Done
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleClick}
              disabled={loading}
              className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5 shadow-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  {ctaButtonText}
                  <ChevronRight className="h-4 w-4" />
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CTADialogBox;
