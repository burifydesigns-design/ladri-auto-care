"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { Component, useState, useSyncExternalStore } from "react";
import { assetsFor, type Asset, type Slot } from "@/app/lib/assets";

const ModelViewer = dynamic(() => import("./model-viewer"), {
  ssr: false,
  loading: () => <p className="media-status" role="status">Loading 3D model…</p>,
});

let webglCache: boolean | null = null;
function detectWebGL() {
  if (webglCache !== null) return webglCache;
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") || canvas.getContext("webgl");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    webglCache = Boolean(context);
  } catch {
    webglCache = false;
  }
  return webglCache;
}
const noSubscribe = () => () => {};
const serverFalse = () => false;

class ModelBoundary extends Component<{ children: React.ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

type Props = { slot: Slot; active: boolean; first: boolean; reducedMotion: boolean; side: "left" | "right" };

export default function ChapterMedia({ slot, active, first, reducedMotion, side }: Props) {
  const items = assetsFor(slot);
  const photos = items.filter((item) => item.kind === "photo");
  const defaultItem = items.find((item) => item.kind === "model") ?? photos[0];
  const webgl = useSyncExternalStore(noSubscribe, detectWebGL, serverFalse);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modelFailed, setModelFailed] = useState(false);
  const selected = items.find((item) => item.id === selectedId) ?? defaultItem;
  const photoFallback = photos[0];
  const showModel = selected?.kind === "model" && !modelFailed && webgl && !reducedMotion && active;
  const shown = showModel ? selected : selected?.kind === "photo" ? selected : photoFallback;

  // Keep one active WebGL canvas at a time; never substitute procedural geometry.
  if (items.length === 0) return <div className="chapter-media is-empty" data-slot={slot} />;

  return (
    <div className={active ? "chapter-media is-active" : "chapter-media"} data-slot={slot}>
      {shown?.kind === "photo" && (
        <Image key={shown.id} className="media-photo" src={shown.file} alt={shown.alt} fill sizes="100vw" loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : "auto"} />
      )}
      {showModel && selected?.kind === "model" && (
        <ModelBoundary key={selected.id} onError={() => setModelFailed(true)}>
          {/* These acquired GLBs are complete single-mesh assemblies, not exploded subassemblies. */}
          <ModelViewer asset={selected} side={side} explode={false} />
        </ModelBoundary>
      )}
      {modelFailed && <p className="media-status" role="status">3D preview unavailable — showing the photographic reference instead.</p>}
      {selected?.kind === "model" && !showModel && !modelFailed && active && reducedMotion && (
        <p className="media-status" role="status">Reduced motion is enabled — showing the photographic reference.</p>
      )}
      {selected?.kind === "model" && !showModel && !modelFailed && active && !reducedMotion && !webgl && (
        <p className="media-status" role="status">This browser does not support WebGL — showing the photographic reference.</p>
      )}
      {items.length > 1 && (
        <div className="media-gallery" role="group" aria-label="Choose an automotive reference or 3D model">
          {items.map((item: Asset) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === (selected?.id ?? defaultItem?.id)}
              onClick={() => {
                setSelectedId(item.id);
                setModelFailed(false);
              }}
            >
              {item.kind === "model" ? "3D · " : "PHOTO · "}{item.title}
            </button>
          ))}
        </div>
      )}
      {shown && (
        <p className="media-credit">
          <strong>{shown.kind === "model" ? "3D MODEL" : "PHOTOGRAPH"}</strong>
          <a href={shown.sourceUrl} target="_blank" rel="noreferrer">{shown.attribution}</a>
        </p>
      )}
    </div>
  );
}
