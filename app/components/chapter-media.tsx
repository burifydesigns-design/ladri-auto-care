"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { Component, useState, useSyncExternalStore } from "react";
import { assetsFor, type Slot } from "@/app/lib/assets";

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
  const model = items.find((item) => item.kind === "model");
  const webgl = useSyncExternalStore(noSubscribe, detectWebGL, serverFalse);
  const [selected, setSelected] = useState(0);
  const [modelFailed, setModelFailed] = useState(false);

  // Only the active chapter holds a canvas, so one model at most is in GPU memory.
  const showModel = Boolean(model) && !modelFailed && webgl && !reducedMotion && active;
  const photo = photos[selected] ?? photos[0];
  const shown = showModel ? model : photo;

  // No licensed asset for this chapter: show the plain backdrop, never a stand-in.
  if (items.length === 0) return <div className="chapter-media is-empty" data-slot={slot} />;

  return (
    <div className={active ? "chapter-media is-active" : "chapter-media"} data-slot={slot}>
      {photo && !showModel && (
        <Image key={photo.id} className="media-photo" src={photo.file} alt={photo.alt} fill sizes="100vw" loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : "auto"} />
      )}
      {showModel && model && (
        <ModelBoundary key={model.id} onError={() => setModelFailed(true)}>
          <ModelViewer asset={model} side={side} explode={slot === "disassembly" || slot === "gearbox"} />
        </ModelBoundary>
      )}
      <div className="media-shade" />
      {modelFailed && !photo && <p className="media-status" role="status">The 3D model could not be loaded.</p>}
      {photos.length > 1 && !showModel && (
        <div className="media-gallery" role="group" aria-label="Inspection views">
          {photos.map((item, index) => (
            <button key={item.id} type="button" aria-pressed={item.id === photo?.id} onClick={() => setSelected(index)}>
              {item.title}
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
