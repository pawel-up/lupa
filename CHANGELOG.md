## [0.10.2](https://github.com/pawel-up/lupa/compare/v0.10.1...v0.10.2) (2026-12-31)

### Bug Fixes

* updating dependencies ([df11b6e](https://github.com/pawel-up/lupa/commit/df11b6e2085fbdc019ec78c4aa33171ce8c2e292))

## [0.10.1](https://github.com/pawel-up/lupa/compare/v0.10.0...v0.10.1) (2026-12-16)

### Bug Fixes

* reduce dependencies ([697cd19](https://github.com/pawel-up/lupa/commit/697cd19652c9407c0ca099f2a84c4355f74f1de9))

# [0.10.0](https://github.com/pawel-up/lupa/compare/v0.9.3...v0.10.0) (2026-12-03)


### Bug Fixes

* **telemetry:** scope URL stripping to Vite dev server origins ([f0fbd9d](https://github.com/pawel-up/lupa/commit/f0fbd9d0232ef354b88c2d7287b8fe606e46e4e6))


### Features

* **locator:** add steps option to dragTo for interpolated mousemove events ([cb7cf74](https://github.com/pawel-up/lupa/commit/cb7cf7499e9efc0b02da6b790ff9a204c40acd26))
* **runner:** add configurable globalTimeout and --global-timeout flag ([a0c7247](https://github.com/pawel-up/lupa/commit/a0c72479e257f52a80a2f34d24f7f08d3cbcb009))


### Performance Improvements

* **runner:** improve watch-mode test caching and Vite 8 module graph traversal ([e9602ab](https://github.com/pawel-up/lupa/commit/e9602ab41f8bddcf58798511b494d91163698998))

## [0.9.3](https://github.com/pawel-up/lupa/compare/v0.9.2...v0.9.3) (2026-10-20)


### Bug Fixes

* updating dependencies ([d3b04ea](https://github.com/pawel-up/lupa/commit/d3b04eaf3066e92183a0df6aec10394b612e415f))

## [0.9.2](https://github.com/pawel-up/lupa/compare/v0.9.1...v0.9.2) (2026-10-20)


### Bug Fixes

* **runner:** resolve watch mode execution, filtering, and shutdown hangs ([5d8e42d](https://github.com/pawel-up/lupa/commit/5d8e42db20ea551dbcdd4f9aff960e36cf71d1f4))

# [0.9.0](https://github.com/pawel-up/lupa/compare/v0.8.0...v0.9.0) (2026-10-09)


### Features

* add silent browser log option and set test as default CLI command ([b14cffb](https://github.com/pawel-up/lupa/commit/b14cffbcd7df0842dbd46d83a7b5bfca61d0f40c))

# [0.8.0](https://github.com/pawel-up/lupa/compare/v0.7.0...v0.8.0) (2026-10-06)


### Bug Fixes

* update package-lock.json dependencies ([5f92833](https://github.com/pawel-up/lupa/commit/5f928339cb3a148832888673a5ad501abd99c74c))


### Features

* add query parameter and search matching support to network route definitions ([528bd01](https://github.com/pawel-up/lupa/commit/528bd01d156b4b66a94cdc58ed55cc4b0678b726))

# [0.7.0](https://github.com/pawel-up/lupa/compare/v0.6.0...v0.7.0) (2026-07-26)


### Features

* add synchronous synthetic events API to commands for high-performance DOM interaction testing ([657c030](https://github.com/pawel-up/lupa/commit/657c030d3c5f1cb2428743ba2970e93c283e7221)), closes [hi#performance](https://github.com/hi/issues/performance)

# [0.6.0](https://github.com/pawel-up/lupa/compare/v0.5.2...v0.6.0) (2026-07-22)


### Bug Fixes

* report plugin lifecycle hook errors to exceptions manager ([f6b51f0](https://github.com/pawel-up/lupa/commit/f6b51f07120f267976f55c3f4767c8d2b702aa44))


### Features

* expose fixture method on TestContext for better lifecycle management ([68714b4](https://github.com/pawel-up/lupa/commit/68714b496c610ba9f4f9882a7828b3c1771374b4))
* implement configurable retry backoff strategies and per-suite concurrency settings ([ae2b571](https://github.com/pawel-up/lupa/commit/ae2b571870f3dab472a0895021af60cfe47dd2a7))
* implement test result caching to skip redundant executions in watch mode ([04b1c54](https://github.com/pawel-up/lupa/commit/04b1c54ab9e3340b89366d1ddaf60df59dfce324))
* support per-suite concurrency overrides in TestPoolManager ([10f8fd9](https://github.com/pawel-up/lupa/commit/10f8fd91a2f9f75015b6ac4b46bde56d432b736f))

## [0.5.2](https://github.com/pawel-up/lupa/compare/v0.5.1...v0.5.2) (2026-07-04)


### Bug Fixes

* make runner end methods idempotent to prevent multiple runner:end events ([a95c5e4](https://github.com/pawel-up/lupa/commit/a95c5e40036833f44cd00382abe2bc61a9060860))

## [0.5.1](https://github.com/pawel-up/lupa/compare/v0.5.0...v0.5.1) (2026-06-30)


### Bug Fixes

* runner shutdown reliability and prevent concurrent execution during file watcher changes ([a4d0bd7](https://github.com/pawel-up/lupa/commit/a4d0bd77a60ef38738c52986151fa91481d44d31))
* update CLI test filtering ([0a256b3](https://github.com/pawel-up/lupa/commit/0a256b3fe1455a452956ae2846ee7e664129aa94))

# [0.5.0](https://github.com/pawel-up/lupa/compare/v0.4.8...v0.5.0) (2026-06-24)


### Bug Fixes

* enforce process exit in list command and optimize progress bar string construction ([0d35190](https://github.com/pawel-up/lupa/commit/0d351904ed25f1f9a6432d7f8615b13549d9033c))
* normalize test aggregate counts by browser count in reporter summary ([dbb18b6](https://github.com/pawel-up/lupa/commit/dbb18b63bb342ba751ef5d424f44ad075f9b7339))
* resolve Vite 8 import keyword regression and include import errors in test aggregates ([a515d40](https://github.com/pawel-up/lupa/commit/a515d40e45fe43e7ca37082f490a55c65ac454af))


### Features

* configure watch ignore patterns and explicitly disable watching ([d099481](https://github.com/pawel-up/lupa/commit/d099481f543b00f766577cb5f72b2c41eaa8dc17))

## [0.4.7](https://github.com/pawel-up/lupa/compare/v0.4.6...v0.4.7) (2026-06-07)


### Bug Fixes

* add dragTo locator action and createFileDragEvent testing helper ([36aa589](https://github.com/pawel-up/lupa/commit/36aa589759c9ae210ff136b94bc1563894e6ec46))
* add emulation command suite for viewport, media, geolocation, permissions, and offline state ([1b7aaed](https://github.com/pawel-up/lupa/commit/1b7aaeda1069c5128aa5e667233da6f1727a9bfa))
* add screenshot command for full-page and element-specific captures ([af6bf0b](https://github.com/pawel-up/lupa/commit/af6bf0ba4fd1a181b845d66cdacd68139bbfd89d))
* add selectOption support to Locator and deprecate the global command function ([0dcb2d3](https://github.com/pawel-up/lupa/commit/0dcb2d3e482565d507b9f7ebc05baa95cd1a384f))
* adding --pined to the list command filters ([6a25592](https://github.com/pawel-up/lupa/commit/6a25592af91a3f5a3e51cff2a4fc305ad82c8598))
* adding docs and skills ([2f6af8a](https://github.com/pawel-up/lupa/commit/2f6af8a4266ea458ad844025352bbd610cad7002))
* adding file discovery progress ([50cbce5](https://github.com/pawel-up/lupa/commit/50cbce5e5a87ce4910d7a140fade6313f0c49709))
* expand assertion rejects/doesNotReject with browser-specific maps and pattern arrays ([86c2dad](https://github.com/pawel-up/lupa/commit/86c2dada2b1bf1a5b4f5efb536488fdc85f2d4ce))
* implement cookies command API for adding, retrieving, and clearing browser cookies ([f3da839](https://github.com/pawel-up/lupa/commit/f3da839b3956700a282fd95d95764c43d5967ffa))
* implement file upload support with new FileChooser service and locator.setInputFiles method ([60cda8d](https://github.com/pawel-up/lupa/commit/60cda8db72dca7655db5df01ffa4af2e390c7d39))
* implement keyboard commands and locator.pressSequentially action ([21cc315](https://github.com/pawel-up/lupa/commit/21cc3154bedb187bf8aae05043eb43f9385263a3))
* include browser name in error reports when running tests across multiple browsers ([9216f6c](https://github.com/pawel-up/lupa/commit/9216f6c35d809a05a82167fcaf6889f5e72f1c09))
* introduce Mouse command class for enhanced coordinate-based interaction ([e0f1191](https://github.com/pawel-up/lupa/commit/e0f1191eed591dec0539242dc9faccef0867afd7))
* progress rendered per browser ([794da61](https://github.com/pawel-up/lupa/commit/794da613ba194fc07e9d1ed74639f67b297b4596))
* remove allowUnknownOption from test and list CLI commands ([f1105d8](https://github.com/pawel-up/lupa/commit/f1105d84583b608c7cb6758ad334c9cdc2afaca6))
* update bail CLI options with layer validation and enable parallel execution configuration ([b775db2](https://github.com/pawel-up/lupa/commit/b775db2d6f3785766a4ec65acc56d95cfd4164c4))

## [0.4.6](https://github.com/pawel-up/lupa/compare/v0.4.5...v0.4.6) (2026-06-04)


### Bug Fixes

* add error handling and orchestrator notification for Vite server startup failures ([f9e2f51](https://github.com/pawel-up/lupa/commit/f9e2f51ee469511767459b28d549e5eb9f8706b9))
* implement automatic page reload for 504 errors in browser manager with a 3-attempt limit ([b0ee386](https://github.com/pawel-up/lupa/commit/b0ee38616114f2e776a158a8382018f81129f0fa))
* remove emittery from dependency include list ([f59f080](https://github.com/pawel-up/lupa/commit/f59f0806bd5461414b99c19f31a1baeef6a9525d))

## [0.4.4](https://github.com/pawel-up/lupa/compare/v0.4.3...v0.4.4) (2026-06-03)


### Bug Fixes

* a few improvements and optimizations ([0f6a72e](https://github.com/pawel-up/lupa/commit/0f6a72eaf9aa14d257f1b0cad6b834a2015bee4f))
* fixing vite preload ([b4905f0](https://github.com/pawel-up/lupa/commit/b4905f06c6c2c186dae54582015d692dff86cc33))
* sanitize process forked environments in integration tests ([1711672](https://github.com/pawel-up/lupa/commit/171167231b0e9224c8b2e96f17fa7503a67998f3))

## [0.4.2](https://github.com/pawel-up/lupa/compare/v0.4.1...v0.4.2) (2026-06-02)


### Bug Fixes

* upgrading c8 ([6e106fb](https://github.com/pawel-up/lupa/commit/6e106fb2760c1d080720bc2aaefdf74f5779f3ee))

## [0.4.1](https://github.com/pawel-up/lupa/compare/v0.4.0...v0.4.1) (2026-06-02)


### Bug Fixes

* **coverage:** ignore class signatures and fields with initializers ([0e73444](https://github.com/pawel-up/lupa/commit/0e734444eca2d72c170717d57640978c425ded27))

# [0.4.0](https://github.com/pawel-up/lupa/compare/v0.3.12...v0.4.0) (2026-06-02)


### Features

* **coverage:** filter TS non-executable lines ([ea40503](https://github.com/pawel-up/lupa/commit/ea40503de36427eeb9b3f0996c3a786cd4bd02f0)), closes [istanbuljs/v8-to-istanbul#266](https://github.com/istanbuljs/v8-to-istanbul/issues/266)

## [0.3.12](https://github.com/pawel-up/lupa/compare/v0.3.11...v0.3.12) (2026-06-02)


### Bug Fixes

* conditionally enable full coverage collection based on include pattern ([6e2ec41](https://github.com/pawel-up/lupa/commit/6e2ec41c569d6bcd1b081a8e423124976626d2b5))

## [0.3.11](https://github.com/pawel-up/lupa/compare/v0.3.10...v0.3.11) (2026-06-02)


### Bug Fixes

* replace istanbul with c8 for native V8 coverage collection in browser tests ([934060d](https://github.com/pawel-up/lupa/commit/934060db924d9ea7f7cd8584c2fbff7943b0727a))

## [0.3.10](https://github.com/pawel-up/lupa/compare/v0.3.9...v0.3.10) (2026-06-02)


### Bug Fixes

* fixes [#26](https://github.com/pawel-up/lupa/issues/26) search commands ([cbb2570](https://github.com/pawel-up/lupa/commit/cbb2570bae72ebb2756ec4f9635461e01629ad25))
* restoring running suites ([2b081f6](https://github.com/pawel-up/lupa/commit/2b081f60b5570b5f28e636e7c445a75843d590ca))

## [0.3.9](https://github.com/pawel-up/lupa/compare/v0.3.8...v0.3.9) (2026-06-02)


### Bug Fixes

* updating depednencies ([8227b3a](https://github.com/pawel-up/lupa/commit/8227b3a53d87486210818c7861706c8f26e3186a))

## [0.3.8](https://github.com/pawel-up/lupa/compare/v0.3.7...v0.3.8) (2026-06-02)


### Bug Fixes

* implement priority and exclusion options for test suites ([246ca7f](https://github.com/pawel-up/lupa/commit/246ca7f22d27433a572c09a235cbbb8b2fcc525c))
* update plugin documentation and enhance telemetry event handling ([9ef8a8a](https://github.com/pawel-up/lupa/commit/9ef8a8afc7a78b40cfffd50c4d3663b9ae99e403))

## [0.3.7](https://github.com/pawel-up/lupa/compare/v0.3.6...v0.3.7) (2026-05-23)


### Bug Fixes

* fixed file end reporting ([510326f](https://github.com/pawel-up/lupa/commit/510326f579d1e4ab553f2f12999200fe02b90edc))
* progress bar render below the console log ([22fa247](https://github.com/pawel-up/lupa/commit/22fa24784edc95dc6ce46de6744f4fe740a17299))
* rename meta fileName property to file and ignore skills directory in knip configuration ([739a94e](https://github.com/pawel-up/lupa/commit/739a94e6efb318e0cf61bbd3905b845f61caf880))
* when defining `--files` CLI option the focus should only see that file ([6d6dcfb](https://github.com/pawel-up/lupa/commit/6d6dcfb93c2ecd4562531bc5a88f095a3f2fabf5))

## [0.3.6](https://github.com/pawel-up/lupa/compare/v0.3.5...v0.3.6) (2026-05-22)


### Bug Fixes

* fixing compilation time error reporting ([94b7a53](https://github.com/pawel-up/lupa/commit/94b7a538a6a2f6fc4223985b5092b552979119fb))
* fixing formatting error ([7980d8e](https://github.com/pawel-up/lupa/commit/7980d8eb32e86322ff9e25c6c450ac00ec504a5c))
* updating SKILLS file ([165e834](https://github.com/pawel-up/lupa/commit/165e834504627deb9253f4af77c6af9c9a2a3577))

## [0.3.5](https://github.com/pawel-up/lupa/compare/v0.3.4...v0.3.5) (2026-05-21)


### Bug Fixes

* error stack in setTimeout ([6a029ca](https://github.com/pawel-up/lupa/commit/6a029ca8f27b213ff06f4ff384e5ff4bd79dd32d))
* fixing CORS in the network mock ([444ec48](https://github.com/pawel-up/lupa/commit/444ec48bc25898f8d5d7bc488730e8fc2ddef45a))
* fixing import error reporting ([412b47a](https://github.com/pawel-up/lupa/commit/412b47a28ea87fcf80e9249ea4fe5ab9648c3580))
* printing multi string console logs ([0328478](https://github.com/pawel-up/lupa/commit/0328478ccdef09eacfc8e0d17199c5403e678fd0))
* rejects/throws asserts return the exception ([b33bf6e](https://github.com/pawel-up/lupa/commit/b33bf6e88af37206aac176d435a6b9760840dd46))
* setting methods on the request matcher ([267703b](https://github.com/pawel-up/lupa/commit/267703be142354649402cf0c9037bc01a0c0e73b))

## [0.3.4](https://github.com/pawel-up/lupa/compare/v0.3.3...v0.3.4) (2026-05-20)


### Bug Fixes

* fixing Lupa plugins ([a4f368a](https://github.com/pawel-up/lupa/commit/a4f368a5511b8ddb05e090b7e811c4c7de34268b))
* removing unused config options ([650769e](https://github.com/pawel-up/lupa/commit/650769e1c1006c65b00694b8292b5e0750df68be))

## [0.3.3](https://github.com/pawel-up/lupa/compare/v0.3.2...v0.3.3) (2026-05-20)


### Bug Fixes

* adding GA to the docs page ([d38c5f4](https://github.com/pawel-up/lupa/commit/d38c5f4a87fc799d84d5d735884639ab42ee27fa))

## [0.3.2](https://github.com/pawel-up/lupa/compare/v0.3.1...v0.3.2) (2026-05-20)


### Bug Fixes

* docs under getlupa.dev ([c877ac2](https://github.com/pawel-up/lupa/commit/c877ac22557010492ab6eba8ce6e070f9c145b4c))

## [0.3.1](https://github.com/pawel-up/lupa/compare/v0.3.0...v0.3.1) (2026-05-20)


### Bug Fixes

* fixes [#25](https://github.com/pawel-up/lupa/issues/25)  reporters concurrency leak ([166d65c](https://github.com/pawel-up/lupa/commit/166d65c2ba931fafb5e1e15ee9322b03e6f8a515))

# [0.3.0](https://github.com/pawel-up/lupa/compare/v0.2.3...v0.3.0) (2026-05-20)


### Bug Fixes

* fixes [#20](https://github.com/pawel-up/lupa/issues/20) invalid init templates ([8211fac](https://github.com/pawel-up/lupa/commit/8211faca71ed73c4c922133cc75dedd19fc41db5))
* fixes [#21](https://github.com/pawel-up/lupa/issues/21) overriding reporters through the CLI ([55e3c24](https://github.com/pawel-up/lupa/commit/55e3c249a2ed2f73e5bb25e4b9106988cf14db5f))
* fixes [#22](https://github.com/pawel-up/lupa/issues/22) add browser reporter ([943e387](https://github.com/pawel-up/lupa/commit/943e3875da55315e8ba6a4dcc8936be183f700c8))
* fixing PR reported errors ([65bd238](https://github.com/pawel-up/lupa/commit/65bd2384b1e8f284c4c70c2d5990c8b1cdb55f04))
* json reporter returns all errors ([474cd65](https://github.com/pawel-up/lupa/commit/474cd65469c0f0e784abfa363540d5985231f64a))
* no nav errors when closing in debug mode ([4e67b68](https://github.com/pawel-up/lupa/commit/4e67b688cd9be2a41381e5b2ec52eab330ebb0ad))


### Features

* trigger minor release for version 0.3 ([89d7ae7](https://github.com/pawel-up/lupa/commit/89d7ae726fd2f4e58fdad63710d5f54fabd21b2a))

## [0.2.3](https://github.com/pawel-up/lupa/compare/v0.2.2...v0.2.3) (2026-05-20)


### Bug Fixes

* add required optimizeDeps configuration ([#18](https://github.com/pawel-up/lupa/issues/18)) ([28fcebd](https://github.com/pawel-up/lupa/commit/28fcebd784e4c88fef44cce51e9663a5ec03f069))

## [0.2.2](https://github.com/pawel-up/lupa/compare/v0.2.1...v0.2.2) (2026-05-19)


### Bug Fixes

* fixes [#23](https://github.com/pawel-up/lupa/issues/23) no files in the debug mode ([911aa4f](https://github.com/pawel-up/lupa/commit/911aa4f7b26f6373c8b456e7ccf0eef3f17667e0))

## [0.2.1](https://github.com/pawel-up/lupa/compare/v0.2.0...v0.2.1) (2026-05-19)


### Bug Fixes

* adding support for test import error ([a523e75](https://github.com/pawel-up/lupa/commit/a523e75f9874a0e7cd83363c09fe36dc41a0eafd))

# [0.2.0](https://github.com/pawel-up/lupa/compare/v0.1.8...v0.2.0) (2026-05-19)


### Features

* add glob-like path matching convenience support for URLPattern in network interceptor ([996ed66](https://github.com/pawel-up/lupa/commit/996ed66daddab07f3afff43f665e5016ed5c3fbd))

## [0.1.8](https://github.com/pawel-up/lupa/compare/v0.1.7...v0.1.8) (2026-05-19)


### Bug Fixes

* the mock method now accepts different arguments ([c4f11ed](https://github.com/pawel-up/lupa/commit/c4f11ededc2808f89262b284d7ec51b9edf5eb36))

## [0.1.7](https://github.com/pawel-up/lupa/compare/v0.1.6...v0.1.7) (2026-05-19)


### Bug Fixes

* oneEvent accepts EventTarget ([5423b0f](https://github.com/pawel-up/lupa/commit/5423b0fd44e762d6fee20dc7d31ccee694c93cb7))

## [0.1.6](https://github.com/pawel-up/lupa/compare/v0.1.5...v0.1.6) (2026-05-19)


### Bug Fixes

* fixes [#16](https://github.com/pawel-up/lupa/issues/16) add network interception API ([b710737](https://github.com/pawel-up/lupa/commit/b710737fcdfeaa4c784d4cdc9fee63a315441f1a))
* fixing the mocking architecture ([d08ca55](https://github.com/pawel-up/lupa/commit/d08ca557a8387cbbf6a6d0a06b45687b49948a4f))

## [0.1.5](https://github.com/pawel-up/lupa/compare/v0.1.4...v0.1.5) (2026-05-18)


### Bug Fixes

* adding colors to the progress reporter ([a77e6fb](https://github.com/pawel-up/lupa/commit/a77e6fb98a867828913e2e9dd4077c5e1e41d4f1))
* fixes [#5](https://github.com/pawel-up/lupa/issues/5) files count in the focus mode ([04942e1](https://github.com/pawel-up/lupa/commit/04942e17176c7f53e8a0bf1699d630aae8d1f2cf))

## [0.1.4](https://github.com/pawel-up/lupa/compare/v0.1.3...v0.1.4) (2026-05-18)


### Bug Fixes

* the list command now applies filters from the refiner ([28fcca7](https://github.com/pawel-up/lupa/commit/28fcca763051835eaec90df96a97be2658684cb1))

## [0.1.3](https://github.com/pawel-up/lupa/compare/v0.1.2...v0.1.3) (2026-05-18)


### Bug Fixes

* decoupling the `--list` flag to the `list` command ([63c4cec](https://github.com/pawel-up/lupa/commit/63c4cecb03820324e3e8100df727c29cca7114a3))

## [0.1.2](https://github.com/pawel-up/lupa/compare/v0.1.1...v0.1.2) (2026-05-18)


### Bug Fixes

* fixing the CLI usage ([136f4ba](https://github.com/pawel-up/lupa/commit/136f4ba00d4dc95070f31989d38eb5748f72ca15))

## [0.1.1](https://github.com/pawel-up/lupa/compare/v0.1.0...v0.1.1) (2026-05-17)


### Bug Fixes

* fixing CI config ([23ec73d](https://github.com/pawel-up/lupa/commit/23ec73d42b6f09856e2289eb0b399e712fb6e83e))
* removing ref to the old scope ([57184e4](https://github.com/pawel-up/lupa/commit/57184e4bbcb1e746c34e57c71bed0d692b0636c2))

## [1.7.3](https://github.com/jarrodek/lupa/compare/v1.7.2...v1.7.3) (2026-05-16)


### Bug Fixes

* update dependencies and move playwright and trace-mapping to production dependencies ([29f9453](https://github.com/jarrodek/lupa/commit/29f94535a2e942bf10d295fe5e092a769b236500))

## [1.7.2](https://github.com/jarrodek/lupa/compare/v1.7.1...v1.7.2) (2026-05-16)


### Bug Fixes

* running the final output through console on non-TTY ([4d18b6c](https://github.com/jarrodek/lupa/commit/4d18b6c2f0c272ab8c5046b63186880079799162))

## [1.7.1](https://github.com/jarrodek/lupa/compare/v1.7.0...v1.7.1) (2026-05-16)


### Bug Fixes

* progress tracking has throttle on non-TTY ([0a18be8](https://github.com/jarrodek/lupa/commit/0a18be875c86f308641543037305d5be8238557e))

# [1.7.0](https://github.com/jarrodek/lupa/compare/v1.6.0...v1.7.0) (2026-05-16)


### Features

* refactoring the runner for parallel running tests ([37b66ce](https://github.com/jarrodek/lupa/commit/37b66ce2780e04bbe44d5d5bb2823ed445c57e9b))

# [1.6.0](https://github.com/jarrodek/lupa/compare/v1.5.3...v1.6.0) (2026-05-16)


### Features

* fixture have render options ([0d05978](https://github.com/jarrodek/lupa/commit/0d05978232338dec119d09269e086e4492beeea6))

## [1.5.3](https://github.com/jarrodek/lupa/compare/v1.5.2...v1.5.3) (2026-05-15)


### Bug Fixes

* fixing custom event type definition ([00ee503](https://github.com/jarrodek/lupa/commit/00ee50323dea9e4ddd87d687361d096e7d88c5e4))

## [1.5.2](https://github.com/jarrodek/lupa/compare/v1.5.1...v1.5.2) (2026-05-15)


### Bug Fixes

* fixing types on helpers ([e995704](https://github.com/jarrodek/lupa/commit/e995704736a05ae07a61719969c8288c51edf6a2))

## [1.5.1](https://github.com/jarrodek/lupa/compare/v1.5.0...v1.5.1) (2026-05-15)


### Bug Fixes

* adding missing guides ([19f184c](https://github.com/jarrodek/lupa/commit/19f184cbe0348e41c2921106c97b16d8f1c1b299))

# [1.5.0](https://github.com/jarrodek/lupa/compare/v1.4.0...v1.5.0) (2026-05-15)


### Features

* add CLI support for init and skills ([43df3bd](https://github.com/jarrodek/lupa/commit/43df3bde760eb24b49bd17030485dd9f73c9c7fc))

# [1.4.0](https://github.com/jarrodek/lupa/compare/v1.3.1...v1.4.0) (2026-05-15)


### Features

* add commands for remote test control ([2761a33](https://github.com/jarrodek/lupa/commit/2761a33502e1cc99124b5f4406a8cdb168f4f8bf))
* extract browser log handling into a dedicated class ([c438be5](https://github.com/jarrodek/lupa/commit/c438be52828f795dded5894d5812ffd757c53ff2))

## [1.3.1](https://github.com/jarrodek/lupa/compare/v1.3.0...v1.3.1) (2026-05-15)


### Bug Fixes

* fixes [#1](https://github.com/jarrodek/lupa/issues/1) - fixture function to work in group setup ([46dea54](https://github.com/jarrodek/lupa/commit/46dea547df457f55d4bc3877b5f8c61758f8956d))
* fixes [#2](https://github.com/jarrodek/lupa/issues/2) - fixture should define type template ([1412df6](https://github.com/jarrodek/lupa/commit/1412df6e95f3b375d3f4c0a5926002ce0e03a808))
* fixes [#3](https://github.com/jarrodek/lupa/issues/3) - fixture should allow text templates ([fc982a5](https://github.com/jarrodek/lupa/commit/fc982a5a95f1819b657213f8c6629e2ad06af1d6))
* fixes [#4](https://github.com/jarrodek/lupa/issues/4) allow custom JS / CSS in the test harness ([b8a8f06](https://github.com/jarrodek/lupa/commit/b8a8f062e0c9d4d3d5a8ef05604a0be0e03ce54c))

# [1.3.0](https://github.com/jarrodek/lupa/compare/v1.2.0...v1.3.0) (2026-05-14)


### Bug Fixes

* resolve absolute path for testPlugins in integration fixtures using node:path ([87d8389](https://github.com/jarrodek/lupa/commit/87d83896af5d20a0fcfe91f266f3b62310c22d02))


### Features

* resolve test plugins for browser access and add global filesystem permissions ([d0cdb6e](https://github.com/jarrodek/lupa/commit/d0cdb6eac155839d9595d4b11a87e342bb254ebe))

# [1.2.0](https://github.com/jarrodek/lupa/compare/v1.1.0...v1.2.0) (2026-05-14)


### Features

* add dom.hasStyle assertion and async testing helpers, and update integration tests accordingly ([b69ef77](https://github.com/jarrodek/lupa/commit/b69ef7752f41a287bdbfe641aa4f45e2211fc863))
* implement native code coverage reporting using istanbul and nyc ([23426eb](https://github.com/jarrodek/lupa/commit/23426ebd91eff570eb1f93996269c045b3f2c05e))

# [1.1.0](https://github.com/jarrodek/lupa/compare/v1.0.0...v1.1.0) (2026-05-14)


### Features

* implement semantic DOM assertions with configurable element matching ([3324967](https://github.com/jarrodek/lupa/commit/3324967e4f4027ad5ddb25114552057bc4625400))

# 1.0.0 (2026-05-14)


### Features

* add lupa-testing skill documentation for framework test standards ([06db33e](https://github.com/jarrodek/lupa/commit/06db33ec77ae23d1f108586107dfad84013ff71d))
* add support for custom Vite configuration files via CLI and config options ([d6bc2a3](https://github.com/jarrodek/lupa/commit/d6bc2a3c81bc33d45f472b976494ee35fcc1a8a9))
* add support for custom Vite configuration in CLI and programmatic usage ([b6c7d0e](https://github.com/jarrodek/lupa/commit/b6c7d0edf7be0ec305398ca83ec133d853f6f77c))
* implement CI pipeline with GitHub Actions for linting, build, and cross-environment testing ([0ce1d23](https://github.com/jarrodek/lupa/commit/0ce1d23d3355a41109031f4c04281b5222d76bd5))
* integrate semantic-release for automated versioning and release workflows ([33382d6](https://github.com/jarrodek/lupa/commit/33382d67b674bbb4f513c17485c1f888b8ee434c))
* integrate TypeDoc for automated API documentation and GitHub Pages deployment ([fe8eee2](https://github.com/jarrodek/lupa/commit/fe8eee20530a8608c0525cc9bee4afb54b6b09d4))
* prioritize failed tests in file selection menu with color-coded console output ([7a84e06](https://github.com/jarrodek/lupa/commit/7a84e06d0496a7d5e5e38a69ebb5d30d87232f8b))
* replace full test suite re-run with event replay mechanism and enable devtools for Chromium debugging ([fc1a931](https://github.com/jarrodek/lupa/commit/fc1a9312b006e007426ee1ba358b9594992eb8d8))
