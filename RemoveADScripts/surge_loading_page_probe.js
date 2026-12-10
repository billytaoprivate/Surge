const endpoint = /^https:\/\/audi2c\.faw-vw\.com\/cnapi\/v1\/loading_page\/get(?:\?|$)/;

if ($request.method !== "GET" || !endpoint.test($request.url)) {
  $done({});
} else {
  let payload;
  let invalidJson = false;
  try {
    payload = JSON.parse($response.body);
  } catch (error) {
    invalidJson = true;
    console.log("[Audi loading-page probe] Invalid JSON; response unchanged.");
  }

  if (
    payload &&
    payload.code === 0 &&
    payload.data &&
    typeof payload.data === "object" &&
    !Array.isArray(payload.data) &&
    (payload.data.activityType === "ADVERTISE_ACTIVITY" ||
      payload.data.activityType === "H5_ACTIVITY") &&
    typeof payload.data.imgUrl === "string" &&
    payload.data.imgUrl.length > 0
  ) {
    payload.data = null;
    console.log("[Audi loading-page probe] Replaced advertising data with null.");
    $done({ body: JSON.stringify(payload) });
  } else {
    if (!invalidJson) {
      console.log("[Audi loading-page probe] Response did not match; unchanged.");
    }
    $done({});
  }
}
