const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = fs.readFileSync(path.join(__dirname, "surge_citic_startpage_request.js"), "utf8");
const url = "https://ump.sz.creditcard.ecitic.com/citiccard/cm-ump/ump-gateway/ump-net-app/ump-net-app/adv";

function run(body, method = "POST", requestUrl = url) {
  let result;
  const logs = [];
  vm.runInNewContext(script, {
    $request: { method, url: requestUrl, body },
    $done: (value) => { result = value; },
    console: { log: (message) => logs.push(message) },
  });
  return { result, logs };
}

test("returns a local empty response for a dedicated launch request", () => {
  const request = JSON.stringify({ channels: [{ channelId: "APPQIDONGSP" }] });
  const { result } = run(request, "POST", `${url}?v=1`);
  assert.equal(result.response.status, 200);
  assert.deepEqual(JSON.parse(result.response.body), {
    retCode: "000000",
    retMsg: "处理成功",
    data: [{
      items: [],
      channelId: "APPQIDONGSP",
      sceneNum: 4,
      abTest: { groupId: "000000" },
      channelStrategy: null,
    }],
  });
});

test("preserves other, mixed, malformed and unrelated requests", () => {
  const launch = JSON.stringify({ channels: [{ channelId: "APPQIDONGSP" }] });
  for (const [body, method, requestUrl] of [
    [JSON.stringify({ channels: [{ channelId: "DK2L" }] }), "POST", url],
    [JSON.stringify({ channels: [{ channelId: "APPQIDONGSP" }, { channelId: "DK2L" }] }), "POST", url],
    [JSON.stringify({ channels: [] }), "POST", url],
    [launch, "GET", url],
    [launch, "POST", `${url}/other`],
    ["invalid JSON", "POST", url],
  ]) {
    const { result, logs } = run(body, method, requestUrl);
    assert.equal(result.response, undefined);
    if (body === "invalid JSON") assert.ok(logs.some((message) => message.includes("Invalid JSON")));
  }
});

test("the module routes launch API and image requests to the matching scripts", () => {
  const moduleText = fs.readFileSync(path.join(__dirname, "..", "Sgmodule", "Splash-Ads.sgmodule"), "utf8");
  const rules = [
    ["SplashAds-CITIC-Request", "http-request", "surge_citic_startpage_request.js", url, true],
    ["SplashAds-CITIC-Response", "http-response", "surge_citic_startpage.js", url, true],
    ["SplashAds-CITIC-Images", "http-request", "surge_citic_splash_images_experiment.js", "https://ump.szcdn.creditcard.ecitic.com/ump/img/example.png", false],
  ];
  for (const [name, type, filename, matchingUrl, needsBody] of rules) {
    const line = moduleText.split(/\r?\n/).find((entry) => entry.startsWith(`${name} =`));
    assert.ok(line, `missing ${name}`);
    assert.ok(line.includes(`type=${type},`));
    assert.ok(line.includes(`/RemoveADScripts/${filename},`));
    assert.equal(line.includes("requires-body=1"), needsBody);
    const pattern = new RegExp(line.match(/pattern=(.*?),script-path=/)[1]);
    assert.ok(pattern.test(matchingUrl));
    assert.ok(pattern.test(`${matchingUrl}?v=1`));
    assert.ok(!pattern.test(matchingUrl.replace("ecitic.com", "other.example")));
  }
  assert.match(moduleText, /hostname = .*ump\.sz\.creditcard\.ecitic\.com/);
  assert.match(moduleText, /hostname = .*ump\.szcdn\.creditcard\.ecitic\.com/);
});
