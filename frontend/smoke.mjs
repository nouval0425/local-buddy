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
    baseURL: process.env.SMOKE_URL || "http://127.0.0.1:3000",
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const button = (name) => page.getByRole("button", { name, exact: true });
  for (const width of [320, 360, 390, 430, 620, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.context().clearCookies();
    await page.goto("/");
    const enter = button("Continue to Home");
    await enter.waitFor();
    assert(await page.locator("nav").isHidden());
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await enter.tap();
    await page.locator(".cover").waitFor();
    assert(await page.locator("nav").isVisible());
    for (const path of [
      "/",
      "/explore",
      "/scan",
      "/culture/lawang-sewu",
      "/culture/batik-making",
      "/talk",
      "/about",
    ]) {
      await page.goto(path);
      if (path === "/") assert(await enter.isHidden());
      await page.evaluate(() => document.fonts.ready);
      if (path === "/" && width >= 768) {
        const cover = await page.locator(".cover").boundingBox();
        assert(cover.width >= Math.min(1100, width * 0.85));
        assert(
          await page.locator("nav a").evaluateAll((links) =>
            links.every((link) => {
              const label = document.createRange();
              label.selectNodeContents(link.lastChild);
              return label.getClientRects().length === 1;
            }),
          ),
        );
      }
      assert(
        await page.evaluate(() =>
          Array.from(document.images).every((i) => i.naturalWidth > 0),
        ),
        path,
      );
      const issues = await page.evaluate(() => [
        ...(document.documentElement.scrollWidth > innerWidth
          ? ["overflow"]
          : []),
        ...Array.from(
          document.querySelectorAll("a,button,input,summary,select"),
        )
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width && (r.width < 44 || r.height < 44);
          })
          .map((el) => el.outerHTML.slice(0, 70)),
      ]);
      if (issues.length) errors.push([width, path, issues]);
      if (width === 390 && process.env.SNAP)
        await page.screenshot({
          path:
            process.env.TEMP + "/buddy" + path.replaceAll("/", "_") + ".png",
        });
    }
    console.log(width, errors.length);
  }
  console.log(errors.slice(0, 3));
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await page.getByRole("link", { name: "View collection" }).click();
  await page.waitForURL("**/explore");
  await page.waitForLoadState("networkidle");
  await button("Crafts").click();
  await page
    .locator('a[href="/culture/lawang-sewu"]')
    .waitFor({ state: "hidden" });
  await page.locator('a[href="/scan"]').click();
  let posts = 0;
  page.on("request", (r) => {
    if (r.method() === "POST") posts++;
  });
  await page.waitForLoadState("networkidle");
  const chooser = page.waitForEvent("filechooser");
  await page.getByLabel("Choose from gallery").tap();
  await (await chooser).setFiles("public/home1.png");
  await button("Analyze Photo").waitFor();
  assert.equal(posts, 0);
  await button("Analyze Photo").click();
  await page.getByText(/No match/).waitFor();
  await page.locator("select").selectOption("batik-making");
  await button("Analyze Photo").click();
  await page.waitForURL("**/culture/batik-making");
  await page.locator('a[href*="context"]').click();
  await page.waitForURL("**/talk?context=batik-making");
  await page.waitForLoadState("networkidle");
  await page.getByPlaceholder("Type in English").fill("Hello");
  await button("Send").click();
  await button("Edit original").click();
  await page.getByLabel("Message").fill("Good morning.");
  await button("Update").click();
  await button("Replay").waitFor();
  await button("Speak English").click();
  await button("Cancel").click();
  await button("Bicara Bahasa Indonesia").click();
  await page.getByText(/Recording ·/).waitFor();
  await button("Replay").nth(1).waitFor({ timeout: 18000 });
  page.once("dialog", (d) => d.accept());
  await button("Clear Conversation").click();
  await button("Replay").waitFor({ state: "hidden" });
  await page.goto("/scan");
  await page.waitForLoadState("networkidle");
  await button("Take photo").click();
  await page.waitForFunction(
    () => document.querySelector("video")?.videoWidth > 0,
  );
  await button("Capture").click();
  await button("Analyze Photo").waitFor();
  assert.equal(posts, 0);
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Denied", "NotAllowedError");
    };
  });
  await page.reload();
  await page.waitForLoadState("networkidle");
  await button("Take photo").click();
  await page.getByText(/Camera access unavailable/).waitFor();
  await page.goto("/talk");
  await page.waitForLoadState("networkidle");
  await button("Speak English").click();
  await page.getByText(/Microphone unavailable/).waitFor();
  assert.deepEqual(errors, []);
  console.log("Demo journey passed");
} finally {
  await browser.close();
}
