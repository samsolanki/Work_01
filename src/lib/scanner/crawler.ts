import type { PageContext } from "./types";

const USER_AGENT = "VibeScan/1.0 (+https://vibescan.dev; security scanner)";

async function fetchPageContext(url: string): Promise<PageContext> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": USER_AGENT },
      redirect: "follow",
    });
    clearTimeout(timeout);

    const html = await res.text();
    const finalUrl = res.url || url;

    const { extractScriptUrls } = await import("./checks/secrets");
    const scriptUrls = await extractScriptUrls(html, finalUrl);

    const scriptContents: string[] = [];
    for (const scriptUrl of scriptUrls.slice(0, 8)) {
      try {
        const scriptRes = await fetch(scriptUrl, {
          signal: AbortSignal.timeout(5000),
          headers: { "User-Agent": USER_AGENT },
        });
        if (scriptRes.ok) {
          const content = await scriptRes.text();
          if (content.length < 2_000_000) scriptContents.push(content);
        }
      } catch {
        // skip
      }
    }

    return {
      url: finalUrl,
      html,
      headers: res.headers,
      scriptUrls,
      scriptContents,
      storageData: "",
      scanMode: "fetch",
    };
  } catch {
    clearTimeout(timeout);
    throw new Error(
      `Could not reach ${url}. Make sure the URL is correct and publicly accessible.`
    );
  }
}

async function crawlWithPlaywright(url: string): Promise<PageContext> {
  const { chromium } = await import("playwright");

  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const scriptUrls = new Set<string>();
  const scriptContents: string[] = [];
  let mainHeaders: Record<string, string> = {};

  try {
    const page = await browser.newPage({
      userAgent: USER_AGENT,
    });

    page.on("response", async (response) => {
      const reqUrl = response.url();
      const contentType = response.headers()["content-type"] || "";

      if (
        contentType.includes("javascript") ||
        contentType.includes("ecmascript") ||
        /\.m?js(\?|$)/i.test(reqUrl)
      ) {
        scriptUrls.add(reqUrl);
        try {
          const body = await response.text();
          if (body.length > 0 && body.length < 2_000_000) {
            scriptContents.push(body);
          }
        } catch {
          // body unavailable
        }
      }

      if (response.request().resourceType() === "document") {
        mainHeaders = response.headers();
      }
    });

    let response;
    try {
      response = await page.goto(url, {
        waitUntil: "networkidle",
        timeout: 25000,
      });
    } catch {
      response = await page.goto(url, {
        waitUntil: "domcontentloaded",
        timeout: 20000,
      });
      await page.waitForTimeout(3000);
    }

    if (!response) {
      throw new Error("Page did not load");
    }

    const finalUrl = page.url();
    const html = await page.content();

    const domScripts = await page.$$eval("script[src]", (els) =>
      els.map((el) => (el as HTMLScriptElement).src).filter(Boolean)
    );
    domScripts.forEach((u) => scriptUrls.add(u));

    const preloadLinks = await page.$$eval(
      'link[rel="modulepreload"], link[rel="preload"][as="script"]',
      (els) => els.map((el) => (el as HTMLLinkElement).href).filter(Boolean)
    );
    preloadLinks.forEach((u) => scriptUrls.add(u));

    let storageData = "";
    try {
      storageData = await page.evaluate(() => {
        const data: Record<string, string> = {};
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key) data[`localStorage.${key}`] = localStorage.getItem(key) ?? "";
        }
        for (let i = 0; i < sessionStorage.length; i++) {
          const key = sessionStorage.key(i);
          if (key)
            data[`sessionStorage.${key}`] = sessionStorage.getItem(key) ?? "";
        }
        return JSON.stringify(data);
      });
    } catch {
      // storage blocked
    }

    const headerObj = Object.keys(mainHeaders).length
      ? mainHeaders
      : response.headers();

    return {
      url: finalUrl,
      html,
      headers: new Headers(headerObj),
      scriptUrls: [...scriptUrls],
      scriptContents,
      storageData,
      scanMode: "playwright",
    };
  } finally {
    await browser.close();
  }
}

export async function loadPageContext(url: string): Promise<PageContext> {
  try {
    return await crawlWithPlaywright(url);
  } catch (err) {
    console.warn(
      "[VibeScan] Playwright crawl failed, falling back to fetch:",
      err instanceof Error ? err.message : err
    );
    return fetchPageContext(url);
  }
}
