const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = fs.readFileSync(path.join(__dirname, "surge_citicbank_splash_images.js"), "utf8");
const base = "https://autoload.bank.ecitic.com/imcslego/cloud/";
const hash = "0ac9c4ae1f394e4b8329316fe9fcb5e7";

function run(requestUrl, method = "GET") {
  let result;
  vm.runInNewContext(script, {
    $request: { method, url: requestUrl },
    $done: (value) => { result = value; },
    console: { log: () => {} },
  });
  return result;
}

test("blocks screen-size images regardless of file name", () => {
  assert.equal(run(`${base}${hash}.png?width=750&height=1624`).response.status, 404);
  assert.equal(run(`${base}ffffffffffffffffffffffffffffffff.jpg?width=750&height=1624`).response.status, 404);
});

test("leaves other sizes, hosts and methods unchanged", () => {
  for (const [requestUrl, method] of [
    [`${base}${hash}.png?width=72&height=72`, "GET"],
    [`${base}${hash}.png?width=360&height=516`, "GET"],
    [`${base}${hash}.png?width=750&height=1624`, "POST"],
    [`https://other.example/imcslego/cloud/${hash}.png?width=750&height=1624`, "GET"],
  ]) {
    assert.equal(run(requestUrl, method).response, undefined);
  }
});
