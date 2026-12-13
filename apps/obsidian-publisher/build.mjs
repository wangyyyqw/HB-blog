import { build } from "esbuild";
import { copyFile, mkdir, readdir, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";

if (process.argv.includes("--test")) {
  const tests = (await readdir("tests")).filter((name) =>
    name.endsWith(".test.mjs"),
  );
  await rm("dist/tests", { recursive: true, force: true });
  await build({
    entryPoints: tests.map((name) => "tests/" + name),
    bundle: true,
    platform: "node",
    format: "esm",
    outExtension: { ".js": ".mjs" },
    outdir: "dist/tests",
    packages: "external",
  });
} else {
  const dir = "dist/hb-blog-publisher";
  await mkdir(dir, { recursive: true });
  await build({
    entryPoints: ["src/main.ts"],
    bundle: true,
    platform: "browser",
    format: "cjs",
    target: "es2022",
    external: ["obsidian"],
    minify: true,
    legalComments: "inline",
    outfile: dir + "/main.js",
  });
  for (const file of ["styles.css", "manifest.json"])
    await copyFile(file, dir + "/" + file);
  execFileSync(
    "zip",
    [
      "-q",
      "-j",
      "../hb-blog-publisher.zip",
      "manifest.json",
      "main.js",
      "styles.css",
    ],
    { cwd: dir },
  );
}
