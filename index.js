#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const express = require("express");
const swaggerUi = require("swagger-ui-express");
const YAML = require("yaml");
const commandLineArgs = require('command-line-args')

const usage = `Usage: swagger-ui-serve <specification> [options]

Options:
  -s, --specification  Path to the Open API specification (JSON or YAML)
  -p, --port           Port to run Swagger on. Default is 3000
  -h, --help           Show this help`;

const optionDefinitions = [
    { name: 'port', alias: 'p', type: Number },
    { name: 'specification', alias: "s", type: String, defaultOption: true },
    { name: 'help', alias: 'h', type: Boolean }
]

function fail(message) {
    console.error(`Error: ${message}`);
    process.exit(1);
}

function parseOptions() {
    try {
        return commandLineArgs(optionDefinitions);
    } catch (err) {
        fail(`${err.message}\n\n${usage}`);
    }
}

function resolveSpecification(specification) {
    const file = path.resolve(specification);
    try {
        // Also finds files passed without their extension
        return require.resolve(file);
    } catch (err) {
        fail(`Specification not found: ${file}`);
    }
}

function readSpecification(file) {
    if (/\.[cm]?js$/i.test(file)) {
        return require(file);
    }
    const text = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
    return /\.ya?ml$/i.test(file) ? YAML.parse(text) : JSON.parse(text);
}

function loadSpecification(specification) {
    const file = resolveSpecification(specification);

    let contents;
    try {
        contents = readSpecification(file);
    } catch (err) {
        fail(`Could not read specification ${file}: ${err.message}`);
    }

    if (contents === null || typeof contents !== "object" || Array.isArray(contents)) {
        fail(`Specification must be an object: ${file}`);
    }
    return contents;
}

async function openBrowser(url) {
    try {
        // open is only published as an ES module
        const { default: open } = await import("open");
        await open(url);
    } catch (err) {
        console.warn(`Could not open a browser, visit ${url} instead`);
    }
}

const options = parseOptions();

if (options.help) {
    console.info(usage);
    process.exit(0);
}

if (!options.specification) {
    fail(`No specification given\n\n${usage}`);
}

if (options.port !== undefined && !(Number.isInteger(options.port) && options.port >= 1 && options.port <= 65535)) {
    fail("Port must be a whole number between 1 and 65535");
}

const port = options.port || 3000;
const specification = loadSpecification(options.specification);
const app = express();

app.use('/', swaggerUi.serve, swaggerUi.setup(specification));

const server = app.listen(port);
server.on("listening", function () {
    console.info(`Swagger listening at http://localhost:${port}`);
    openBrowser(`http://localhost:${port}`);
});
server.on("error", function (err) {
    fail(err.code === "EADDRINUSE"
        ? `Port ${port} is already in use, choose another with --port`
        : `Could not start server: ${err.message}`);
});
