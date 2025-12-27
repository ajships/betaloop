import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();

    if (!url) {
      return NextResponse.json(
        { error: "URL is required" },
        { status: 400 }
      );
    }

    // Normalize URL
    let normalizedUrl = url.trim();
    if (!normalizedUrl.startsWith("http://") && !normalizedUrl.startsWith("https://")) {
      normalizedUrl = `https://${normalizedUrl}`;
    }

    // Fetch the HTML content
    const response = await fetch(normalizedUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch: ${response.statusText}`);
    }

    const html = await response.text();

    // Extract metadata using regex (simple approach)
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : null;

    const descriptionMatch = html.match(
      /<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i
    );
    const description = descriptionMatch ? descriptionMatch[1].trim() : null;

    // Extract favicon
    let faviconUrl = null;

    // Try various favicon sources
    const faviconLinkMatch = html.match(
      /<link[^>]*rel=["'](?:icon|shortcut icon|apple-touch-icon)["'][^>]*href=["']([^"']+)["']/i
    );
    if (faviconLinkMatch) {
      faviconUrl = faviconLinkMatch[1];
    } else {
      // Try apple-touch-icon
      const appleIconMatch = html.match(
        /<link[^>]*rel=["']apple-touch-icon["'][^>]*href=["']([^"']+)["']/i
      );
      if (appleIconMatch) {
        faviconUrl = appleIconMatch[1];
      }
    }

    // If no favicon found in HTML, try common paths
    if (!faviconUrl) {
      try {
        const urlObj = new URL(normalizedUrl);
        const commonFaviconPaths = [
          `${urlObj.origin}/favicon.ico`,
          `${urlObj.origin}/favicon.png`,
          `${urlObj.origin}/apple-touch-icon.png`,
        ];

        // Try to fetch favicon from common paths
        for (const faviconPath of commonFaviconPaths) {
          const faviconResponse = await fetch(faviconPath, {
            method: "HEAD",
          });
          if (faviconResponse.ok) {
            faviconUrl = faviconPath;
            break;
          }
        }
      } catch (e) {
        // Ignore errors
      }
    }

    // Resolve relative favicon URLs
    if (faviconUrl && !faviconUrl.startsWith("http")) {
      try {
        const baseUrl = new URL(normalizedUrl);
        faviconUrl = new URL(faviconUrl, baseUrl).href;
      } catch (e) {
        // If resolution fails, try appending to origin
        try {
          const urlObj = new URL(normalizedUrl);
          faviconUrl = `${urlObj.origin}${faviconUrl.startsWith("/") ? "" : "/"}${faviconUrl}`;
        } catch (e) {
          faviconUrl = null;
        }
      }
    }

    return NextResponse.json({
      title: title || "",
      description: description || "",
      favicon: faviconUrl,
      url: normalizedUrl,
    });
  } catch (error) {
    console.error("Error fetching metadata:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to fetch metadata",
      },
      { status: 500 }
    );
  }
}

