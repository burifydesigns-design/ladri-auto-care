// Register and check licensed assets.
//   npm run asset:add -- --file ~/photo.jpg --slot arrival --category vehicles/range-rover \
//     --title "..." --alt "..." --creator "..." --source https://... --license "CC BY 4.0"
//   npm run asset:check
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";

const ROOT = process.cwd();
const MANIFEST = path.join(ROOT, "public/assets/manifest.json");
const LICENSES = path.join(ROOT, "public/assets/ASSET-LICENSES.md");
const SLOTS = ["arrival", "disassembly", "engine", "gearbox", "repair", "completed"];
// Anything not listed (including NonCommercial, NoDerivatives and Editorial) is refused.
const ALLOWED = ["CC0 1.0", "Public domain", "CC BY 2.0", "CC BY 2.5", "CC BY 3.0", "CC BY 4.0", "CC BY-SA 2.0", "CC BY-SA 3.0", "CC BY-SA 4.0", "Pexels License", "Unsplash License", "Purchased licence", "Owner supplied"];
const NEEDS_EVIDENCE = ["Purchased licence", "Owner supplied"];
const MAX_MODEL_MB = 15;

const fail = (message) => { console.error(`Error: ${message}`); process.exit(1); };
const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));

function writeLicenses() {
  const rows = manifest.assets.map((a) => [
    `## ${a.id}`, "",
    `- File: \`public${a.file}\``,
    `- Source: ${a.sourceUrl}`,
    `- Creator: ${a.creator}`,
    `- Licence: ${a.license}`,
    `- Attribution shown: ${a.attribution}`,
    `- Changes made: ${a.modifications || "none"}`,
    ...(a.evidence ? [`- Permission evidence: ${a.evidence}`] : []),
    "",
  ].join("\n"));
  const body = rows.length ? rows.join("\n") : "No assets have been downloaded or published yet.\n";
  writeFileSync(LICENSES, `# Asset licences\n\nGenerated from manifest.json by \`npm run asset:add\`. Do not edit by hand.\n\nAccepted licences: ${ALLOWED.join(", ")}.\n\n${body}`);
}

function problems(asset) {
  const found = [];
  for (const key of ["id", "kind", "file", "category", "title", "alt", "sourceUrl", "creator", "license", "attribution", "format", "location"]) {
    if (!asset[key]) found.push(`missing ${key}`);
  }
  if (!asset.slots?.length || asset.slots.some((s) => !SLOTS.includes(s))) found.push("bad slots");
  if (!ALLOWED.includes(asset.license)) found.push(`licence not accepted: ${asset.license}`);
  if (NEEDS_EVIDENCE.includes(asset.license) && !asset.evidence) found.push("missing permission evidence");
  const file = path.join(ROOT, "public", asset.file || "");
  if (!existsSync(file) || !statSync(file).size) found.push("file missing or empty");
  else if (asset.kind === "model") {
    const data = readFileSync(file);
    if (data.toString("ascii", 0, 4) !== "glTF" || data.readUInt32LE(4) !== 2 || data.readUInt32LE(8) !== data.length) {
      found.push("not a complete glTF 2.0 GLB");
    } else {
      const jsonLength = data.readUInt32LE(12);
      if (data.toString("ascii", 16, 20) !== "JSON" || 20 + jsonLength > data.length) {
        found.push("missing or invalid GLB JSON chunk");
      } else {
        try {
          const gltf = JSON.parse(data.toString("utf8", 20, 20 + jsonLength).replace(/[\\u0000\\u0020]+$/g, ""));
          if (gltf.asset?.version !== "2.0" || !gltf.scenes?.length || !gltf.nodes?.length || !gltf.meshes?.length) {
            found.push("GLB must contain a glTF 2.0 scene, nodes, and meshes");
          }
        } catch {
          found.push("invalid GLB JSON document");
        }
      }
    }
  }
  return found;
}

async function add() {
  const names = ["file", "slot", "category", "title", "alt", "creator", "source", "license", "evidence", "modifications", "id"];
  const { values: v } = parseArgs({ args: process.argv.slice(3), options: Object.fromEntries(names.map((n) => [n, { type: "string" }])) });
  for (const name of ["file", "slot", "category", "title", "alt", "creator", "source", "license"]) {
    if (!v[name]) fail(`--${name} is required`);
  }
  const slots = v.slot.split(",");
  if (slots.some((s) => !SLOTS.includes(s))) fail(`--slot must be one of ${SLOTS.join(", ")}`);
  if (!ALLOWED.includes(v.license)) fail(`licence "${v.license}" is not accepted. Use one of: ${ALLOWED.join(", ")}`);
  if (NEEDS_EVIDENCE.includes(v.license) && !v.evidence) fail("--evidence is required (receipt or written permission reference)");
  if (!/^https:\/\//.test(v.source) && v.license !== "Owner supplied") fail("--source must be an https URL");
  if (!/^[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(v.category)) fail("--category must look like vehicles/range-rover");
  if (!existsSync(v.file)) fail(`no file at ${v.file}`);

  const id = v.id || v.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (manifest.assets.some((a) => a.id === id)) fail(`id "${id}" already exists`);
  const isModel = v.file.toLowerCase().endsWith(".glb");
  const file = `/assets/${v.category}/${id}.${isModel ? "glb" : "webp"}`;
  const target = path.join(ROOT, "public", file);
  if (isModel && statSync(v.file).size > MAX_MODEL_MB * 1024 * 1024) {
    fail(`model is over ${MAX_MODEL_MB} MB. Simplify and compress it first (see public/assets/README.md)`);
  }
  mkdirSync(path.dirname(target), { recursive: true });
  let modifications = v.modifications;
  if (isModel) copyFileSync(v.file, target);
  else {
    await sharp(v.file).rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toFile(target);
    modifications = [modifications, "resized and converted to WebP"].filter(Boolean).join("; ");
  }
  const asset = {
    id, kind: isModel ? "model" : "photo", slots, file, category: v.category, title: v.title, alt: v.alt,
    sourceUrl: v.source, creator: v.creator, license: v.license,
    attribution: `${v.title} / ${v.creator} / ${v.license}`,
    format: isModel ? "GLB" : "WebP", location: slots.map((s) => `home: ${s} chapter`).join(", "),
    ...(modifications ? { modifications } : {}), ...(v.evidence ? { evidence: v.evidence } : {}),
  };
  const found = problems(asset);
  if (found.length) fail(found.join("; "));
  manifest.assets.push(asset);
  writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  writeLicenses();
  console.log(`Added ${id} -> public${file}`);
}

function check() {
  const bad = manifest.assets.flatMap((a) => problems(a).map((p) => `${a.id}: ${p}`));
  if (bad.length) fail(`\n${bad.join("\n")}`);
  const empty = SLOTS.filter((s) => !manifest.assets.some((a) => a.slots.includes(s)));
  console.log(`${manifest.assets.length} asset(s) valid. Chapters without an asset: ${empty.join(", ") || "none"}`);
  if (process.argv.includes("--require-all") && empty.length) process.exit(1);
}

if (process.argv[2] === "add") await add();
else if (process.argv[2] === "check") check();
else if (process.argv[2] === "docs") writeLicenses();
else fail("use: add | check | docs");
