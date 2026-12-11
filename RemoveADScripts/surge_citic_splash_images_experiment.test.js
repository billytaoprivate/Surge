const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = fs.readFileSync(path.join(__dirname, "surge_citic_splash_images_experiment.js"), "utf8");
const url = "https://ump.szcdn.creditcard.ecitic.com/ump/img/202605201652359203.png";

function run(requestUrl, method = "GET") {
  let result;
  vm.runInNewContext(script, {
    $request: { method, url: requestUrl },
    $persistentStore: { read: () => null },
    $done: (value) => { result = value; },
    console: { log: () => {} },
  });
  return result;
}

test("blocks an observed launch image, including a query string", () => {
  assert.equal(run(url).response.status, 404);
  assert.equal(run(`${url}?v=1`).response.status, 404);
});

test("leaves other resources and methods unchanged", () => {
  for (const [requestUrl, method] of [
    [url, "POST"],
    [url.replace("202605201652359203.png", "ordinary.png"), "GET"],
    [url.replace("ump.szcdn.creditcard.ecitic.com", "other.example"), "GET"],
    [url.replace("/ump/img/", "/other/"), "GET"],
  ]) {
    assert.equal(run(requestUrl, method).response, undefined);
  }
});
