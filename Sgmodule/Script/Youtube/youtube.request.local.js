const headers = $request.headers;
const userAgent = headers["user-agent"] ?? headers["User-Agent"];
if (!userAgent) {
  throw new Error("[YouTube local fallback] Missing User-Agent.");
}

const platform = userAgent.includes("music") ? "youtubeMusic" : "youtube";
const storedConfig = $persistentStore.read("YouTubeConfig");
const config = storedConfig ? JSON.parse(storedConfig) : {};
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
