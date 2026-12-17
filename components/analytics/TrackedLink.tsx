"use client";

import Link from "next/link";
import type { AnchorHTMLAttributes, ReactNode } from "react";

import { trackInteraction } from "@/lib/analytics/events";

type AnalyticsValue = string | number | boolean;
type AnalyticsProperties = Record<string, AnalyticsValue | null | undefined>;

type TrackedLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "onClick"> & {
  href: string;
  eventName: string;
  reloadDocument?: boolean;
  eventProperties?: AnalyticsProperties;
  children: ReactNode;
};

function isExternalHref(href: string) {
  return href.startsWith("http://") || href.startsWith("https://") || href.startsWith("mailto:");
}

export function TrackedLink({
  href,
  eventName,
  eventProperties,
  reloadDocument,
  children,
  rel,
  target,
  ...anchorProps
}: TrackedLinkProps) {
  const handleClick = () => {
    try {
      trackInteraction(eventName, eventProperties);
    } catch {
      // Analytics failures must not interrupt a link.
    }
  };

  const external = isExternalHref(href);
  const nativeAnchor = reloadDocument || external || anchorProps.download !== undefined;

  if (nativeAnchor) {
    const safeTarget = target ?? (external && href.startsWith("http") ? "_blank" : undefined);
    const safeRel = rel ?? (safeTarget === "_blank" ? "noopener noreferrer" : undefined);

    return (
      <a
        {...anchorProps}
        href={href}
        target={safeTarget}
        rel={safeRel}
        onClick={handleClick}
      >
        {children}
      </a>
    );
  }

  return (
    <Link prefetch={false} {...anchorProps} href={href} onClick={handleClick}>
      {children}
    </Link>
  );
}
