const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const path = require("node:path");
const dir = ".next/contract";
fs.mkdirSync(dir, { recursive: true });
const out = ts.transpileModule(fs.readFileSync("app/api.ts", "utf8"), {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS,
    esModuleInterop: true,
  },
});
fs.writeFileSync(path.join(dir, "api.cjs"), out.outputText);
fs.copyFileSync("app/fixtures.json", path.join(dir, "fixtures.json"));
const fixtures = require("../backend/fixtures/api.json");
assert.deepEqual(fixtures, require("./app/fixtures.json"));
process.env.NEXT_PUBLIC_API_URL = "https://example.invalid";
const { predict, translate } = require("./.next/contract/api.cjs");
const { signal } = new AbortController();
async function run() {
  const photo = new File(["example"], "photo.png", { type: "image/png" });
  global.fetch = async (url, { body }) => {
    assert.equal(url, "https://example.invalid/api/v1/vision/predict");
    assert.equal(body.get("image").name, photo.name);
    return Response.json(fixtures.vision_reject);
  };
  assert.equal((await predict(photo, "", signal)).culture_id, null);
  global.fetch = async () =>
    Response.json(fixtures.invalid_media.body, { status: 422 });
  await assert.rejects(predict(photo, "", signal), { code: "invalid_media" });
  global.fetch = async (url, { body }) => {
    assert(url.endsWith("/talk/process"));
    assert.equal(body.get("source_language"), "en");
    assert(body.get("audio").size);
    return Response.json(fixtures.translation_failure.body, { status: 503 });
  };
  await assert.rejects(translate(new Blob(["audio"]), "en", signal), {
    transcript: "Good morning.",
  });
  global.fetch = async (url, { body }) => {
    assert(url.endsWith("/talk/translate"));
    assert.deepEqual(JSON.parse(body), {
      text: "Selamat pagi.",
      source_language: "id",
    });
    return Response.json(fixtures.process_id);
  };
  assert.equal(
    (await translate("Selamat pagi.", "id", signal)).translated_text,
    "Good morning.",
  );
  global.fetch = async () => {
    throw new TypeError("offline");
  };
  await assert.rejects(translate("Hello", "en", signal), /offline/);
  await assert.rejects(predict(photo, "", signal), /offline/);
  console.log("Fixture and fetch checks passed");
}
run();
