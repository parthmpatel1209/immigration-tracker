"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Instagram, RefreshCw } from "lucide-react";
import styles from "./InstagramProfileEmbed.module.css";

const PROFILE_URL = "https://www.instagram.com/immigtrackerca/";
const AUTO_REFRESH_MS = 30 * 60 * 1000;

declare global {
  interface Window {
    instgrm?: { Embeds?: { process: () => void } };
  }
}

export default function InstagramProfileEmbed() {
  const [version, setVersion] = useState(0);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const refreshEmbed = useCallback(() => {
    setVersion((current) => current + 1);
    setLastRefresh(new Date());
  }, []);

  useEffect(() => {
    const processEmbed = () => window.instgrm?.Embeds?.process();
    let script = document.querySelector<HTMLScriptElement>('script[src="https://www.instagram.com/embed.js"]');

    if (!script) {
      script = document.createElement("script");
      script.src = "https://www.instagram.com/embed.js";
      script.async = true;
      script.onload = processEmbed;
      document.body.appendChild(script);
    } else {
      processEmbed();
    }

    const timer = window.setTimeout(processEmbed, 350);
    return () => window.clearTimeout(timer);
  }, [version]);

  useEffect(() => {
    const timer = window.setInterval(refreshEmbed, AUTO_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [refreshEmbed]);

  return (
    <section className={styles.section} aria-labelledby="instagram-profile-title">
      <div className={styles.heading}>
        <div className={styles.headingCopy}>
          <p className={styles.eyebrow}><Instagram size={14} /> From our Instagram</p>
          <h2 id="instagram-profile-title">The latest from our community</h2>
          <p>Recent public posts from @immigtrackerca, embedded directly by Instagram.</p>
        </div>
        <div className={styles.actions}>
          {lastRefresh && <span className={styles.updated}>Refreshed {lastRefresh.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>}
          <button className={styles.refreshButton} onClick={refreshEmbed} aria-label="Refresh Instagram profile embed">
            <RefreshCw size={15} /> <span>Refresh</span>
          </button>
          <a className={styles.profileLink} href={PROFILE_URL} target="_blank" rel="noreferrer">
            Open Instagram <ArrowUpRight size={15} />
          </a>
        </div>
      </div>

      <div className={styles.embedFrame}>
        <div className={styles.embed} key={version}>
          <blockquote
            className="instagram-media"
            data-instgrm-permalink={PROFILE_URL}
            data-instgrm-version="14"
            data-instgrm-captioned
          >
            <a href={PROFILE_URL} target="_blank" rel="noreferrer">View @immigtrackerca on Instagram</a>
          </blockquote>
        </div>
        <p className={styles.note}>Instagram controls which posts appear and how they display. The profile must be public with embeds enabled.</p>
      </div>
    </section>
  );
}
