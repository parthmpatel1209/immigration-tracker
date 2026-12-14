# Automatic Instagram feed setup

The News page can read the latest public posts and Reels from `@immigtrackerca` through Meta's supported Instagram API. New Instagram posts do not need a row in the Supabase `news` table. The existing Supabase archive remains below the new feed.

## One-time Meta setup

1. Confirm `@immigtrackerca` is an Instagram **professional** account (Business or Creator).
2. In [Meta for Developers](https://developers.facebook.com/apps/), create or open a **Business** app and add **Instagram API with Instagram Login**.
3. Under **Instagram → API setup with Instagram business login**, add the account and grant the `instagram_business_basic` permission.
4. Generate a **long-lived** Instagram user access token for `@immigtrackerca`. The token belongs to the account owner and must stay private.
5. Add the token to the server environment as `INSTAGRAM_ACCESS_TOKEN` (local `.env.local` and the production deployment's server environment variables). Do not use a `NEXT_PUBLIC_` variable or commit the token.
6. Redeploy the application.

Optional: set `INSTAGRAM_GRAPH_API_VERSION` to a supported version if the Meta app is pinned to a different Graph API version. This integration defaults to `v27.0`.

## Refresh behavior

- The News page checks Instagram when opened and then every 15 minutes while open.
- A **Refresh** button bypasses the server cache for an immediate check.
- The server caches Instagram's response for 15 minutes and requests no more than the latest 24 items.
- Media is displayed in a dedicated **Latest from Instagram** section. The existing manually curated/Supabase stories remain in **News archive** below it. Posts already in the archive are deduplicated by Instagram shortcode.
- Reels play inline when Meta returns a playable video URL. If licensed audio or another Instagram limitation prevents that URL from being returned, the feed uses the Reel thumbnail and opens the original post on Instagram.
- Access tokens generated in Meta's dashboard are long-lived but expire after 60 days. Refresh the token before expiry and update `INSTAGRAM_ACCESS_TOKEN` in the deployment environment; if the token expires or is revoked, the archive continues to work and the Instagram section reports the connection issue.

## Troubleshooting

- **Connect the account once…**: `INSTAGRAM_ACCESS_TOKEN` is missing in the running deployment.
- **Connection expired**: generate/refresh the long-lived token and update the server environment.
- **Missing permission**: reconnect the professional account with `instagram_business_basic` granted.
- If the account is personal/private, convert it to a public Creator or Business account and authorize it in the Meta app.

Meta's supported Instagram Login API is limited to media owned by the authorized professional account. This avoids relying on fragile profile-page scraping. See [Meta's Instagram Login quick start](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started) and [IG Media reference](https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media).
