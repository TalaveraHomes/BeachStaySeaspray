# Free seasonal local guide

The public /local-guide uses a versioned, independently written editorial
snapshot. Search runs locally in Cloudflare Pages Functions and makes no paid
search, AI or Google Places requests. Hosting remains subject to the existing
Cloudflare plan's limits. No API key is needed for this guide.

## Data and provenance

- guide/snapshot.js points to the current immutable dated snapshot in
  guide/snapshots/. Previous snapshots stay in the repository.
- guide/catalog.js and guide/menus.js contain older editorial entries. Their
  dates are shown only where actually recorded. Do not imply every older
  entry was rechecked in the current season.
- Record concise original factual summaries, area, categories, official
  operator/government or destination tourism source URL, and actual check date.
  Record menu items or service windows only where a published menu supports
  them. Do not copy reviews, photos, ratings, or Google Maps listings in bulk.
- Google Maps links can be used for visitors to check directions and reviews;
  Google Maps content is not scraped or persisted. See
  https://developers.google.com/maps/documentation/places/web-service/policies
- Hours, prices, availability, event dates and policies change. Do not claim
  open-now status or current ratings from a static snapshot.

## Quarterly refresh

1. Research public operator menus and local government/tourism pages using
   ordinary web search. Check location, relevant menu evidence and closures.
2. Write a new dated snapshot with original summaries, links and check dates.
   Keep older snapshots in git; update guide/snapshot.js to the new version.
3. Run .github/tests/local-guide.test.mjs and verify example searches in
   production after deployment. Recheck any changed links and avoid unsupported
   claims. No automated Google scraping or paid API calls.
4. Keep the events calendar separate: it uses public organizer feeds and reports
   unavailable sources. Refresh seasonal event descriptions only after dates
   are confirmed by organizers.

The existing optional Google place details endpoint is disabled while
placesEnabled() returns false. Enabling paid integrations requires a separate
decision and a new implementation.
