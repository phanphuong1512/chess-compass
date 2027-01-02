## Why
On 2027-01-02 SePay's webhook still pointed at a workers.dev subdomain that had been renamed, so a paid order was not applied until the owner did it by hand. The owner wants that buyer told inside the app, not only by email, and thanked for the feedback that exposed it.

## What Changes
- The owner can leave a message for one account. It opens as a dialog the next time that account uses the workspace, until it is closed once, with a button to send more feedback.
- Messages are written to D1 by hand; there is no admin screen for them yet.

## Impact
New table `user_notices` (migration 0017, additive), `/api/auth/me` (one more indexed read), `POST /api/notices`, `NoticeDialog`, account deletion.
