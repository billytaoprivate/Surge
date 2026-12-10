const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = fs.readFileSync(path.join(__dirname, "youtube.request.local.js"), "utf8");

function run(userAgent, config, writeResult = true) {
  let result;
  const writes = [];
  const logs = [];
  const context = {
    $request: { headers: { "User-Agent": userAgent } },
    $persistentStore: {
      read: () => config === null ? null : JSON.stringify(config),
      write: (value, key) => {
        writes.push({ value: JSON.parse(value), key });
        return writeResult;
      },
    },
    $httpClient: new Proxy({}, { get: () => { throw new Error("Unexpected network request"); } }),
    $done: (value) => { result = value; },
    console: { log: (message) => logs.push(message) },
  };
  vm.runInNewContext(script, context);
  return { result, writes, logs };
}

test("returns an empty local response without cached keys", () => {
  const { result, writes } = run("youtube", null);
  assert.equal(result.response.status, 200);
  assert.equal(result.response.body.length, 0);
  assert.equal(result.url, undefined);
  assert.deepEqual(writes, []);
});

test("clears only the current client's cached keys", () => {
  const config = { youtube: { clientKey: "a" }, youtubeMusic: { clientKey: "b" } };
  for (const [userAgent, expected] of [
    ["youtube", { youtubeMusic: { clientKey: "b" } }],
    ["music", { youtube: { clientKey: "a" } }],
  ]) {
    const { result, writes } = run(userAgent, config);
    assert.equal(result.response.status, 200);
    assert.deepEqual(writes, [{ value: expected, key: "YouTubeConfig" }]);
  }
});

test("reports a cache write failure while still returning the fallback", () => {
  const { result, logs } = run("youtube", { youtube: { clientKey: "a" } }, false);
  assert.equal(result.response.status, 200);
  assert.match(logs[0], /Failed to clear/);
});

test("the module routes initplayback to the local fallback", () => {
  const modulePath = path.join(__dirname, "..", "..", "YouTube.Enhance.Local.sgmodule");
  const moduleText = fs.readFileSync(modulePath, "utf8");
  const rule = moduleText.split(/\r?\n/).find((line) => line.startsWith("youtube.request.init ="));
  assert.ok(rule);
  assert.match(rule, /script-path=.*youtube\.request\.local\.js/);
  const pattern = new RegExp(rule.match(/pattern=(.*?),requires-body=/)[1]);
  assert.ok(pattern.test("https://rr1.googlevideo.com/initplayback?foo=1&ack=1"));
  assert.ok(!pattern.test("https://rr1.googlevideo.com/videoplayback?foo=1&ack=1"));
  assert.match(moduleText, /hostname = %APPEND% \*\.googlevideo\.com, youtubei\.googleapis\.com/);
});
