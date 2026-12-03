<h1>NitroUI Testing Library<br><big>🐆</big></h1>

[Testing Library](https://testing-library.com) for the [NitroUI](https://nitro-ui.com/) framework. Tests render components with [Test Renderer](https://github.com/mdjastrzebski/test-renderer) and run in Node or Bun without a device or simulator, on Jest, Vitest or Bun test.

## 📦 Packages

| Package                                                         | Description                          |
| --------------------------------------------------------------- | ------------------------------------ |
| [`nitro-ui-testing-library`](packages/nitro-ui-testing-library) | Render, query and interact with apps |

See [`examples/basic`](examples/basic) for a complete NitroUI app tested on all three runners.

## 🤝 Contributing

```sh
bun install
bun run test       # Jest, Vitest and bun test, in every package
bun run validate   # format, typecheck, tests and the example app
```

See [`AGENTS.md`](AGENTS.md) for more on the repo's setup.

## License

MIT
