// Preloaded by the tests so that they don't open real browser tabs
const { register } = require("node:module");

const dataUrl = (source) => `data:text/javascript,${encodeURIComponent(source)}`;

const stub = dataUrl(`export default async (url) => {
    if (process.env.STUB_OPEN_FAILS) throw new Error("No browser");
    console.info("Opened " + url);
};`);

register(dataUrl(`export const resolve = (specifier, context, nextResolve) =>
    specifier === "open"
        ? { url: ${JSON.stringify(stub)}, shortCircuit: true }
        : nextResolve(specifier, context);`));
