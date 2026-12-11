const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = fs.readFileSync(path.join(__dirname, "surge_citic_startpage.js"), "utf8");
const imageScript = fs.readFileSync(path.join(__dirname, "surge_citic_splash_images_experiment.js"), "utf8");
const url = "https://ump.sz.creditcard.ecitic.com/citiccard/cm-ump/ump-gateway/ump-net-app/ump-net-app/adv";
const imageBase = "https://ump.szcdn.creditcard.ecitic.com/ump/img/";

function run(body, method = "POST", requestUrl = url, store = new Map(), writeSucceeds = true) {
  let result;
  const logs = [];
  vm.runInNewContext(script, {
    $request: { method, url: requestUrl },
    $response: { body },
    $persistentStore: {
      read: (key) => store.get(key) ?? null,
      write: (value, key) => {
        if (!writeSucceeds) return false;
        store.set(key, value);
        return true;
      },
    },
    $done: (value) => { result = value; },
    console: { log: (message) => logs.push(message) },
  });
  return { result, logs };
}

test("clears only launch ads and preserves other ad slots", () => {
  const payload = {
    retCode: "000000",
    data: [
      { channelId: "DKKJSYTCNEW", items: [{ image: "home" }] },
      { channelId: "APPQIDONGSP", sceneNum: 4, items: [{ image: "splash" }] },
    ],
  };
  const { result } = run(JSON.stringify(payload), "POST", `${url}?v=1`);
  assert.deepEqual(JSON.parse(result.body), {
    ...payload,
    data: [payload.data[0], { ...payload.data[1], items: [] }],
  });
});

test("leaves other requests, error responses, and malformed slots unchanged", () => {
  const launch = JSON.stringify({ retCode: "000000", data: [{ channelId: "APPQIDONGSP", items: [{}] }] });
  for (const [body, method, requestUrl] of [
    [launch, "GET", url],
    [launch, "POST", `${url}/other`],
    ['{"retCode":"error","data":[{"channelId":"APPQIDONGSP","items":[{}]}]}', "POST", url],
    ['{"retCode":"000000","data":[{"channelId":"APPQIDONGSP","items":[{}]},{"channelId":"APPQIDONGSP","items":null}]}', "POST", url],
    ["not JSON", "POST", url],
  ]) {
    const { result, logs } = run(body, method, requestUrl);
    assert.equal(result.body, undefined);
    if (method === "POST" && requestUrl === url) assert.ok(logs.length);
  }
});

test("learns new launch images for the request script without learning other slots", () => {
  const store = new Map();
  const payload = {
    retCode: "000000",
    data: [
      { channelId: "DKKJSYTCNEW", items: [{ image: `${imageBase}home.png` }] },
      {
        channelId: "APPQIDONGSP",
        items: [{
          image: `${imageBase}new-launch.png?v=1`,
          materialData: JSON.stringify({ image: `${imageBase}nested-launch.jpg` }),
        }],
      },
    ],
  };
  run(JSON.stringify(payload), "POST", url, store);
  const check = (imageUrl) => {
    let result;
    vm.runInNewContext(imageScript, {
      $request: { method: "GET", url: imageUrl },
      $persistentStore: { read: (key) => store.get(key) ?? null },
      $done: (value) => { result = value; },
      console: { log: () => {} },
    });
    return result;
  };
  assert.equal(check(`${imageBase}new-launch.png?v=2`).response.status, 404);
  assert.equal(check(`${imageBase}nested-launch.jpg`).response.status, 404);
  assert.equal(check(`${imageBase}home.png`).response, undefined);
  assert.equal(store.size, 2);
});

test("reports storage and unsupported image failures without exposing the ad list", () => {
  const payload = {
    retCode: "000000",
    data: [{ channelId: "APPQIDONGSP", items: [
      { image: `${imageBase}new.png`, materialData: "invalid" },
      { image: "https://other.example/new.png" },
    ] }],
  };
  const { result, logs } = run(JSON.stringify(payload), "POST", url, new Map(), false);
  assert.deepEqual(JSON.parse(result.body).data[0].items, []);
  assert.ok(logs.some((message) => message.includes("Failed to save")));
  assert.ok(logs.some((message) => message.includes("outside the supported CDN path")));
  assert.ok(logs.some((message) => message.includes("Invalid materialData")));
});
