const endpoint = /^https:\/\/gg\.caixin\.com\/s\?([^#]*)$/;
const match = endpoint.exec($request.url);
const params = match ? match[1].split("&") : [];

if (
  $request.method !== "GET" ||
  !match ||
  params.filter((param) => param === "z=caixin").length !== 1 ||
  params.filter((param) => param.startsWith("z=")).length !== 1
) {
  $done({});
} else {
  let payload;
  let invalidJson = false;
  try {
    payload = JSON.parse($response.body);
  } catch (error) {
    invalidJson = true;
    console.log("[Caixin startpage] Invalid JSON; response unchanged.");
  }

  if (
    payload &&
    payload.sys &&
    payload.option &&
    Array.isArray(payload.box) &&
    payload.box.every((box) => box && Array.isArray(box.banner))
  ) {
    let removed = 0;
    payload.box = payload.box.flatMap((box) => {
      const banners = box.banner.filter((banner) => {
        const splash =
          banner &&
          banner.countdown === 1 &&
          Number.isFinite(banner.w) &&
          Number.isFinite(banner.h) &&
          banner.w > 0 &&
          banner.h >= banner.w * 1.5;
        if (splash) removed++;
        return !splash;
      });
      if (banners.length === box.banner.length) return [box];
      return banners.length ? [{ ...box, banner: banners }] : [];
    });

    if (removed) {
      console.log(`[Caixin startpage] Removed ${removed} full-screen ad entries.`);
      $done({ body: JSON.stringify(payload) });
    } else {
      console.log("[Caixin startpage] No matching ad; response unchanged.");
      $done({});
    }
  } else {
    if (!invalidJson) {
      console.log("[Caixin startpage] Response did not match; unchanged.");
    }
    $done({});
  }
}
