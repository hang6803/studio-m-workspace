import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(path, "utf8");
const json = path => JSON.parse(read(path));
const { version } = json("package.json");
assert.match(version, /^\d+\.\d+\.\d+$/);
const lock = json("package-lock.json");
for (const [file, value] of Object.entries({
  "package-lock.json": lock.version,
  "package-lock.json root": lock.packages[""].version,
  "tauri.conf.json": json("src-tauri/tauri.conf.json").version,
  "Cargo.toml": read("src-tauri/Cargo.toml").match(/^version\s*=\s*"([^"]+)"/m)?.[1],
  "app.js": read("src/app.js").match(/^const APP_VER = "([^"]+)"/m)?.[1]
})) assert.equal(value, version, file + " must match package.json");

const tag = "v" + version;
if (process.env.GITHUB_REF_TYPE === "tag") assert.equal(process.env.GITHUB_REF_NAME, tag);
if (process.argv[2]) {
  const manifest = json(process.argv[2]);
  assert.equal(manifest.version.replace(/^v/, ""), version);
  for (const arch of ["darwin-aarch64", "darwin-x86_64"]) {
    const { url, signature } = manifest.platforms[arch];
    assert.ok(url.startsWith("https://github.com/" + process.env.GITHUB_REPOSITORY + "/releases/download/" + tag + "/"));
    assert.ok(signature?.trim(), "Missing updater signature for " + arch);
  }
}
console.log(tag);
