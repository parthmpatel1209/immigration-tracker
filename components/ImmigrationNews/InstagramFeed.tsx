"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, CircleAlert, Clock3, Instagram, LoaderCircle, Play, RefreshCw } from "lucide-react";
import { NewsItem } from "./types";
import styles from "./InstagramFeed.module.css";

interface InstagramPost {
  id: string;
  caption: string;
  mediaType: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  videoUrl: string | null;
  imageUrl: string | null;
  permalink: string;
  publishedAt: string;
  shortcode: string | null;
  username: string;
}

interface FeedResponse {
  configured: boolean;
  username: string;
  items: InstagramPost[];
  fetchedAt?: string;
  message?: string;
}

interface Props {
  archiveItems: NewsItem[];
}

const REFRESH_MS = 15 * 60 * 1000;

function getShortcodeFromUrl(value?: string | null) {
  return value?.match(/\/(?:reel|p|tv)\/([^/?#]+)/i)?.[1] ?? null;
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently posted";
  return new Intl.DateTimeFormat("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Toronto",
    timeZoneName: "short",
  }).format(date);
}

function InstagramPostCard({ post }: { post: InstagramPost }) {
  const [imageFailed, setImageFailed] = useState(false);
  const isVideo = post.mediaType === "VIDEO";
  return (
    <article className={styles.card}>
      {isVideo && post.videoUrl ? (
        <div className={styles.videoFrame}>
          <video className={styles.poster} controls playsInline preload="none" poster={post.imageUrl || undefined} aria-label={`Instagram Reel from @${post.username}`}>
            <source src={post.videoUrl} />
          </video>
          <span className={styles.mediaBadge}><Play size={11} fill="currentColor" />Reel</span>
          <a className={styles.openIcon} href={post.permalink} target="_blank" rel="noreferrer" aria-label="Open Reel on Instagram"><ArrowUpRight size={17} /></a>
        </div>
      ) : (
        <a className={styles.posterLink} href={post.permalink} target="_blank" rel="noreferrer" aria-label={`Open ${isVideo ? "Reel" : "Instagram post"} on Instagram`}>
          {post.imageUrl && !imageFailed ? (
            <img
              src={post.imageUrl}
              alt={post.caption ? post.caption.slice(0, 140) : `Post from @${post.username}`}
              loading="lazy"
              decoding="async"
              className={styles.poster}
              onError={() => setImageFailed(true)}
            />
          ) : (
            <span className={styles.posterFallback}><Instagram size={26} /></span>
          )}
          <span className={styles.mediaBadge}>{isVideo && <Play size={11} fill="currentColor" />}{isVideo ? "Reel" : "Instagram post"}</span>
          <span className={styles.openIcon}><ArrowUpRight size={17} /></span>
        </a>
      )}
      <div className={styles.cardMeta}>
        <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
        <p>{post.caption || `Latest update from @${post.username}`}</p>
        <a className={styles.captionLink} href={post.permalink} target="_blank" rel="noreferrer">
          Watch on Instagram <ArrowUpRight size={13} />
        </a>
      </div>
    </article>
  );
}

export default function InstagramFeed({ archiveItems }: Props) {
  const [feed, setFeed] = useState<FeedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const loadFeed = useCallback(async (force = false) => {
    if (force) setRefreshing(true);
    try {
      const response = await fetch(`/api/news/instagram${force ? "?refresh=1" : ""}`, {
        cache: "no-store",
      });
      const data = (await response.json()) as FeedResponse;
      setFeed(data);
      setLastChecked(new Date());
    } catch {
      setFeed((current) => current ?? {
        configured: true,
        username: "immigtrackerca",
        items: [],
        message: "Instagram could not be reached. Please try again shortly.",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadFeed();
    const timer = window.setInterval(() => void loadFeed(), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [loadFeed]);

  const posts = useMemo(() => {
    const known = new Set<string>();
    for (const item of archiveItems) {
      const shortcode = item.instagram_reel_id || getShortcodeFromUrl(item.instagram_url) || getShortcodeFromUrl(item.url);
      if (shortcode) known.add(shortcode.toLowerCase());
    }
    return (feed?.items || []).filter((post) => !post.shortcode || !known.has(post.shortcode.toLowerCase()));
  }, [archiveItems, feed?.items]);

  const account = feed?.username || "immigtrackerca";

  return (
    <section className={styles.section} aria-labelledby="instagram-feed-title">
      <div className={styles.headingRow}>
        <div className={styles.headingCopy}>
          <p className={styles.eyebrow}><span className={styles.eyebrowLine} />Direct from Instagram</p>
          <h2 id="instagram-feed-title" className={styles.title}>Latest from @{account}</h2>
          <p className={styles.description}>New reels and posts appear here automatically, alongside the news archive below.</p>
        </div>
        <div className={styles.feedActions}>
          <span className={styles.refreshStatus}>
            {lastChecked ? <Check size={13} /> : <Clock3 size={13} />}
            {lastChecked ? `Checked ${lastChecked.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : "Updates every 15 min"}
          </span>
          <button
            className={styles.refreshButton}
            onClick={() => void loadFeed(true)}
            disabled={loading || refreshing}
            aria-label="Refresh Instagram posts"
          >
            {refreshing ? <LoaderCircle size={15} className={styles.spin} /> : <RefreshCw size={15} />}
            <span>{refreshing ? "Refreshing" : "Refresh"}</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className={styles.grid} aria-label="Loading Instagram posts" aria-busy="true">
          {Array.from({ length: 4 }, (_, i) => <div key={i} className={styles.skeleton} />)}
        </div>
      ) : !feed?.configured ? (
        <div className={styles.notice}>
          <span className={styles.noticeIcon}><Instagram size={19} /></span>
          <div className={styles.noticeCopy}>
            <strong>Connect the account once to turn on automatic posts.</strong>
            <span>The existing news archive is still available below.</span>
          </div>
          <a className={styles.profileLink} href={`https://www.instagram.com/${account}/`} target="_blank" rel="noreferrer">
            Visit profile <ArrowUpRight size={15} />
          </a>
        </div>
      ) : feed.message ? (
        <div className={styles.notice} role="status">
          <span className={`${styles.noticeIcon} ${styles.noticeWarning}`}><CircleAlert size={19} /></span>
          <div className={styles.noticeCopy}>
            <strong>Instagram posts are temporarily unavailable.</strong>
            <span>{feed.message}</span>
          </div>
          <a className={styles.profileLink} href={`https://www.instagram.com/${account}/`} target="_blank" rel="noreferrer">
            Visit profile <ArrowUpRight size={15} />
          </a>
        </div>
      ) : posts.length === 0 ? (
        <div className={styles.empty}>You’re all caught up. New posts from @{account} will appear here automatically.</div>
      ) : (
        <div className={styles.grid}>
          {posts.map((post) => <InstagramPostCard key={post.id} post={post} />)}
        </div>
      )}
    </section>
  );
}
