const images = new Set([
  "202511271545383824.png",
  "202601301407369307.png",
  "202604231644084835.png",
  "202605201652359203.png",
  "202606151358035669.png",
  "202606171107553896.png",
  "202606261558084236.png",
  "20260629133333145.png",
  "202607301754518612.png",
  "202608311559549224.png",
  "202609101403447034.jpg",
  "202609151350412522.png",
  "202609301404253710.png",
  "20261020165843309.png",
  "202610291820083546.jpg",
  "202611122036025897.jpg",
  "202611131132298545.png",
  "202611251701512183.png",
  "202611251710312758.png",
  "202611301449302233.png",
  "202611301500212833.png",
  "202612041121035194.jpg",
  "20261204154203194.png",
  "202612041803242886.jpg",
  "202612070914012817.jpg",
  "202612071425022255.png",
  "202612071425209050.png",
  "202612071532408060.jpg",
  "202612111655136810.png",
]);

const match = /^https:\/\/ump\.szcdn\.creditcard\.ecitic\.com\/ump\/img\/([A-Za-z0-9._~-]+)(?:\?[^#]*)?$/.exec($request.url);
const learned = $request.method === "GET" && match && $persistentStore.read("CITIC-Splash-Image:" + match[1]) === "1";
if ($request.method === "GET" && match && (learned || images.has(match[1]))) {
  console.log(`[CITIC splash image experiment] Blocked ${learned ? "learned" : "previously observed"} launch image.`);
  $done({ response: { status: 404, headers: { "Content-Type": "text/plain" }, body: "" } });
} else {
  $done({});
}
