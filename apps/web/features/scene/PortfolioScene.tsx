"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useState, type ReactNode } from "react";
import type { Portfolio, TrainingPath } from "@/lib/api";
import styles from "./scene.module.css";

export type SceneProps = {
  portfolio: Portfolio;
  selectedAppId: string;
  onSelect: (appId: string) => void;
  path: TrainingPath | null;
};

const MapCanvas = dynamic(() => import("./MapCanvas"), {
  ssr: false,
  loading: () => <p className={styles.notice}>Opening portfolio map…</p>,
});

function Unavailable() {
  return <output className={styles.notice}>3D view unavailable. Use the application list below to explore the portfolio.</output>;
}

class MapBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <Unavailable /> : this.props.children; }
}

export function PortfolioScene(props: SceneProps) {
  const [available, setAvailable] = useState<boolean | null>(null);
  const [reduceMotion, setReduceMotion] = useState(true);
  const onLost = useCallback(() => setAvailable(false), []);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(preference.matches);
    update();
    preference.addEventListener("change", update);
    // Paint the accessible list before allocating a graphics context.
    const frame = requestAnimationFrame(() => {
      try {
        const probe = document.createElement("canvas").getContext("webgl2");
        setAvailable(Boolean(probe));
        probe?.getExtension("WEBGL_lose_context")?.loseContext();
      } catch {
        setAvailable(false);
      }
    });
    return () => { cancelAnimationFrame(frame); preference.removeEventListener("change", update); };
  }, []);

  return <section className={styles.panel} aria-label="Portfolio map">
    <header className={styles.header}><h2>Portfolio map</h2>
      <span>{props.portfolio.vendors.length} vendors · {props.portfolio.applications.length} applications</span>
    </header>
    <div className={styles.stage}>
      <MapBoundary>
        {available === false ? <Unavailable /> : available === true
          ? <MapCanvas {...props} reduceMotion={reduceMotion} onLost={onLost} />
          : <p className={styles.notice}>Opening portfolio map…</p>}
      </MapBoundary>
    </div>
    <div className={styles.legend}><span><i className={styles.sunKey} /> Vendor</span>
      <span><i className={styles.planetKey} /> Application</span>
      <span><i className={styles.lineKey} /> Dependency</span>
    </div>
  </section>;
}
