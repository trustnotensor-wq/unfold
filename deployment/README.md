# Unfold deployment

## Running target

- Google Cloud project `unfold-string-261230-b3d579a`, zone `us-central1-a`, VM `unfold-dokploy`. On-demand e2-medium, 30 GB standard persistent disk. No automatic expiry. The VM incurs charges while running. Disk and networking can have separate charges.
- Dokploy v0.32.1 project Unfold, production environment, application Unfold. The previous ShipFast CLI target is untouched.
- Live configuration uses one replica, `UNFOLD_HOST=docs.google.com` and `UNFOLD_REVISION=sheets2`. The application pins outbound HTTPS to a validated address for that host. Keep a single replica because the request pacing is process-local. No credentials, benchmark inputs or captures belong in this container.
- [Public health](https://unfold.34-61-73-229.sslip.io/health) uses an IP-based sslip.io name and a Let's Encrypt certificate. The public address is ephemeral. A VM stop/start can change it. Update DNS and the Dokploy domain before a planned IP change.
- The custom network permits HTTP and HTTPS from the internet. SSH is restricted to Google IAP. The application has no VM service account. Keep the administrator interface private.

## Private dashboard

The local administrator login is stored in the owner-only file `~/.config/unfold/dokploy.json`. Keep this file and the SSH key private. The local forwarded dashboard is [http://127.0.0.1:13331](http://127.0.0.1:13331). It requires the IAP tunnel. If the session closes, reconnect on the provisioned Mac with the authorized Google Cloud account.

```sh
rtk gcloud compute ssh unfold-dokploy --project=unfold-string-261230-b3d579a --zone=us-central1-a --tunnel-through-iap --ssh-key-file="$HOME/.ssh/unfold-gcp" -- -N -L 127.0.0.1:13331:127.0.0.1:3000 -o ExitOnForwardFailure=yes -o ServerAliveInterval=25
```

## Deployment and rollback

1. Use a new revision identifier. Validate local service behavior, tests and types. Freeze the runtime bundle. Package from the repository root into a new zip with paths intact. Inspect its contents before upload.

```sh
rtk proxy zip -q -X artifacts/REVISION.zip package.json bun.lock tsconfig.json .dockerignore deployment/Dockerfile src/*.ts src/*/*.ts -x '*.test.ts'
rtk proxy unzip -Z1 artifacts/REVISION.zip
```

2. In the dedicated Dokploy application, select Dockerfile, `deployment/Dockerfile`, context `.`, port 3000. Set UNFOLD_HOST to the approved host and UNFOLD_REVISION to the revision name. No String credentials. Upload via Drop and check deployment status.
3. Check the public health revision and compare one live page trace against the service logs. Run the original record and a second page, negative controls, two blind trials per page and a service restart. Verify new traces after restart.
4. To roll back, restore the previous host and revision, then deploy the matching archived zip through the same application. Verify the recorded revision and expected document facts. The current reviewed bundle is `artifacts/sheets2.zip`. The previous `sheets1` revision rejected workbooks with omitted columns and failed its benchmark. Treat that as a known regression if used for diagnosis. The older `control1` and `control2` bundles used `www.gov.uk` for an unrelated control.

The [verification report](../specs/verification/results.md) records archive checksums, public tests, historical results and restart evidence. Keep the approved VM online for review. The external address may change if the VM is stopped.
