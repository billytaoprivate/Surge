const endpoint = /^https:\/\/www\.flyert\.com\.cn\/api\/mobile\/index\.php\?([^#]*)$/;
const match = endpoint.exec($request.url);
const params = match ? match[1].split("&") : [];

if (
  $request.method !== "GET" ||
  !match ||
  params.filter((param) => param === "module=advis").length !== 1 ||
  params.filter((param) => param === "advtype=startpage").length !== 1 ||
  params.filter((param) => param.startsWith("module=")).length !== 1 ||
  params.filter((param) => param.startsWith("advtype=")).length !== 1
) {
  $done({});
} else {
  let payload;
  let invalidJson = false;
  try {
    payload = JSON.parse($response.body);
  } catch (error) {
    invalidJson = true;
    console.log("[Flyert startpage] Invalid JSON; response unchanged.");
  }

  if (
    payload &&
    payload.Variables &&
    payload.Variables.success === "1" &&
    payload.Variables.code === "0" &&
    payload.Variables.data &&
    Array.isArray(payload.Variables.data.data)
  ) {
    const count = payload.Variables.data.data.length;
    payload.Variables.data.data = [];
    console.log(`[Flyert startpage] Removed ${count} ad entries.`);
    $done({ body: JSON.stringify(payload) });
  } else {
    if (!invalidJson) {
      console.log("[Flyert startpage] Response did not match; unchanged.");
    }
    $done({});
  }
}
