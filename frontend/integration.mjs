import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
try {
  const page = await browser.newPage({
    baseURL: "http://127.0.0.1:3100",
    viewport: { width: 320, height: 760 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(60000);
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const posts = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().includes("/api/v1/"))
      posts.push(new URL(r.url()).pathname);
  });
  const fits = async () =>
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  await page.goto("/scan");
  if (process.argv.includes("--unconfigured")) {
    await page.getByText(/Scanner unavailable/).waitFor();
    await fits();
    await page.locator("input[type=file]").setInputFiles("public/home1.png");
    await btn("Analyze Photo").waitFor();
    assert(await btn("Analyze Photo").isDisabled());
    await page.goto("/talk");
    await page.getByText(/Live translation unavailable/).waitFor();
    await page.getByLabel("Message").fill("Hello");
    assert(await btn("Send").isDisabled());
    assert(await btn("Speak English").isDisabled());
    await fits();
    await page.route("**/api/v1/status", (route) => route.abort());
    await btn("Check again").click();
    await page.getByText(/Cannot reach/).waitFor();
    await page.unroute("**/api/v1/status");
    await btn("Check again").click();
    await page.getByText(/Live translation unavailable/).waitFor();
    assert.equal(await page.getByLabel("Message").inputValue(), "Hello");
    assert.deepEqual(posts, []);
    console.log("Unconfigured, disconnect and retry passed");
  } else {
    await page.getByText(/Test server with fixed results/).waitFor();
    await page.locator("input[type=file]").setInputFiles("public/explore1.png");
    await btn("Analyze Photo").waitFor();
    assert.deepEqual(posts, []);
    await btn("Analyze Photo").click();
    await page.waitForURL("**/culture/lawang-sewu");
    await page.locator('a[href*="context"]').click();
    await page.getByText(/Test server with fixed results/).waitFor();
    await btn("Speak English").click();
    await page.getByText(/Recording ·/).waitFor();
    await btn("Replay").waitFor();
    await btn("Bicara Bahasa Indonesia").click();
    await page.getByText(/Recording · 1 \//).waitFor();
    await btn("Ketuk lagi untuk selesai").click();
    await btn("Replay").nth(1).waitFor();
    await btn("Edit original").first().click();
    await page.getByLabel("Message").fill("Good morning");
    await btn("Update").click();
    await page.getByText("Good morning", { exact: true }).waitFor();
    assert.deepEqual(
      posts.map((p) => p.split("/").pop()),
      ["predict", "process", "process", "translate"],
    );
    await fits();
    await page.reload();
    await page.getByText(/Test server with fixed results/).waitFor();
    assert.equal(await btn("Replay").count(), 0);
    console.log(
      "Photo, contextual Talk, both microphones, correction and reload passed",
    );
  }
} finally {
  await browser.close();
}
