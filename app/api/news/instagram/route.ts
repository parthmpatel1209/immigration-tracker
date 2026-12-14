import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const INSTAGRAM_USERNAME = "immigtrackerca";
const DEFAULT_API_VERSION = "v27.0";
const MEDIA_LIMIT = 24;

interface InstagramMedia {
  id: string;
  caption?: string;
  media_type?: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  media_url?: string;
  permalink?: string;
  thumbnail_url?: string;
  timestamp?: string;
  username?: string;
  children?: { data?: Array<{ media_url?: string; thumbnail_url?: string }> };
}

function safeMessage(body: any): string {
  const error = body?.error;
  if (error?.code === 190) return "The Instagram connection expired. Update the access token to restore the feed.";
  if (error?.code === 10 || error?.code === 200) return "The Instagram app is missing permission to read this account's media.";
  return error?.error_user_msg || error?.message || "Instagram could not be reached. Please try again shortly.";
}

export async function GET(request: Request) {
  const accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!accessToken) {
    return NextResponse.json({
      configured: false,
      username: INSTAGRAM_USERNAME,
      items: [],
      message: "Connect the Instagram professional account to enable automatic posts.",
    });
  }

  const version = process.env.INSTAGRAM_GRAPH_API_VERSION || DEFAULT_API_VERSION;
  const refreshNow = new URL(request.url).searchParams.get("refresh") === "1";
  const fetchOptions: RequestInit & { next?: { revalidate: number } } = refreshNow
    ? { cache: "no-store" }
    : { next: { revalidate: 900 } };

  try {
    const profileUrl = new URL(`https://graph.instagram.com/${version}/me`);
    profileUrl.searchParams.set("fields", "user_id,username");
    profileUrl.searchParams.set("access_token", accessToken);

    const profileResponse = await fetch(profileUrl, fetchOptions);
    const profile = await profileResponse.json();
    if (!profileResponse.ok) {
      return NextResponse.json({ configured: true, username: INSTAGRAM_USERNAME, items: [], message: safeMessage(profile) }, { status: 502 });
    }

    const profileData = Array.isArray(profile.data) ? profile.data[0] : profile.data ?? profile;
    const userId = profileData.user_id || profileData.id;
    if (!userId) {
      return NextResponse.json({ configured: true, username: INSTAGRAM_USERNAME, items: [], message: "Instagram did not return an account ID. Reconnect the professional account." }, { status: 502 });
    }
    if (profileData.username && profileData.username.toLowerCase() !== INSTAGRAM_USERNAME) {
      return NextResponse.json({
        configured: true,
        username: profileData.username,
        items: [],
        message: `The connected account is @${profileData.username}; this feed is configured for @${INSTAGRAM_USERNAME}.`,
      }, { status: 409 });
    }

    const mediaUrl = new URL(`https://graph.instagram.com/${version}/${encodeURIComponent(userId)}/media`);
    mediaUrl.searchParams.set("fields", "id,caption,media_type,media_url,permalink,thumbnail_url,timestamp,username,children{media_url,thumbnail_url}");
    mediaUrl.searchParams.set("limit", String(MEDIA_LIMIT));
    mediaUrl.searchParams.set("access_token", accessToken);

    const mediaResponse = await fetch(mediaUrl, fetchOptions);
    const media = await mediaResponse.json();
    if (!mediaResponse.ok) {
      return NextResponse.json({ configured: true, username: INSTAGRAM_USERNAME, items: [], message: safeMessage(media) }, { status: 502 });
    }

    const items = ((media.data || []) as InstagramMedia[])
      .filter((post): post is InstagramMedia & { permalink: string; timestamp: string } => Boolean(post.permalink && post.timestamp))
      .map((post) => ({
        id: post.id,
        caption: post.caption?.trim() || "",
        mediaType: post.media_type || "IMAGE",
        videoUrl: post.media_type === "VIDEO" ? post.media_url || null : null,
        imageUrl: post.media_type === "VIDEO"
          ? post.thumbnail_url || null
          : post.media_type === "CAROUSEL_ALBUM"
            ? post.children?.data?.[0]?.media_url || post.children?.data?.[0]?.thumbnail_url || post.thumbnail_url || null
            : post.media_url || post.thumbnail_url || null,
        permalink: post.permalink,
        publishedAt: post.timestamp,
        shortcode: post.permalink?.match(/\/(?:reel|p|tv)\/([^/?#]+)/)?.[1] || null,
        username: post.username || profileData.username || INSTAGRAM_USERNAME,
      }))
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

    return NextResponse.json({
      configured: true,
      username: profileData.username || INSTAGRAM_USERNAME,
      items,
      fetchedAt: new Date().toISOString(),
      refreshIntervalSeconds: 900,
    });
  } catch (error) {
    console.error("Instagram feed request failed:", error);
    return NextResponse.json({
      configured: true,
      username: INSTAGRAM_USERNAME,
      items: [],
      message: "Instagram could not be reached. Please try again shortly.",
    }, { status: 502 });
  }
}
