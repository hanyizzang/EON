// 사용: node --env-file=.env.local tools/meshy/image-to-3d.mjs <out.glb> <front.png> [side.png back.png top.png]
// 이미지 1장 → Image-to-3D, 2~4장 → Multi-Image-to-3D(첫 장이 정면). 크레딧 소모.
// 텍스처 없이 형태만 받는다(재질은 Blender/웹에서 교체).
import { readFile, writeFile } from "node:fs/promises";
import { extname } from "node:path";

const [out, ...imgs] = process.argv.slice(2);
const key = process.env.MESHY_API_KEY;
if (!out || !imgs.length || imgs.length > 4 || !key) throw new Error("usage: <out.glb> <1~4 images> (MESHY_API_KEY 필요)");

const multi = imgs.length > 1;
const API = `https://api.meshy.ai/openapi/v1/${multi ? "multi-image-to-3d" : "image-to-3d"}`;
const headers = { Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
const dataUri = async (f) =>
  `data:image/${extname(f).slice(1).replace("jpg", "jpeg")};base64,${(await readFile(f)).toString("base64")}`;
const uris = await Promise.all(imgs.map(dataUri));

const res = await fetch(API, {
  method: "POST",
  headers,
  body: JSON.stringify({
    ...(multi ? { image_urls: uris } : { image_url: uris[0] }),
    ai_model: "latest",
    geometry_resolution: "2k",
    should_remesh: false,
    should_texture: false,
    target_formats: ["glb"],
  }),
});
if (!res.ok) throw new Error(`create ${res.status}: ${await res.text()}`);
const { result: id } = await res.json();
console.log("task", id);

for (;;) {
  await new Promise((r) => setTimeout(r, 15_000));
  const t = await (await fetch(`${API}/${id}`, { headers })).json();
  console.log(t.status, t.progress ?? "");
  if (t.status === "SUCCEEDED") {
    const glb = Buffer.from(await (await fetch(t.model_urls.glb)).arrayBuffer());
    await writeFile(out, glb);
    console.log("saved", out, glb.length, "credits", t.consumed_credits);
    break;
  }
  if (t.status === "FAILED" || t.status === "CANCELED") throw new Error(JSON.stringify(t.task_error));
}
