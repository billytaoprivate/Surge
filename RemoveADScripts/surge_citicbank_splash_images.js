// Splash images are fetched at screen size (width=750&height=1624 on this device); other sizes are in-app content.
const splash = /^https:\/\/autoload\.bank\.ecitic\.com\/imcslego\/cloud\/[0-9a-f]{32}\.(?:png|jpe?g)\?width=750&height=1624$/;

if ($request.method === "GET" && splash.test($request.url)) {
  console.log("[CITICBank splash] Blocked screen-size image request.");
  $done({ response: { status: 404, headers: { "Content-Type": "text/plain" }, body: "" } });
} else {
  $done({});
}
