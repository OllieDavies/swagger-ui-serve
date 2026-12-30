const { test } = require("node:test");
const assert = require("node:assert");
const http = require("node:http");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");

const root = path.join(__dirname, "..");
const args = ["-r", path.join(__dirname, "stub-open.js"), path.join(root, "index.js")];
const fixture = (name) => path.join("test", "fixtures", name);

function run(...cliArgs) {
    return spawnSync(process.execPath, [...args, ...cliArgs], { cwd: root, encoding: "utf8", timeout: 20000 });
}

function listen() {
    return new Promise((resolve) => {
        const server = http.createServer().listen(0, () => resolve(server));
    });
}

async function freePort() {
    const server = await listen();
    const { port } = server.address();
    await new Promise((resolve) => server.close(resolve));
    return port;
}

async function assertServes(specification, { env, message = "Opened" } = {}) {
    const port = await freePort();
    const child = spawn(process.execPath, [...args, specification, "-p", String(port)], { cwd: root, env: { ...process.env, ...env } });
    try {
        await new Promise((resolve, reject) => {
            let output = "";
            const onData = (data) => {
                output += data;
                if (output.includes(`${message} http://localhost:${port}`)) resolve();
            };
            child.stdout.on("data", onData);
            child.stderr.on("data", onData);
            child.on("exit", () => reject(new Error(`Exited early: ${output}`)));
        });
        const page = await fetch(`http://localhost:${port}/`);
        assert.strictEqual(page.status, 200);
        const init = await fetch(`http://localhost:${port}/swagger-ui-init.js`);
        assert.match(await init.text(), /Test Specification/);
    } finally {
        child.kill();
    }
}

function assertFails(result, message) {
    assert.strictEqual(result.status, 1);
    assert.match(result.stderr, message);
    assert.doesNotMatch(result.stderr, /\n\s+at /);
}

test("serves a relative path", { timeout: 30000 }, () => assertServes(fixture("specification.json")));
test("serves an absolute path", { timeout: 30000 }, () => assertServes(path.join(root, fixture("specification.json"))));

test("serves YAML", { timeout: 30000 }, () => assertServes(fixture("specification.yaml")));

test("keeps serving when the browser can't be opened", { timeout: 30000 }, () => assertServes(
    fixture("specification.json"),
    { env: { STUB_OPEN_FAILS: "1" }, message: "Could not open a browser, visit" }
));

// The other tests replace open with a stub, so check that the real one still loads
test("open exports a function", async () => {
    const { default: open } = await import("open");
    assert.strictEqual(typeof open, "function");
});

test("prints usage", () => {
    const result = run("--help");
    assert.strictEqual(result.status, 0);
    assert.match(result.stdout, /Usage: swagger-ui-serve/);
});

test("fails without a specification", () => assertFails(run(), /No specification given/));
test("fails when the file is missing", () => assertFails(run("missing.json"), /Specification not found/));
test("fails on invalid YAML", () => assertFails(run(fixture("invalid.yaml")), /Could not read specification/));
test("fails when the specification is not an object", () => assertFails(run(fixture("list.yml")), /must be an object/));
test("fails on invalid JSON", () => assertFails(run(fixture("invalid.json")), /Could not read specification/));
test("fails on an unknown option", () => assertFails(run("--unknown"), /Unknown option: --unknown/));
test("fails on an invalid port", () => assertFails(run(fixture("specification.json"), "-p", "abc"), /Port must be/));

test("fails when the port is in use", async () => {
    const server = await listen();
    try {
        assertFails(run(fixture("specification.json"), "-p", String(server.address().port)), /already in use/);
    } finally {
        server.close();
    }
});
