const headers = $request.headers;
const userAgent = headers["user-agent"] ?? headers["User-Agent"];
if (!userAgent) {
  throw new Error("[YouTube local fallback] Missing User-Agent.");
}

const platform = userAgent.includes("music") ? "youtubeMusic" : "youtube";
const storedConfig = $persistentStore.read("YouTubeConfig");
const config = storedConfig ? JSON.parse(storedConfig) : {};
if ($request.url.includes("log_event")) {
  const updatedHeaders = { ...headers };
  for (const key of Object.keys(updatedHeaders)) {
    const name = key.toLowerCase();
    if (name === "content-encoding" ||
        (name === "x-youtube-hot-hash-data" && !config[platform]?.clientKey)) {
      delete updatedHeaders[key];
    }
  }
  $done({ headers: updatedHeaders });
} else {
  if (config[platform]) {
    delete config[platform];
    if (!$persistentStore.write(JSON.stringify(config), "YouTubeConfig")) {
      console.log("[YouTube local fallback] Failed to clear cached playback keys.");
    }
  }
  $done({
    response: {
      status: 200,
      headers: { "Content-Type": "text/plain" },
      body: new Uint8Array(0),
    },
  });
}
