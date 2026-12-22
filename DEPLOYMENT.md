# Deployment and rollback

The ACM CIT website serves the immutable [v1.1.0 release](https://github.com/ACM-CIT/acm-cit-website/releases/tag/v1.1.0) at [cit.acm.org](https://cit.acm.org/) (deployed **22 December 2026**; initial launch on **6 December 2026** used [v1.0.0](https://github.com/ACM-CIT/acm-cit-website/releases/tag/v1.0.0)). [Release readiness](RELEASE-READINESS.md) records the source, artifact hashes and acceptance scope.

## Target environment

Production serves the Linux static export on cPanel/LiteSpeed using the packaged `.htaccess`. The host serves static files without a Node.js runtime, database, or request-time application service. GitHub Actions validates source and artifacts. Each production cutover is owner-operated under separate authorization and a restricted operational runbook.

## Build and package

For future application releases, use the verified source commit, Node.js 24.22.3 and npm 12.2.3 on Ubuntu Linux x64 and a case-sensitive filesystem. The frozen v1.1.0 package is already built and published.

```bash
npm ci
npm run build
npm run validate:export
npx playwright install --with-deps chromium
npm run test:browser
npm run package:release
npm run verify:release
```

Next.js 16.4.6 emits the exact `/about/__next.about.__PAGE__.txt` filename on Linux. A native Windows NTFS build can emit a nested path that fails strict static serving. Use Linux output for deployment. [Upstream issue](https://github.com/vercel/next.js/issues/85374)

Verify the archive against its pinned digest and detached checksum. Extract in a fresh private directory. Verify every file against the approved `SHA256SUMS` and check the exact inventory, including hidden `.htaccess`. Keep verification metadata, archives and provenance outside both webroots. Deterministic packaging applies to unchanged `out/` bytes. Independent builds need their own provenance and validation.

The [approved budget amendment](docs/decisions/001-initial-release-amendment.md) defines the build-time HTML and JavaScript gates. Keep identity-encoded preview measurements and actual host transfer observations separate.

## Preflight and staging

1. Record approved release hashes and the live root device, inode, ownership, mode, alias targets, quota, and permissions. Check available storage and reconcile the live file inventory and bytes against a fresh verified backup of the actual hosted state.
2. Keep the backup outside the webroots, retain a verified offline copy, and rehearse restoration in a private location. Assign the operator and rollback approver, then agree on a low-traffic window and publishing freeze.
3. Stage only the approved package. Verify exact files, authentication boundaries, redirect and case-sensitive route behavior, HTTP/TLS, MIME, security headers, CSP, gzip and Brotli, directory-index policy and custom 404s. Check keyboard navigation, direct-3D experiences, automatic fallbacks and gallery images. Record actual device coverage.
4. For HTTP-01, create a temporary base64url-compatible extensionless file. From outside the host, require a direct port-80 GET with HTTP 200 and exact body bytes on both approved hostnames, then remove the exact file. A `WWW-Authenticate` header on a successful unauthenticated ACME response did not block delivery. Check actual certificate renewal separately.

The 37 legacy redirects, HTTPS rewrite, ACME exemption, cache policy, security headers, 404 and index settings come from the packaged `.htaccess`. Host changes require live verification. Keep staging access controls, staging noindex settings and operational files out of the production payload.

## In-place cutover

This is the mechanism used for v1.0.0 and v1.1.0. It preserves the live root inode, ownership, mode and filesystem alias. Provider entries such as `.well-known` and `cgi-bin` stay in place.

1. Prepare the exact manifest-listed incoming files in a private directory on the same filesystem. Verify their hashes and no-clobber rename support.
2. Before touching served files, create private recovery locations for displaced legacy and quarantined release entries. Save and verify the recovery plan with the original and incoming top-level identities.
3. In the approved maintenance window, move the identified legacy entries to the recovery hold and publish prepared entries with same-filesystem no-clobber moves. Publish the new home page last. The batch is non-atomic and visitors can briefly see an intermediate state.
4. Check the production inventory and preserved root and provider identities. Run external smoke on both approved hostnames, verifying HTTPS, representative release bytes, redirects, headers, assets, ACME delivery and cleanup. Record browser coverage and remaining gaps.
5. After production acceptance and owner authorization, create the annotated tag for the deployed application commit and publish the reviewed release artifacts. A later documentation merge has its own commit and requires no redeployment.

## Rollback and interruption

If activation is interrupted or a mandatory production check fails, inspect the saved recovery plan and current entry identities. Quarantine already-published release entries off-webroot and restore only displaced legacy entries to vacant slots. Use the same plan after a retry or interruption. Stop on unknown entries or collisions and escalate with the evidence intact.

Verify the restored identities, inventory and baseline content before declaring recovery complete. Leave the document root in place. If recovery entries are damaged, use the rehearsed backup procedure in the private runbook. Keep operational paths, backups and terminal evidence under the owner-approved retention schedule.

See [Operational handover](docs/handover.md#operational-handover) for ownership, monitoring and incident response.
