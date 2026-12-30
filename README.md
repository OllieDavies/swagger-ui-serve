# swagger-ui-serve

[![npm version](https://badge.fury.io/js/swagger-ui-serve.svg)](https://www.npmjs.com/package/swagger-ui-serve)
[![Downloads](https://img.shields.io/npm/dm/swagger-ui-serve.svg)](https://www.npmjs.com/package/swagger-ui-serve)

Launches Swagger UI with the passed Open API Specification pre-loaded.


Requires Node.js 20 or later.

```bash
npx swagger-ui-serve ./example-specification.json
npx swagger-ui-serve ./example-specification.yaml
```

| Argument                 | Description                                       |
| ------------------------ | ------------------------------------------------- |
| `--specification` (`-s`) | Path to the Open API specification (JSON or YAML) |
| `--port` (`-p`)          | Port to run Swagger on. Default is `3000`         |
| `--help` (`-h`)          | Show usage                                        |
