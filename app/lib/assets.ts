import manifest from "@/public/assets/manifest.json";

export const slots = ["arrival", "disassembly", "engine", "gearbox", "repair", "completed"] as const;
export type Slot = (typeof slots)[number];

export type Asset = {
  id: string;
  kind: "photo" | "model";
  slots: Slot[];
  file: string;
  category: string;
  title: string;
  alt: string;
  sourceUrl: string;
  creator: string;
  license: string;
  attribution: string;
  format: string;
  location: string;
  modifications?: string;
  evidence?: string;
  /** Models only: degrees to turn the model so it faces the camera correctly. */
  rotationY?: number;
  /** Models only: repaint a named material (only where the licence allows changes). */
  paint?: { material: string; color: string };
  /** Models only: offsets, in fractions of model size, for nodes that exist in the file. */
  explode?: { node: string; offset: [number, number, number] }[];
};

export const assets = manifest.assets as unknown as Asset[];

export const assetsFor = (slot: Slot) => assets.filter((asset) => asset.slots.includes(slot));
