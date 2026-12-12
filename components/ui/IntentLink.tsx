'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

type LinkProps = React.ComponentProps<typeof Link>;

/**
 * A Link that prefetches when the user shows intent (hover, keyboard focus, touch) instead of
 * as soon as it scrolls into view. Every page here renders on the server, so viewport prefetch
 * cost one worker request per visible link on every page load; this keeps the instant feel of
 * prefetching for the link the user is about to open, and skips the rest.
 */
export default function IntentLink({ href, onMouseEnter, onFocus, onTouchStart, prefetch, ...rest }: LinkProps) {
  const router = useRouter();
  const done = React.useRef(false);
  const warm = React.useCallback(() => {
    if (done.current || prefetch === false) return;
    if (typeof href !== 'string' || !href.startsWith('/')) return;
    done.current = true;
    router.prefetch(href);
  }, [href, prefetch, router]);

  return (
    <Link
      {...rest}
      href={href}
      prefetch={false}
      onMouseEnter={(e) => {
        warm();
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        warm();
        onFocus?.(e);
      }}
      onTouchStart={(e) => {
        warm();
        onTouchStart?.(e);
      }}
    />
  );
}
