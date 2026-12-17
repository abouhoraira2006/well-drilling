#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const newVersion = process.argv[2]?.replace(/^v/, "");
if (!newVersion || !/^\d+\.\d+\.\d+$/.test(newVersion)) {
  console.error("Usage: node scripts/release.mjs <MAJOR.MINOR.PATCH> (e.g. 0.2.0)");
  process.exit(1);
}

const root = process.cwd();

// 1. Update package.json
const pkgPath = path.join(root, "package.json");
const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
pkg.version = newVersion;
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");

// 2. Update src-tauri/tauri.conf.json
const tauriConfPath = path.join(root, "src-tauri", "tauri.conf.json");
const tauriConf = JSON.parse(fs.readFileSync(tauriConfPath, "utf8"));
tauriConf.version = newVersion;
fs.writeFileSync(tauriConfPath, JSON.stringify(tauriConf, null, 2) + "\n");

// 3. Update src-tauri/Cargo.toml
const cargoPath = path.join(root, "src-tauri", "Cargo.toml");
let cargo = fs.readFileSync(cargoPath, "utf8");
cargo = cargo.replace(/^version\s*=\s*"[^"]+"/m, `version = "${newVersion}"`);
fs.writeFileSync(cargoPath, cargo);

console.log(`Synchronized version to ${newVersion} across:`);
console.log("  - package.json");
console.log("  - src-tauri/tauri.conf.json");
console.log("  - src-tauri/Cargo.toml");
console.log("\nNext steps:");
console.log(`  1. Update meta/CHANGELOG.md with ## [${newVersion}] - ${new Date().toISOString().slice(0, 10)}`);
console.log(`  2. git add -A && git commit -m "chore(release): v${newVersion}"`);
console.log(`  3. git tag v${newVersion} && git push && git push --tags`);
