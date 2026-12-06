# Release Readiness

The ACM CIT website went live on **6 December 2026** at [cit.acm.org](https://cit.acm.org/). [ACM CIT Website v1.0.0](https://github.com/ACM-CIT/acm-cit-website/releases/tag/v1.0.0) is the immutable release in this public repository.

| Released item          | Verified identity                                                  |
| ---------------------- | ------------------------------------------------------------------ |
| Application commit     | `f7ee9a1f582da48fbb61ed1cfcdc30d707835971`                         |
| Git tree               | `7e4608f254059e61a76a2c16234bede8adad5077`                         |
| Annotated tag object   | `8bee6d4ab35feaacfe5bbbbb158e1e9febb955dd`                         |
| Deployment ZIP SHA-256 | `6af3f6172584e2e092d75a704589ff40905a948d4b202edf181b123a10037b61` |

The release contains the exact 512-file ZIP, its checksum sidecar, and detached `SHA256SUMS`. The tag, downloaded assets, and release attestation were verified. Build provenance separately binds the export to the pinned Linux toolchain, lockfile and manifests. Documentation-only changes do not alter the deployed application.

## Technical and browser acceptance

- The staging qualifier recorded `PASS=17 OBSERVATION=1 FAIL=2 SKIP=0 NOT_VERIFIED=1`. The two ACME failures were reconciled through direct, unauthenticated HTTP 200 and exact-body checks with extensionless token paths on both staging hostnames. Independent WSL checks verified complete input consumption and decoded SHA-256 parity on all 11 Brotli chunks. Preserve the original qualifier exit status and the follow-up evidence separately.
- The owner recorded successful inode-preserving activation, 54 external production smoke requests across both hostnames, and successful HTTP-01 challenge delivery and probe cleanup. Keep exact hosting paths, terminal transcripts, and recovery details in restricted operational records.
- DEPLOY-05C recorded **PASS WITH OBSERVATIONS** across 12 production URLs and 23 page-viewport audits. Headless Chrome and SwiftShader WebGL2 exercised all three immersive experiences. The sampled scope showed zero runtime JavaScript errors, CSP violations, broken images after scrolling, or horizontal overflow. Gallery keyboard controls and focus restoration and the contact draft workflow were also verified.
- Three non-blocking P3 observations remain. Chrome’s automatic `/favicon.ico` request returns 404. Chronicle’s first **Next exhibit** click from overview selects the exhibit already shown before another click advances it. The emulated mobile drawer shows faint background text through the panel.

Desktop, tablet and mobile-size viewports were checked in Chrome. Physical mobile/tablet hardware, Safari/iOS WebKit, device-native email handoff and full manual WCAG 2.2 AA conformance remain outside the evidence. The frozen Linux browser suite recorded 94 passes and 20 viewport-scoped skips.

## Release policy and follow-up

- The [Decision 001 amendment](docs/decisions/001-initial-release-amendment.md) enforces `< 40,000 B` raw HTML and `< 150,000 B` gzip / `< 130,000 B` Brotli for initial external route JavaScript. Verified release maxima were 39,425 B, 147,264 B, and 126,162 B respectively. Dynamic LiteSpeed Brotli transfer and the longer-term `< 100,000 B` objective remain separate optimization work.
- Keep [Dependabot #1](SECURITY.md#development-dependency-triage) open for a separate development dependency update.
- The repository is public with institutional authorization under the [asset notices](ASSET-NOTICES.md), while GitHub secret scanning, push protection, Dependabot security updates, and `main` branch protection (requiring pull requests and CI) are active. Verification of current officer terms, withheld media and legacy contact ownership remains institutional work.
- Track actual certificate renewal separately from successful ACME challenge delivery. Check `www.cit.acm.org` DNS and TLS independently from the canonical URL and hosting alias.
- Use the [deployment guide](DEPLOYMENT.md) and [handover](docs/handover.md) for owner assignments, monitoring, restoration rehearsals and retained recovery evidence.
