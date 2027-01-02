## Why
Google was the only way in. The owner asked for a simple classic sign-in and registration (2027-01-02) for people who do not want to use Google.

## What Changes
- `/login`: Google first, then email and password, for signing in or creating an account (display name, email, password).
- Every sign-in button leads to it or has a "Use email and password" link.
- Password accounts never get admin rights or reminder emails, because nobody checks their email.

## Out of scope
Email verification and password reset need an email service (Resend has no key yet). Linking a password account with a Google account of the same email. Changing a password.

## Impact
Migration 0016 (additive), `/api/auth/password`, `lib/auth/password.ts`, `lib/db/passwordRepository.ts`, `isAdminUser`, rate-limit binding `AUTH_LIMITER`, ADR 0005.
