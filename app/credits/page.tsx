import type { Metadata } from "next";
import Link from "next/link";
import { assets } from "@/app/lib/assets";

export const metadata: Metadata = { title: "Image & model credits | Ladri Auto Care" };

export default function CreditsPage() {
  return (
    <main className="privacy-page">
      <Link href="/" className="brand"><span>LADRI</span><small>AUTO CARE</small></Link>
      <p className="eyebrow">LADRI AUTO CARE / CREDITS</p>
      <h1>Image &amp; model credits</h1>
      {assets.length === 0 ? (
        <p>No third-party photographs or 3D models are published on this site yet.</p>
      ) : (
        <ul>
          {assets.map((asset) => (
            <li key={asset.id}>
              <a href={asset.sourceUrl}>{asset.title}</a> by {asset.creator}. {asset.license}.
              {asset.modifications ? ` Changes: ${asset.modifications}.` : ""}
            </li>
          ))}
        </ul>
      )}
      <p>Vehicle brands shown belong to their owners. Their appearance does not imply endorsement.</p>
      <Link href="/">← Back to home</Link>
    </main>
  );
}
