# Local guide setup

The public guide at /local-guide works without paid credentials. It provides editorial suggestions, links to current Maps listings, and an in-page calendar assembled from the publicly published Fort Walton Beach and Destin city iCalendar feeds, Chamber RSS, and Gulfarium's public events API. Coverage is limited to those sources; event listings may change. No tourism site access controls are bypassed.

## Optional live place search
1. In Google Cloud, enable Places API (New), create a server-side key restricted to that API, and configure a suitable quota and billing alerts. Requests, especially hours, phone and reviews, can incur charges. Consult current Google Maps Platform pricing and terms.
2. In the Cloudflare Pages project, add the encrypted secret GOOGLE_PLACES_API_KEY. Do not put the key in the repository or browser code.
3. Set GUIDE_PLACES_ENABLED=true only after setting up Cloudflare WAF rate limiting for /api/local-search and /api/local-place and provider quotas. The in-isolate limiter is best effort, not a hard spending cap. Disable the flag to return to editorial mode.
4. Optionally bind Workers AI as AI in Pages and set GUIDE_AI_ENABLED=true to normalize natural-language queries. This can incur Workers AI usage. Without it, Google Text Search handles the query directly.
5. Test searches for breakfast, pizza, oysters, BBQ and family activities; verify review attribution, hours, links, and quota usage. Provider data is fetched on demand and is not persisted.

The calendar is not a comprehensive regional event feed. Add licensed tourism or organizer feeds for broader coverage beyond the city, Chamber and Gulfarium calendars. The city and Chamber feeds may omit events or dates. Source failures are shown as partial coverage. Organizer links are provided for confirmation and tickets.


## Conversational search
The guide interprets common local topics, area names and supported filters (dogs,
outdoor/indoor, family, open now). Follow-up chips retain the previous topic.
Search explanations and corrections are shown in the interface. The editorial
catalog only returns entries with evidence for requested attributes; it cannot
verify current opening status. Price, travel time and accessibility requests
are flagged as unverified. The event calendar remains a separate date browser.
Live attribute filters use Google Places fields only when the paid provider is
enabled. Missing attributes are not treated as confirmed. The optional Workers AI
normalizer remains off unless explicitly configured; the local intent parser
works without it.


## Published menu evidence
Dish and meal-time searches use guide/menus.js, an editorial index of linked
restaurant menus checked January 1, 2027. It is not a live menu feed. Add entries
only when the specific location's published menu supports the dish or service
window. Breakfast-for-dinner searches require evidence of evening/all-day
breakfast, rather than matching breakfast OR dinner. Menu results do not imply
current stock, opening hours, reviews or quality rankings. For comprehensive
live menu search, connect a licensed menu/web-search data provider; Google
Places alone does not establish specific dishes.
