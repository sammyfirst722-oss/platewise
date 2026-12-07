import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import { createElement, cloneElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Leaf } from "lucide-react";

await mkdir("public", { recursive: true });
await sharp(".local/hero-original.jpg").resize({ width: 1100, withoutEnlargement: true })
  .webp({ quality: 84 }).toFile("public/meal-photo.webp");

const mark = createElement("svg", { xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 100 100" },
  createElement("rect", { width: 100, height: 100, rx: 24, fill: "#204923" }),
  cloneElement(createElement(Leaf), { x: 23, y: 23, width: 54, height: 54, color: "#ebf7db", strokeWidth: 2.1 }),
);
const bytes = Buffer.from(renderToStaticMarkup(mark));
await Promise.all([
  sharp(bytes).resize(48).png().toFile("public/platewise.png"),
  sharp(bytes).resize(192).png().toFile("public/platewise-192.png"),
  sharp(bytes).resize(512).png().toFile("public/platewise-512.png"),
]);
