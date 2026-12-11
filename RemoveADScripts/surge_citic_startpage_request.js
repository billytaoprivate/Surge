const endpoint = /^https:\/\/ump\.sz\.creditcard\.ecitic\.com\/citiccard\/cm-ump\/ump-gateway\/ump-net-app\/ump-net-app\/adv(?:\?|$)/;

if ($request.method !== "POST" || !endpoint.test($request.url)) {
  $done({});
} else {
  let payload;
  try {
    payload = JSON.parse($request.body);
  } catch (error) {
    console.log("[CITIC startpage request] Invalid JSON; request unchanged.");
  }

  if (
    payload &&
    Array.isArray(payload.channels) &&
    payload.channels.length === 1 &&
    payload.channels[0] &&
    payload.channels[0].channelId === "APPQIDONGSP"
  ) {
    const body = {
      retCode: "000000",
      retMsg: "处理成功",
      data: [{
        items: [],
        channelId: "APPQIDONGSP",
        sceneNum: 4,
        abTest: { groupId: "000000" },
        channelStrategy: null,
      }],
    };
    console.log("[CITIC startpage request] Returned an empty local launch-ad response.");
    $done({
      response: {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify(body),
      },
    });
  } else {
    $done({});
  }
}
