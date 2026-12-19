# 202C booking requests

The guest selects dates on /availability. The form is inline, and guest help remains separate. It rechecks availability when reachable and otherwise flags the request for manual verification. It never reserves the unit or takes payment. No guest contact information is kept in the site database; the rate limiter retains only short-lived keyed client digests. Request emails are plain text, sent only to the two configured and verified owner destinations.

## Release checklist

1. Verify both destinations in Cloudflare Email Service. The sending domain is notify.beachstayseaspray.com, separate from incoming mail on the apex. Do not change apex MX.
2. In the Pages production environment set BOOKING_CF_ACCOUNT (Cloudflare account ID), BOOKING_SENDER (a mailbox name on the verified sending domain), BOOKING_OWNER_1, BOOKING_OWNER_2, and the **encrypted** BOOKING_EMAIL_TOKEN with only Email Sending permission for this account. Use the existing GUESTBOOK_DB and GUESTBOOK_RATE_KEY. Do not put credentials or personal addresses in Git. Leave BOOKING_OPEN unset until ready to test and release.
3. Preview/auxiliary hosts are deliberately disabled. The production API accepts only same-origin requests on the two public domain names. While the form is closed, use a temporary BOOKING_TEST_HASH containing the SHA-256 digest of a random launch key, with the original key in the X-Booking-Launch-Test header to submit one genuine open date interval through the same endpoint. The server substitutes synthetic name/email/phone and tags the email as TEST. Verify both destinations in the Email Sending activity log, then clear the temporary hash and discard the key.
4. Open the form with BOOKING_OPEN=true, deploy, and check the actual /availability page. If verified delivery is not available yet, keep BOOKING_OPEN disabled. No auth or DNS change to the public website is required for rollout.

Local tests: `node --test .github/tests/stay-*.test.mjs`. The tests stub the mail provider and send no external email.
