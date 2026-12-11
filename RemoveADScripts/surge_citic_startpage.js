const endpoint = /^https:\/\/ump\.sz\.creditcard\.ecitic\.com\/citiccard\/cm-ump\/ump-gateway\/ump-net-app\/ump-net-app\/adv(?:\?|$)/;
const imageEndpoint = /^https:\/\/ump\.szcdn\.creditcard\.ecitic\.com\/ump\/img\/([A-Za-z0-9._~-]+)(?:\?[^#]*)?$/;
const imageKeyPrefix = "CITIC-Splash-Image:";

if ($request.method !== "POST" || !endpoint.test($request.url)) {
  $done({});
} else {
  let payload;
  let invalidJson = false;
  try {
    payload = JSON.parse($response.body);
  } catch (error) {
    invalidJson = true;
    console.log("[CITIC startpage] Invalid JSON; response unchanged.");
  }

  if (payload && payload.retCode === "000000" && Array.isArray(payload.data)) {
    let removed = 0;
    let invalidSlot = false;
    for (const slot of payload.data) {
      if (slot && slot.channelId === "APPQIDONGSP") {
        if (!Array.isArray(slot.items)) {
          invalidSlot = true;
          break;
        }
      }
    }

    if (invalidSlot) {
      console.log("[CITIC startpage] Invalid ad slot; response unchanged.");
      $done({});
    } else {
      const images = new Set();
      let unsupportedImages = 0;
      let invalidMaterialData = 0;
      const collectImage = (image) => {
        if (typeof image !== "string" || !image) return;
        const match = imageEndpoint.exec(image);
        if (match) images.add(match[1]);
        else unsupportedImages++;
      };

      for (const slot of payload.data) {
        if (slot && slot.channelId === "APPQIDONGSP" && slot.items.length) {
          for (const item of slot.items) {
            if (!item || typeof item !== "object") continue;
            collectImage(item.image);
            if (typeof item.materialData === "string" && item.materialData) {
              try {
                const material = JSON.parse(item.materialData);
                if (material && typeof material === "object") collectImage(material.image);
              } catch (error) {
                invalidMaterialData++;
              }
            }
          }
          removed += slot.items.length;
          slot.items = [];
        }
      }
      let failedWrites = 0;
      for (const image of images) {
        const key = imageKeyPrefix + image;
        if ($persistentStore.read(key) !== "1" && !$persistentStore.write("1", key)) failedWrites++;
      }
      if (failedWrites) console.log(`[CITIC startpage] Failed to save ${failedWrites} image keys.`);
      if (unsupportedImages) console.log(`[CITIC startpage] ${unsupportedImages} image URLs are outside the supported CDN path.`);
      if (invalidMaterialData) console.log(`[CITIC startpage] Invalid materialData in ${invalidMaterialData} ad entries.`);
      if (removed) {
        console.log(`[CITIC startpage] Removed ${removed} launch ad entries; identified ${images.size} image files.`);
        $done({ body: JSON.stringify(payload) });
      } else {
        console.log("[CITIC startpage] No matching ad; response unchanged.");
        $done({});
      }
    }
  } else {
    if (!invalidJson) {
      console.log("[CITIC startpage] Response did not match; unchanged.");
    }
    $done({});
  }
}
