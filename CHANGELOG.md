# [0.6.0](https://github.com/stritti/nocodb-middleware/compare/v0.5.2...v0.6.0) (2026-07-05)

### Features

- configure JWT algorithms for external provider RSA/EC support ([#203](https://github.com/stritti/nocodb-middleware/issues/203)) ([3e5d0ba](https://github.com/stritti/nocodb-middleware/commit/3e5d0badd7141f530ddfad4492c1706856fdd0db))

## [1.1.3](https://github.com/stritti/nocodb-middleware/compare/nocodb-middleware-v1.1.2...nocodb-middleware-v1.1.3) (2026-12-28)


### Bug Fixes

* **deps:** bump axios from 1.22.0 to 1.23.0 in the http-client group ([#452](https://github.com/stritti/nocodb-middleware/issues/452)) ([9472233](https://github.com/stritti/nocodb-middleware/commit/9472233cc1e0f05a01d0c411eb3ce00986b005c0))
* **deps:** bump cache-manager ([#453](https://github.com/stritti/nocodb-middleware/issues/453)) ([16df613](https://github.com/stritti/nocodb-middleware/commit/16df613b906dea06fa361f9909cf16bba9a26336))
* **deps:** bump sanitize-html ([#443](https://github.com/stritti/nocodb-middleware/issues/443)) ([4c8a9ea](https://github.com/stritti/nocodb-middleware/commit/4c8a9ea56ab28f3c33c2d7f13db8866eb7179d2e))
* **deps:** bump the nestjs group with 11 updates ([#451](https://github.com/stritti/nocodb-middleware/issues/451)) ([1de1d05](https://github.com/stritti/nocodb-middleware/commit/1de1d050dfcbccca9f6503918e432ee99af641ab))
* **deps:** bump the nestjs group with 4 updates ([#441](https://github.com/stritti/nocodb-middleware/issues/441)) ([5d4b53e](https://github.com/stritti/nocodb-middleware/commit/5d4b53ecbd61c903a6af8043828a85de0c1dfc06))
* **deps:** bump the opentelemetry group with 5 updates ([#442](https://github.com/stritti/nocodb-middleware/issues/442)) ([444f14a](https://github.com/stritti/nocodb-middleware/commit/444f14a6676a0491c9918661053994009eef1ef6))

## [1.1.2](https://github.com/stritti/nocodb-middleware/compare/nocodb-middleware-v1.1.1...nocodb-middleware-v1.1.2) (2026-12-14)


### Bug Fixes

* **deps:** bump express-rate-limit ([#430](https://github.com/stritti/nocodb-middleware/issues/430)) ([8da992a](https://github.com/stritti/nocodb-middleware/commit/8da992ac5c86197303d15dfcc4883e8fa24fe969))
* **deps:** bump helmet from 8.3.0 to 9.0.0 ([#434](https://github.com/stritti/nocodb-middleware/issues/434)) ([a80deac](https://github.com/stritti/nocodb-middleware/commit/a80deac9d8de2825180b09b9bfdfa827b615e5b6))

## [1.1.1](https://github.com/stritti/nocodb-middleware/compare/nocodb-middleware-v1.1.0...nocodb-middleware-v1.1.1) (2026-12-08)


### Bug Fixes

* **nocodb:** recognize junction-backed resource relations ([#428](https://github.com/stritti/nocodb-middleware/issues/428)) ([85e36d3](https://github.com/stritti/nocodb-middleware/commit/85e36d3e8a35bf8f619554f5d0a5d180119b7566))

## [1.1.0](https://github.com/stritti/nocodb-middleware/compare/nocodb-middleware-v1.0.0...nocodb-middleware-v1.1.0) (2026-12-08)


### Features

* **public-read:** link resource configuration tables ([#425](https://github.com/stritti/nocodb-middleware/issues/425)) ([327287f](https://github.com/stritti/nocodb-middleware/commit/327287f0006a41f0de3460c44ff8b12bb2bb124b))


### Bug Fixes

* **nocodb:** restrict table prefixes to middleware system tables ([#426](https://github.com/stritti/nocodb-middleware/issues/426)) ([b84546a](https://github.com/stritti/nocodb-middleware/commit/b84546a4c51060f5e2b8a8c44b743c1000129f4f))

## [1.0.0](https://github.com/stritti/nocodb-middleware/compare/nocodb-middleware-v0.8.1...nocodb-middleware-v1.0.0) (2026-12-07)


### ⚠ BREAKING CHANGES

* **auth:** deployments with a JWT_SECRET shorter than 32 bytes or a mixed EXTERNAL_JWT_ALGORITHMS list fail at startup.

### Features

* **ci:** publish release images to GHCR ([#423](https://github.com/stritti/nocodb-middleware/issues/423)) ([f3cc9ae](https://github.com/stritti/nocodb-middleware/commit/f3cc9aec8a70b1ef2aa1fce0661e777c71c3a2f5))
* configure public read resources through NocoDB ([#387](https://github.com/stritti/nocodb-middleware/issues/387)) ([ce5f7cf](https://github.com/stritti/nocodb-middleware/commit/ce5f7cfada1e2f41378f18ce4e9390c4f5aef016))


### Bug Fixes

* **auth:** enforce strong JWT secrets and a single algorithm family ([#398](https://github.com/stritti/nocodb-middleware/issues/398)) ([71d1f26](https://github.com/stritti/nocodb-middleware/commit/71d1f264a28f616817bf5630b4cee9a2dc023835))
* **auth:** lock the bootstrap endpoint once an admin exists (M4) ([#400](https://github.com/stritti/nocodb-middleware/issues/400)) ([abc027c](https://github.com/stritti/nocodb-middleware/commit/abc027c6d3c46da0a5b03dc2066c992cddd8a1ef))
* **auth:** only link external identities to verified, unlinked, non-admin accounts ([#396](https://github.com/stritti/nocodb-middleware/issues/396)) ([6e28ed3](https://github.com/stritti/nocodb-middleware/commit/6e28ed35b1aa246ed922e3c4d98fc770997802dd))
* **auth:** resolve roles from user_roles instead of the JWT claim ([#395](https://github.com/stritti/nocodb-middleware/issues/395)) ([8682d75](https://github.com/stritti/nocodb-middleware/commit/8682d75f3032d7fd41387bcda2c8ff69b3e4915b))
* **ci:** restore release checks ([#422](https://github.com/stritti/nocodb-middleware/issues/422)) ([85999ca](https://github.com/stritti/nocodb-middleware/commit/85999caca93c5461c819c5c4834f42ac6096a4a1))
* **deps:** bump axios from 1.21.0 to 1.21.1 in the http-client group ([#380](https://github.com/stritti/nocodb-middleware/issues/380)) ([1a2f31c](https://github.com/stritti/nocodb-middleware/commit/1a2f31c92668bd505c79aee45ea7fa6ec4d78884))
* **deps:** bump axios from 1.21.1 to 1.22.0 in the http-client group ([#417](https://github.com/stritti/nocodb-middleware/issues/417)) ([509c692](https://github.com/stritti/nocodb-middleware/commit/509c69243c2c211de1988fe86e745a701fb56245))
* **deps:** bump express-rate-limit ([#404](https://github.com/stritti/nocodb-middleware/issues/404)) ([52a2385](https://github.com/stritti/nocodb-middleware/commit/52a23857a849ed7338c066447f1fa6163211ced2))
* **deps:** bump express-rate-limit from 8.7.2 to 8.7.3 ([#363](https://github.com/stritti/nocodb-middleware/issues/363)) ([eda676f](https://github.com/stritti/nocodb-middleware/commit/eda676ff5fa91b229323416b807056b958a2ea8c))
* **deps:** bump nestjs-pino from 5.3.1 to 5.3.2 in the logging group ([#405](https://github.com/stritti/nocodb-middleware/issues/405)) ([9b5105c](https://github.com/stritti/nocodb-middleware/commit/9b5105c419e28eedb90d96c0d47f7cbe9c7f3b9f))
* **deps:** bump the nestjs group across 1 directory with 11 updates ([#375](https://github.com/stritti/nocodb-middleware/issues/375)) ([eac0f3a](https://github.com/stritti/nocodb-middleware/commit/eac0f3ac9e2e9720fbb4c6e5dc98b2f5372da32b))
* **deps:** bump the nestjs group with 4 updates ([#378](https://github.com/stritti/nocodb-middleware/issues/378)) ([08cdf82](https://github.com/stritti/nocodb-middleware/commit/08cdf820878012aba8629aaa7b0eac8f37860670))
* **deps:** bump the nestjs group with 4 updates ([#403](https://github.com/stritti/nocodb-middleware/issues/403)) ([f25fafa](https://github.com/stritti/nocodb-middleware/commit/f25fafa1e906aea8a2921162be124ef7d1d5b353))
* **deps:** bump the nestjs group with 5 updates ([#389](https://github.com/stritti/nocodb-middleware/issues/389)) ([c1becc0](https://github.com/stritti/nocodb-middleware/commit/c1becc06334995aacba4cafbc4550a859f2b5bc2))
* **deps:** bump the nestjs group with 7 updates ([#408](https://github.com/stritti/nocodb-middleware/issues/408)) ([30ccb67](https://github.com/stritti/nocodb-middleware/commit/30ccb67ffe33cb1a001009a17692dba970599eac))
* **deps:** bump the opentelemetry group across 1 directory with 6 updates ([#374](https://github.com/stritti/nocodb-middleware/issues/374)) ([3b5bb3f](https://github.com/stritti/nocodb-middleware/commit/3b5bb3f530ba30083234b21e5cf46c730b68d1bd))
* **deps:** bump the opentelemetry group with 5 updates ([#379](https://github.com/stritti/nocodb-middleware/issues/379)) ([726159b](https://github.com/stritti/nocodb-middleware/commit/726159b56b79242cf16418fbd00d14cfe13da910))
* **deps:** bump the opentelemetry group with 5 updates ([#416](https://github.com/stritti/nocodb-middleware/issues/416)) ([13b28a2](https://github.com/stritti/nocodb-middleware/commit/13b28a272a537c316f943b2f74c67650343dc48c))
* **deps:** bump the security group with 2 updates ([#381](https://github.com/stritti/nocodb-middleware/issues/381)) ([2112275](https://github.com/stritti/nocodb-middleware/commit/2112275a7f34aa7c90721c1fa4357d80cda389a5))
* **docker:** bind NocoDB port to loopback only ([#393](https://github.com/stritti/nocodb-middleware/issues/393)) ([10461b2](https://github.com/stritti/nocodb-middleware/commit/10461b222b5ba506b16e99038ffa167a3508d2a3))
* **nocodb:** redact the API token from failed request errors ([#399](https://github.com/stritti/nocodb-middleware/issues/399)) ([9e7cffb](https://github.com/stritti/nocodb-middleware/commit/9e7cffb48b21702df2e3b30b54b0159c4aef5857))
* **permissions:** never apply wildcard scopes to system tables ([#394](https://github.com/stritti/nocodb-middleware/issues/394)) ([2864298](https://github.com/stritti/nocodb-middleware/commit/28642982ee5ccf8097cdaa616bf0513072262875))
* **permissions:** shorten the permission cache TTL to 60 s and make it configurable (M6) ([#402](https://github.com/stritti/nocodb-middleware/issues/402)) ([ba6edb7](https://github.com/stritti/nocodb-middleware/commit/ba6edb722c3a6dbac8a9c9e3c60dbeda721e7c79))
* **rate-limit:** limit per user after authentication and support trust proxy ([#397](https://github.com/stritti/nocodb-middleware/issues/397)) ([d15af96](https://github.com/stritti/nocodb-middleware/commit/d15af967afa42dbf476abd52453cbe740d7bc7f4))

## [0.8.1](https://github.com/stritti/nocodb-middleware/compare/nocodb-middleware-v0.8.0...nocodb-middleware-v0.8.1) (2026-11-02)


### Bug Fixes

* **deps:** bump @opentelemetry/semantic-conventions ([#335](https://github.com/stritti/nocodb-middleware/issues/335)) ([0c9eda4](https://github.com/stritti/nocodb-middleware/commit/0c9eda472eb5808c2d1c0447434db6f0731f3262))
* **deps:** bump axios from 1.20.0 to 1.21.0 ([#340](https://github.com/stritti/nocodb-middleware/issues/340)) ([548d7a5](https://github.com/stritti/nocodb-middleware/commit/548d7a585c2fbb68f45916e168c98cf44eb0b0a5))
* **deps:** bump express-rate-limit from 8.7.1 to 8.7.2 ([#341](https://github.com/stritti/nocodb-middleware/issues/341)) ([39ddecd](https://github.com/stritti/nocodb-middleware/commit/39ddecdacb6257f585facdf8b03e25bc55ba06a2))
* **deps:** bump the nestjs group with 8 updates ([#332](https://github.com/stritti/nocodb-middleware/issues/332)) ([3f7aaf4](https://github.com/stritti/nocodb-middleware/commit/3f7aaf4ea204da5fa0f7d49b66e46e8900521b3a))

## [0.8.0](https://github.com/stritti/nocodb-middleware/compare/nocodb-middleware-v0.7.0...nocodb-middleware-v0.8.0) (2026-10-22)


### Features

* **auth:** require JWT on all routes by default with @Public() opt-out ([#288](https://github.com/stritti/nocodb-middleware/issues/288)) ([3e56387](https://github.com/stritti/nocodb-middleware/commit/3e563876623094b09f38d7f4942f6b6bfffe6816))
* **client:** add RecordsService for the data API ([#290](https://github.com/stritti/nocodb-middleware/issues/290)) ([4478be6](https://github.com/stritti/nocodb-middleware/commit/4478be6bb61c5105eb44dffcea0a3d16c618bc83))
* **data:** add generic record API with per-table authorization ([#289](https://github.com/stritti/nocodb-middleware/issues/289)) ([c4d955c](https://github.com/stritti/nocodb-middleware/commit/c4d955c0548cf54e97025736eb0f43f0e0cdde59))


### Bug Fixes

* **deps:** resolve npm audit findings in production dependencies ([#283](https://github.com/stritti/nocodb-middleware/issues/283)) ([5b13507](https://github.com/stritti/nocodb-middleware/commit/5b1350734a80bb56f6cc212b435ed35637ff3958))
* **docs:** repair the docs workflow, which has not deployed for weeks ([#304](https://github.com/stritti/nocodb-middleware/issues/304)) ([113b520](https://github.com/stritti/nocodb-middleware/commit/113b52020be89aa50946914df324984206d10981))
* make the middleware work against NocoDB v3 + repair e2e suite and run it in CI ([#287](https://github.com/stritti/nocodb-middleware/issues/287)) ([1d652be](https://github.com/stritti/nocodb-middleware/commit/1d652bef498931dad673f03a86b45b8bd3808703))
* **nocodb:** only retry read requests on 5xx and network errors ([#286](https://github.com/stritti/nocodb-middleware/issues/286)) ([c100c63](https://github.com/stritti/nocodb-middleware/commit/c100c63f7ad779598cad40d34723f14b628ec11e))

## [0.7.0](https://github.com/stritti/nocodb-middleware/compare/nocodb-middleware-v0.6.1...nocodb-middleware-v0.7.0) (2026-10-21)


### Features

* add direct NocoDB user provisioning with pluggable IdP support ([#75](https://github.com/stritti/nocodb-middleware/issues/75)) ([07510c2](https://github.com/stritti/nocodb-middleware/commit/07510c223d6eda968c86090f46f5adf46c17f450))
* add input sanitization middleware for XSS prevention ([#191](https://github.com/stritti/nocodb-middleware/issues/191)) ([f26bd45](https://github.com/stritti/nocodb-middleware/commit/f26bd45a2cd3227407ea4c3003a05dafd6104ee8))
* add retry logic, E2E auth tests, and pagination for admin endpoints ([#98](https://github.com/stritti/nocodb-middleware/issues/98)) ([bd0b77b](https://github.com/stritti/nocodb-middleware/commit/bd0b77ba7f16e54b5b95efd0cbc45f1c93feefeb))
* add secure idempotent admin bootstrap flow. ([e256999](https://github.com/stritti/nocodb-middleware/commit/e25699901cab05edb85c775070e1b5e3f820f366))
* add security and deployment optimizations ([5f5e56c](https://github.com/stritti/nocodb-middleware/commit/5f5e56c5b0e697d3a13b09f493abe03072b368dc))
* add security and deployment optimizations ([8ceb4a3](https://github.com/stritti/nocodb-middleware/commit/8ceb4a328f4878d625bd01e56db3af8f313c6c74))
* add security and deployment optimizations with tests ([7212a77](https://github.com/stritti/nocodb-middleware/commit/7212a77d64f23bbbd53e67d1729cf4b42068d6bb))
* add SPA client library (nocodb-middleware-client) ([#129](https://github.com/stritti/nocodb-middleware/issues/129)) ([d93e54a](https://github.com/stritti/nocodb-middleware/commit/d93e54a6480b1f08dd95fc0fcb3390a44895d49c))
* add VitePress documentation site with GitHub Actions deployment workflow ([ac9b397](https://github.com/stritti/nocodb-middleware/commit/ac9b39711767622a2fc8c9f85aa9f92c1d901a9f))
* add vitepress-openapi plugin to publish OpenAPI spec in docs ([dd6469f](https://github.com/stritti/nocodb-middleware/commit/dd6469f823b33c55de058e2e623102b2faba8669))
* add XSS input sanitization and CORS hardening ([#97](https://github.com/stritti/nocodb-middleware/issues/97)) ([4afe6c5](https://github.com/stritti/nocodb-middleware/commit/4afe6c50c824926b7bbb551010bafb4ce0cf66c0))
* auto-generate openapi.yaml in CI, add CHANGELOG, implement Pino structured logging ([4c01f88](https://github.com/stritti/nocodb-middleware/commit/4c01f88f1dafc1c66c2939579678a8deb33e580a))
* **ci:** add code coverage reporting, coverage badge, and semver release pipeline ([22af9e2](https://github.com/stritti/nocodb-middleware/commit/22af9e29ae94b8c0940246d145288364c64d367b))
* **CI:** release please added ([7277752](https://github.com/stritti/nocodb-middleware/commit/7277752132702f6dd19e57d1638eea67ac100750))
* configure CacheModule with TTL and size limits ([#201](https://github.com/stritti/nocodb-middleware/issues/201)) ([50e22dc](https://github.com/stritti/nocodb-middleware/commit/50e22dce1a41b7751c35d366d5ad373a201774bf))
* configure JWT algorithms for external provider RSA/EC support ([#203](https://github.com/stritti/nocodb-middleware/issues/203)) ([3e5d0ba](https://github.com/stritti/nocodb-middleware/commit/3e5d0badd7141f530ddfad4492c1706856fdd0db))
* CORS configureable ([f81902d](https://github.com/stritti/nocodb-middleware/commit/f81902d7b0c446d0c04873401b844b2e93283fbc))
* extend tests to achieve &gt;80% code coverage ([5f77a0e](https://github.com/stritti/nocodb-middleware/commit/5f77a0ecb61a89e8bbe91ce5302ff7dfd064f497))
* initial version containing tests and CI/CD ([ecc0f38](https://github.com/stritti/nocodb-middleware/commit/ecc0f3889b13e9f52ab3a8aae9201621714a9a56))
* integrate OpenTelemetry distributed tracing ([89329da](https://github.com/stritti/nocodb-middleware/commit/89329da7b22f54f066648e228da9957c25f0420f))
* logging ([a8aba15](https://github.com/stritti/nocodb-middleware/commit/a8aba157b3ecef6363edfe507e48c5a358157fe6))
* openspec docs created ([fce6ca7](https://github.com/stritti/nocodb-middleware/commit/fce6ca70a9135bd2cfc935074f3e2ec04ed3b832))
* openspec init ([24f43ac](https://github.com/stritti/nocodb-middleware/commit/24f43ac88dbbe99db88e2fd36c6ee7ef68c200a6))
* product readiness improvements – security, OpenAPI spec, docs, Swagger annotations ([73ec2b9](https://github.com/stritti/nocodb-middleware/commit/73ec2b995ad9348ac0770beef22bb6690ccf0cd9))
* skills for nest.js added ([4b907bd](https://github.com/stritti/nocodb-middleware/commit/4b907bd9d900623bff67116c7c2d953211b33d5b))
* switch to @stritti/vitepress-plugin-openspec and fix MIT license footer ([d95e7b1](https://github.com/stritti/nocodb-middleware/commit/d95e7b1d3bbf8a217a7a1da777231c9d1f777911))
* upgrade all NocoDB API calls from v2 to v3 ([69407a7](https://github.com/stritti/nocodb-middleware/commit/69407a76532caa863668f4be3ce8bf253ac57e4f))
* vitepress added ([6ef23c8](https://github.com/stritti/nocodb-middleware/commit/6ef23c88f1bb1f2679315a261964214d050e231a))


### Bug Fixes

* address all Codex review comments for PR [#189](https://github.com/stritti/nocodb-middleware/issues/189) ([e98d6d2](https://github.com/stritti/nocodb-middleware/commit/e98d6d251e497024d2cc13d481a0c11c54452646))
* address code review – security scheme name, DTO @ApiProperty, Swagger decorators, generate:openapi script ([889053c](https://github.com/stritti/nocodb-middleware/commit/889053c45ecac574b55dec8fb40414e0f789c02b))
* address code review feedback - align security scheme, add @ApiProperty to DTOs, add Swagger decorators to controller, add generate:openapi script ([d2d47ac](https://github.com/stritti/nocodb-middleware/commit/d2d47ac7acd85d5b7c009989590c7f7979385aa5))
* address Codex review comments for PR [#189](https://github.com/stritti/nocodb-middleware/issues/189) ([5e8c52b](https://github.com/stritti/nocodb-middleware/commit/5e8c52b14a218b707f9590ea8b114f3f6862a692))
* address Codex review comments, linter warnings, GitGuardian alert, and merge conflicts ([#130](https://github.com/stritti/nocodb-middleware/issues/130)) ([a2d7e0e](https://github.com/stritti/nocodb-middleware/commit/a2d7e0e961c4418e2204c69126a01433c5f64cca))
* address lint and timer issues in test files ([d449daa](https://github.com/stritti/nocodb-middleware/commit/d449daaa7e3617f45b0e9927db225ab11e8217a0))
* address remaining Codex review comments ([42a49e4](https://github.com/stritti/nocodb-middleware/commit/42a49e4654d9dd807536fab218c663ac11e1a25f))
* address review comments on tracing bootstrap and non-Error rejection test ([e0159e0](https://github.com/stritti/nocodb-middleware/commit/e0159e01a1900ae07d58e89638a0c4f6add36140))
* align sdk-trace-base to v2 and fix Promise.reject generic types in spec ([b584d66](https://github.com/stritti/nocodb-middleware/commit/b584d666aa0d18208990068ea2481245de36f066))
* apply prettier formatting ([be154ef](https://github.com/stritti/nocodb-middleware/commit/be154ef92f283f2248b2be32979ae78da480f36e))
* apply prettier formatting to CHANGELOG.md ([d6839ee](https://github.com/stritti/nocodb-middleware/commit/d6839ee42c1c9dbf28094890d51ecad76c30ac82))
* **ci:** fix badges detached HEAD and update package-lock.json on release ([81b3c65](https://github.com/stritti/nocodb-middleware/commit/81b3c65654f108dfd6c481128dd8616a2a729ae8))
* **ci:** skip PR coverage comment for forked PRs to avoid 403 errors ([19fe9c6](https://github.com/stritti/nocodb-middleware/commit/19fe9c603258b0898a8ddc6d9dd2b50e74c2dc63))
* **ci:** use fallback npm install when npm ci fails ([08a4585](https://github.com/stritti/nocodb-middleware/commit/08a4585b83e44317d240cc79cb02bad6ac32ab52))
* coerce header values to string in NocoDbContextMiddleware ([4c6117f](https://github.com/stritti/nocodb-middleware/commit/4c6117f5d213c578e0d578b79dbf24a8f2f1b6db))
* correct version, complete Swagger docs, clean up unused DTO ([#209](https://github.com/stritti/nocodb-middleware/issues/209)) ([736f033](https://github.com/stritti/nocodb-middleware/commit/736f033ad00ed54e83bf62a75d2bcdf9df0e7ebd))
* **deps:** migrate middleware to NestJS 12 ([#280](https://github.com/stritti/nocodb-middleware/issues/280)) ([b202cbb](https://github.com/stritti/nocodb-middleware/commit/b202cbb4588dcb540964cd11ba167d08f4c20ca9))
* **deps:** resolve transitive dependency vulnerabilities ([#77](https://github.com/stritti/nocodb-middleware/issues/77)) ([94f371c](https://github.com/stritti/nocodb-middleware/commit/94f371c5dacd60329c030db71bf48c4024437018))
* exclude docs/ from NestJS TypeScript build to fix TS7016 error ([edc417e](https://github.com/stritti/nocodb-middleware/commit/edc417e07281c0ad3bc9454875c2bb9359abf7cf))
* format CHANGELOG.md to pass Prettier check ([#128](https://github.com/stritti/nocodb-middleware/issues/128)) ([db85818](https://github.com/stritti/nocodb-middleware/commit/db85818dc697b140d19889f7584f88e7811e7818))
* linter ([6143fe9](https://github.com/stritti/nocodb-middleware/commit/6143fe92bc237499976150e4ea8d4ac8c74ed6b9))
* make enforceRateLimit() concurrency-safe via promise chain (mutex) ([fee69f0](https://github.com/stritti/nocodb-middleware/commit/fee69f041bd17186c499c71dd5065bbab19b76e6))
* narrow module coverage exclusions to keep nocodb.module.ts in tracking ([a289230](https://github.com/stritti/nocodb-middleware/commit/a289230710320c6994809956d99c6f76e7a209ae))
* obsolete project_id removed ([1d4f4f9](https://github.com/stritti/nocodb-middleware/commit/1d4f4f9ce099eab94a7e22467e43bcd753cac53b))
* prevent NocoDB filter injection in findRoleByName() ([134d5b9](https://github.com/stritti/nocodb-middleware/commit/134d5b9a04218565298ab058878de0a666af3baa))
* project_id renamed to bas_id ([a78b71e](https://github.com/stritti/nocodb-middleware/commit/a78b71efe2f6706f862f2df535dab4ae26006118))
* remove obsolete code ([b1dee88](https://github.com/stritti/nocodb-middleware/commit/b1dee885be2150e7bddfe75488c8f2d273bc516b))
* remove obsolete tests ([b578408](https://github.com/stritti/nocodb-middleware/commit/b578408a25cb39616e23460845e4c2d7dd82e918))
* resolve ExampleRepository table ID via Meta API at startup ([7bf96ba](https://github.com/stritti/nocodb-middleware/commit/7bf96ba3d183cbacee6db166b6cc14d889c89337))
* resolve lint and build errors in security optimizations ([f297906](https://github.com/stritti/nocodb-middleware/commit/f297906e6f78cab6dbeb150bc7e9a8eee0e665d6))
* resolve lint errors in cors.config.spec.ts (replace require with ESM imports) ([2ab104c](https://github.com/stritti/nocodb-middleware/commit/2ab104ccd773766d7019ffba259253be5c7879c6))
* restore real timers in afterEach and fix rate-limit test assertions for nextAllowedTime behavior ([10325eb](https://github.com/stritti/nocodb-middleware/commit/10325eb1d3c3583bcaef7137d00e6f51c701168a))
* vitepress build errors - openapi.json, dead links, version script ([56991ee](https://github.com/stritti/nocodb-middleware/commit/56991eecb12700f1ae6b095d058ffc5242dafb29))


### Reverts

* restore vitepress-openapi integration (keep MIT license fix) ([cba4bcc](https://github.com/stritti/nocodb-middleware/commit/cba4bcc349c41676dc046304856a9b00c690309d))

## [0.5.2](https://github.com/stritti/nocodb-middleware/compare/v0.5.1...v0.5.2) (2026-07-05)

## [0.5.1](https://github.com/stritti/nocodb-middleware/compare/v0.5.0...v0.5.1) (2026-07-04)

# [0.5.0](https://github.com/stritti/nocodb-middleware/compare/v0.4.0...v0.5.0) (2026-07-04)

### Features

- configure CacheModule with TTL and size limits ([#201](https://github.com/stritti/nocodb-middleware/issues/201)) ([50e22dc](https://github.com/stritti/nocodb-middleware/commit/50e22dce1a41b7751c35d366d5ad373a201774bf))

# [0.4.0](https://github.com/stritti/nocodb-middleware/compare/v0.3.0...v0.4.0) (2026-06-24)

### Bug Fixes

- address all Codex review comments for PR [#189](https://github.com/stritti/nocodb-middleware/issues/189) ([e98d6d2](https://github.com/stritti/nocodb-middleware/commit/e98d6d251e497024d2cc13d481a0c11c54452646))
- address Codex review comments for PR [#189](https://github.com/stritti/nocodb-middleware/issues/189) ([5e8c52b](https://github.com/stritti/nocodb-middleware/commit/5e8c52b14a218b707f9590ea8b114f3f6862a692))
- address Codex review comments, linter warnings, GitGuardian alert, and merge conflicts ([#130](https://github.com/stritti/nocodb-middleware/issues/130)) ([a2d7e0e](https://github.com/stritti/nocodb-middleware/commit/a2d7e0e961c4418e2204c69126a01433c5f64cca))
- address remaining Codex review comments ([42a49e4](https://github.com/stritti/nocodb-middleware/commit/42a49e4654d9dd807536fab218c663ac11e1a25f))
- apply prettier formatting ([be154ef](https://github.com/stritti/nocodb-middleware/commit/be154ef92f283f2248b2be32979ae78da480f36e))
- **ci:** use fallback npm install when npm ci fails ([08a4585](https://github.com/stritti/nocodb-middleware/commit/08a4585b83e44317d240cc79cb02bad6ac32ab52))
- resolve lint and build errors in security optimizations ([f297906](https://github.com/stritti/nocodb-middleware/commit/f297906e6f78cab6dbeb150bc7e9a8eee0e665d6))
- resolve lint errors in cors.config.spec.ts (replace require with ESM imports) ([2ab104c](https://github.com/stritti/nocodb-middleware/commit/2ab104ccd773766d7019ffba259253be5c7879c6))

### Features

- add input sanitization middleware for XSS prevention ([#191](https://github.com/stritti/nocodb-middleware/issues/191)) ([f26bd45](https://github.com/stritti/nocodb-middleware/commit/f26bd45a2cd3227407ea4c3003a05dafd6104ee8))
- add security and deployment optimizations ([5f5e56c](https://github.com/stritti/nocodb-middleware/commit/5f5e56c5b0e697d3a13b09f493abe03072b368dc))
- add security and deployment optimizations ([8ceb4a3](https://github.com/stritti/nocodb-middleware/commit/8ceb4a328f4878d625bd01e56db3af8f313c6c74))
- add security and deployment optimizations with tests ([7212a77](https://github.com/stritti/nocodb-middleware/commit/7212a77d64f23bbbd53e67d1729cf4b42068d6bb))

# [0.3.0](https://github.com/stritti/nocodb-middleware/compare/v0.2.8...v0.3.0) (2026-05-22)

### Bug Fixes

- format CHANGELOG.md to pass Prettier check ([#128](https://github.com/stritti/nocodb-middleware/issues/128)) ([db85818](https://github.com/stritti/nocodb-middleware/commit/db85818dc697b140d19889f7584f88e7811e7818))

### Features

- add SPA client library (nocodb-middleware-client) ([#129](https://github.com/stritti/nocodb-middleware/issues/129)) ([d93e54a](https://github.com/stritti/nocodb-middleware/commit/d93e54a6480b1f08dd95fc0fcb3390a44895d49c))

## [0.2.9](https://github.com/stritti/nocodb-middleware/compare/v0.2.8...v0.2.9) (2026-05-21)

## [0.2.8](https://github.com/stritti/nocodb-middleware/compare/v0.2.6...v0.2.8) (2026-05-20)

## [0.2.7](https://github.com/stritti/nocodb-middleware/compare/v0.2.6...v0.2.7) (2026-05-20)

## [0.2.6](https://github.com/stritti/nocodb-middleware/compare/v0.2.5...v0.2.6) (2026-05-19)

## [0.2.5](https://github.com/stritti/nocodb-middleware/compare/v0.2.4...v0.2.5) (2026-05-19)

## [0.2.4](https://github.com/stritti/nocodb-middleware/compare/v0.2.0...v0.2.4) (2026-05-19)

## [0.2.3](https://github.com/stritti/nocodb-middleware/compare/v0.2.0...v0.2.3) (2026-05-14)

## [0.2.2](https://github.com/stritti/nocodb-middleware/compare/v0.2.0...v0.2.2) (2026-05-14)

## [0.2.1](https://github.com/stritti/nocodb-middleware/compare/v0.2.0...v0.2.1) (2026-05-14)

# [0.2.0](https://github.com/stritti/nocodb-middleware/compare/v0.1.0...v0.2.0) (2026-05-13)

### Features

- add retry logic, E2E auth tests, and pagination for admin endpoints ([#98](https://github.com/stritti/nocodb-middleware/issues/98)) ([bd0b77b](https://github.com/stritti/nocodb-middleware/commit/bd0b77ba7f16e54b5b95efd0cbc45f1c93feefeb))

# [0.1.0](https://github.com/stritti/nocodb-middleware/compare/v0.0.2...v0.1.0) (2026-05-13)

### Features

- add XSS input sanitization and CORS hardening ([#97](https://github.com/stritti/nocodb-middleware/issues/97)) ([4afe6c5](https://github.com/stritti/nocodb-middleware/commit/4afe6c50c824926b7bbb551010bafb4ce0cf66c0))

## 0.0.2 (2026-05-13)

### Bug Fixes

- address code review – security scheme name, DTO @ApiProperty, Swagger decorators, generate:openapi script ([889053c](https://github.com/stritti/nocodb-middleware/commit/889053c45ecac574b55dec8fb40414e0f789c02b))
- address code review feedback - align security scheme, add @ApiProperty to DTOs, add Swagger decorators to controller, add generate:openapi script ([d2d47ac](https://github.com/stritti/nocodb-middleware/commit/d2d47ac7acd85d5b7c009989590c7f7979385aa5))
- address lint and timer issues in test files ([d449daa](https://github.com/stritti/nocodb-middleware/commit/d449daaa7e3617f45b0e9927db225ab11e8217a0))
- address review comments on tracing bootstrap and non-Error rejection test ([e0159e0](https://github.com/stritti/nocodb-middleware/commit/e0159e01a1900ae07d58e89638a0c4f6add36140))
- align sdk-trace-base to v2 and fix Promise.reject generic types in spec ([b584d66](https://github.com/stritti/nocodb-middleware/commit/b584d666aa0d18208990068ea2481245de36f066))
- **ci:** fix badges detached HEAD and update package-lock.json on release ([81b3c65](https://github.com/stritti/nocodb-middleware/commit/81b3c65654f108dfd6c481128dd8616a2a729ae8))
- **ci:** skip PR coverage comment for forked PRs to avoid 403 errors ([19fe9c6](https://github.com/stritti/nocodb-middleware/commit/19fe9c603258b0898a8ddc6d9dd2b50e74c2dc63))
- coerce header values to string in NocoDbContextMiddleware ([4c6117f](https://github.com/stritti/nocodb-middleware/commit/4c6117f5d213c578e0d578b79dbf24a8f2f1b6db))
- **deps:** resolve transitive dependency vulnerabilities ([#77](https://github.com/stritti/nocodb-middleware/issues/77)) ([94f371c](https://github.com/stritti/nocodb-middleware/commit/94f371c5dacd60329c030db71bf48c4024437018))
- exclude docs/ from NestJS TypeScript build to fix TS7016 error ([edc417e](https://github.com/stritti/nocodb-middleware/commit/edc417e07281c0ad3bc9454875c2bb9359abf7cf))
- linter ([6143fe9](https://github.com/stritti/nocodb-middleware/commit/6143fe92bc237499976150e4ea8d4ac8c74ed6b9))
- make enforceRateLimit() concurrency-safe via promise chain (mutex) ([fee69f0](https://github.com/stritti/nocodb-middleware/commit/fee69f041bd17186c499c71dd5065bbab19b76e6))
- narrow module coverage exclusions to keep nocodb.module.ts in tracking ([a289230](https://github.com/stritti/nocodb-middleware/commit/a289230710320c6994809956d99c6f76e7a209ae))
- obsolete project_id removed ([1d4f4f9](https://github.com/stritti/nocodb-middleware/commit/1d4f4f9ce099eab94a7e22467e43bcd753cac53b))
- prevent NocoDB filter injection in findRoleByName() ([134d5b9](https://github.com/stritti/nocodb-middleware/commit/134d5b9a04218565298ab058878de0a666af3baa))
- project_id renamed to bas_id ([a78b71e](https://github.com/stritti/nocodb-middleware/commit/a78b71efe2f6706f862f2df535dab4ae26006118))
- remove obsolete code ([b1dee88](https://github.com/stritti/nocodb-middleware/commit/b1dee885be2150e7bddfe75488c8f2d273bc516b))
- remove obsolete tests ([b578408](https://github.com/stritti/nocodb-middleware/commit/b578408a25cb39616e23460845e4c2d7dd82e918))
- resolve ExampleRepository table ID via Meta API at startup ([7bf96ba](https://github.com/stritti/nocodb-middleware/commit/7bf96ba3d183cbacee6db166b6cc14d889c89337))
- restore real timers in afterEach and fix rate-limit test assertions for nextAllowedTime behavior ([10325eb](https://github.com/stritti/nocodb-middleware/commit/10325eb1d3c3583bcaef7137d00e6f51c701168a))
- vitepress build errors - openapi.json, dead links, version script ([56991ee](https://github.com/stritti/nocodb-middleware/commit/56991eecb12700f1ae6b095d058ffc5242dafb29))

### Features

- add direct NocoDB user provisioning with pluggable IdP support ([#75](https://github.com/stritti/nocodb-middleware/issues/75)) ([07510c2](https://github.com/stritti/nocodb-middleware/commit/07510c223d6eda968c86090f46f5adf46c17f450))
- add secure idempotent admin bootstrap flow. ([e256999](https://github.com/stritti/nocodb-middleware/commit/e25699901cab05edb85c775070e1b5e3f820f366))
- add VitePress documentation site with GitHub Actions deployment workflow ([ac9b397](https://github.com/stritti/nocodb-middleware/commit/ac9b39711767622a2fc8c9f85aa9f92c1d901a9f))
- add vitepress-openapi plugin to publish OpenAPI spec in docs ([dd6469f](https://github.com/stritti/nocodb-middleware/commit/dd6469f823b33c55de058e2e623102b2faba8669))
- auto-generate openapi.yaml in CI, add CHANGELOG, implement Pino structured logging ([4c01f88](https://github.com/stritti/nocodb-middleware/commit/4c01f88f1dafc1c66c2939579678a8deb33e580a))
- **ci:** add code coverage reporting, coverage badge, and semver release pipeline ([22af9e2](https://github.com/stritti/nocodb-middleware/commit/22af9e29ae94b8c0940246d145288364c64d367b))
- CORS configureable ([f81902d](https://github.com/stritti/nocodb-middleware/commit/f81902d7b0c446d0c04873401b844b2e93283fbc))
- extend tests to achieve >80% code coverage ([5f77a0e](https://github.com/stritti/nocodb-middleware/commit/5f77a0ecb61a89e8bbe91ce5302ff7dfd064f497))
- initial version containing tests and CI/CD ([ecc0f38](https://github.com/stritti/nocodb-middleware/commit/ecc0f3889b13e9f52ab3a8aae9201621714a9a56))
- integrate OpenTelemetry distributed tracing ([89329da](https://github.com/stritti/nocodb-middleware/commit/89329da7b22f54f066648e228da9957c25f0420f))
- logging ([a8aba15](https://github.com/stritti/nocodb-middleware/commit/a8aba157b3ecef6363edfe507e48c5a358157fe6))
- openspec docs created ([fce6ca7](https://github.com/stritti/nocodb-middleware/commit/fce6ca70a9135bd2cfc935074f3e2ec04ed3b832))
- openspec init ([24f43ac](https://github.com/stritti/nocodb-middleware/commit/24f43ac88dbbe99db88e2fd36c6ee7ef68c200a6))
- product readiness improvements – security, OpenAPI spec, docs, Swagger annotations ([73ec2b9](https://github.com/stritti/nocodb-middleware/commit/73ec2b995ad9348ac0770beef22bb6690ccf0cd9))
- skills for nest.js added ([4b907bd](https://github.com/stritti/nocodb-middleware/commit/4b907bd9d900623bff67116c7c2d953211b33d5b))
- switch to @stritti/vitepress-plugin-openspec and fix MIT license footer ([d95e7b1](https://github.com/stritti/nocodb-middleware/commit/d95e7b1d3bbf8a217a7a1da777231c9d1f777911))
- upgrade all NocoDB API calls from v2 to v3 ([69407a7](https://github.com/stritti/nocodb-middleware/commit/69407a76532caa863668f4be3ce8bf253ac57e4f))
- vitepress added ([6ef23c8](https://github.com/stritti/nocodb-middleware/commit/6ef23c88f1bb1f2679315a261964214d050e231a))

### Reverts

- restore vitepress-openapi integration (keep MIT license fix) ([cba4bcc](https://github.com/stritti/nocodb-middleware/commit/cba4bcc349c41676dc046304856a9b00c690309d))

## 0.0.1 (2026-04-06)

### Bug Fixes

- address code review – security scheme name, DTO @ApiProperty, Swagger decorators, generate:openapi script ([889053c](https://github.com/stritti/nocodb-middleware/commit/889053c45ecac574b55dec8fb40414e0f789c02b))
- address code review feedback - align security scheme, add @ApiProperty to DTOs, add Swagger decorators to controller, add generate:openapi script ([d2d47ac](https://github.com/stritti/nocodb-middleware/commit/d2d47ac7acd85d5b7c009989590c7f7979385aa5))
- address lint and timer issues in test files ([d449daa](https://github.com/stritti/nocodb-middleware/commit/d449daaa7e3617f45b0e9927db225ab11e8217a0))
- address review comments on tracing bootstrap and non-Error rejection test ([e0159e0](https://github.com/stritti/nocodb-middleware/commit/e0159e01a1900ae07d58e89638a0c4f6add36140))
- align sdk-trace-base to v2 and fix Promise.reject generic types in spec ([b584d66](https://github.com/stritti/nocodb-middleware/commit/b584d666aa0d18208990068ea2481245de36f066))
- **ci:** fix badges detached HEAD and update package-lock.json on release ([81b3c65](https://github.com/stritti/nocodb-middleware/commit/81b3c65654f108dfd6c481128dd8616a2a729ae8))
- **ci:** skip PR coverage comment for forked PRs to avoid 403 errors ([19fe9c6](https://github.com/stritti/nocodb-middleware/commit/19fe9c603258b0898a8ddc6d9dd2b50e74c2dc63))
- coerce header values to string in NocoDbContextMiddleware ([4c6117f](https://github.com/stritti/nocodb-middleware/commit/4c6117f5d213c578e0d578b79dbf24a8f2f1b6db))
- make enforceRateLimit() concurrency-safe via promise chain (mutex) ([fee69f0](https://github.com/stritti/nocodb-middleware/commit/fee69f041bd17186c499c71dd5065bbab19b76e6))
- narrow module coverage exclusions to keep nocodb.module.ts in tracking ([a289230](https://github.com/stritti/nocodb-middleware/commit/a289230710320c6994809956d99c6f76e7a209ae))
- prevent NocoDB filter injection in findRoleByName() ([134d5b9](https://github.com/stritti/nocodb-middleware/commit/134d5b9a04218565298ab058878de0a666af3baa))
- resolve ExampleRepository table ID via Meta API at startup ([7bf96ba](https://github.com/stritti/nocodb-middleware/commit/7bf96ba3d183cbacee6db166b6cc14d889c89337))
- restore real timers in afterEach and fix rate-limit test assertions for nextAllowedTime behavior ([10325eb](https://github.com/stritti/nocodb-middleware/commit/10325eb1d3c3583bcaef7137d00e6f51c701168a))

### Features

- **ci:** add code coverage reporting, coverage badge, and semver release pipeline ([22af9e2](https://github.com/stritti/nocodb-middleware/commit/22af9e29ae94b8c0940246d145288364c64d367b))
- extend tests to achieve >80% code coverage ([5f77a0e](https://github.com/stritti/nocodb-middleware/commit/5f77a0ecb61a89e8bbe91ce5302ff7dfd064f497))
- initial version containing tests and CI/CD ([ecc0f38](https://github.com/stritti/nocodb-middleware/commit/ecc0f3889b13e9f52ab3a8aae9201621714a9a56))
- integrate OpenTelemetry distributed tracing ([89329da](https://github.com/stritti/nocodb-middleware/commit/89329da7b22f54f066648e228da9957c25f0420f))
- product readiness improvements – security, OpenAPI spec, docs, Swagger annotations ([73ec2b9](https://github.com/stritti/nocodb-middleware/commit/73ec2b995ad9348ac0770beef22bb6690ccf0cd9))
- upgrade all NocoDB API calls from v2 to v3 ([69407a7](https://github.com/stritti/nocodb-middleware/commit/69407a76532caa863668f4be3ce8bf253ac57e4f))
