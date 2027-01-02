# 0005. Email and password beside Google

- Status: accepted
- Date: 2027-01-02
- Deciders: owner (asked for it), Claude (how)

## Context

Google OAuth was the only sign-in. The owner wants a classic one as well, kept simple. The site runs on Workers with a small CPU limit per request, and there is no email service yet, so an address cannot be verified and a password cannot be reset.

## Decision

- The browser stretches the password (PBKDF2, 600,000 rounds, salt from the email). The server stores SHA-256 of a random salt and that result. A slow hash on the server would exceed the CPU limit; a fast one alone would be cheap to crack.
- Password accounts have ids starting with `pw_`. Their email is a name, not proof: no admin rights, no mail.
- No linking with Google. Someone could register another person's email first, and linking would share the real owner's account with them. The same email used both ways gives two accounts.

## Consequences

- The minimum length is only enforced in the form; someone bypassing it weakens only their own account.
- Changing the stretch locks every password account out; a test pins it.
- New accounts are easier to create than with Google, so free monthly limits are easier to get around.
- Once Resend is set up: verify emails, add password reset, then consider linking.
