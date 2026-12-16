# C1 virtual machines (E5)

The API uses Cozystack v1.8.0 chart shapes. The browser guest reuses the Linux
labs' Alpine `lab-node` image, regardless of the selected catalog image.
It does not download or execute a tenant-supplied qcow2, ISO or HTTP image.
The image choice, clone source and optical flag remain visible in the real
API objects. This separates the platform exercise from distribution-specific
administration: lessons must use Alpine commands in the actual guest.

## Lesson contract

Order `VMDisk` applications in `tenant-academy`:

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata: {name: system, namespace: tenant-academy}
spec:
  storage: 20Gi
  storageClass: replicated
  source: {image: {name: ubuntu-24.04}}
---
apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata: {name: data, namespace: tenant-academy}
spec: {storage: 3Gi, storageClass: replicated}
```

`source.disk.name: system` clones the same tenant's `vm-disk-system` PVC.
`source.image.name` clones `cozy-public/vm-default-images-<name>`. Available
names are exported by `DEFAULT_VM_IMAGES` in `images.ts`, from the release's
`packages/system/vm-default-images/values.yaml`. The default image PVCs are
20 GiB, so their clones must be at least 20 GiB. HTTP uses `source.http.url`;
optical media adds `optical: true` to the disk spec. The DataVolume names
are `vm-disk-<name>` and successful imports report `Succeeded`, `100.0%`.

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: VMInstance
metadata: {name: billing, namespace: tenant-academy}
spec:
  runStrategy: Always
  instanceType: u1.small
  instanceProfile: ubuntu
  disks:
    - {name: system, bus: virtio}
    - {name: data, bus: sata}
  external: true
  externalPorts: [8080]
  cloudInitSeed: billing-1
  cloudInit: |
    #cloud-config
    users:
      - name: learner
        plain_text_passwd: lab-password
        lock_passwd: false
    write_files:
      - path: /srv/index.html
        content: hello-from-billing
      - path: /home/learner/nginx.conf
        content: |
          error_log /tmp/billing-error.log;
          pid /tmp/billing.pid;
          events {}
          http {
            access_log off;
            client_body_temp_path /tmp/billing-body;
            proxy_temp_path /tmp/billing-proxy;
            fastcgi_temp_path /tmp/billing-fastcgi;
            uwsgi_temp_path /tmp/billing-uwsgi;
            scgi_temp_path /tmp/billing-scgi;
            server { listen 8080; root /srv; }
          }
    runcmd:
      - [sh, -c, 'echo configured > /tmp/cloud-init-ran']
```

Open `virtctl console -n tenant-academy vm-instance-billing`, or the real
console's VM Console tab. Log in as `learner` with `lab-password`, then run:

```sh
cat /tmp/cloud-init-ran
lsblk -b -o NAME,SIZE
nginx -p /tmp/ -c /home/learner/nginx.conf
```

Ctrl+] detaches the console. The guest keeps running. From the lab terminal,
`curl -sS http://<VMI-IP>:8080/` reaches the actual guest HTTP server through
v86's Ethernet adapter and the in-page TCP stack. `external: true` creates
`Service/vm-instance-billing` of type LoadBalancer. E2's MetalLB model
(`net/controller.ts`) assigns `status.loadBalancer.ingress[0].ip` from the
`cozystack` pool (`192.168.100.100`-`192.168.100.250`) and leaves the route
of a `vm-instance` Service to E5: the same HTTP bridge registers the
permitted external ports, so `curl -sS http://<external IP>:8080/` reaches
the guest and an unpublished port fails with curl exit code 7. E2's curl
has no `-f`; use `-sS`. The fallback curl
registers only when no other extension has already registered `curl`.
The published Alpine image includes nginx; its BusyBox has no `httpd` applet.

The modeled `u1.small` VMI has 2 GiB; `u1.medium` has 4 GiB. Cozystack enables
KubeVirt LiveUpdate, so growth updates the same VMI through migration.
Changing disks or `cloudInitSeed` sets `RestartRequired`. Set `runStrategy`
to `Halted`, wait for the VMI to disappear, then set `Always` to restart.
The browser's actual guest RAM is fixed at 128 MiB, under the 256 MiB budget;
it does not allocate the modeled instance type's RAM.

## Facts

The `e5-vms` collector extends each `vms[]` entry with:

- `disks: {name, size, bus, optical}[]` in attachment order, excluding cloud-init.
- `instanceType`, `requestedInstanceType`, `restartRequired`.
- `externalAddress` (empty before allocation), `externalPorts: {port, targetPort, protocol}[]`.
- `guest: {backend, loggedIn, commands, listeningPorts, curlReached}`.

`backend` is `v86`, `fallback` or `stopped`. A lesson requiring Linux must
check `backend === 'v86'` as well as login. Listening ports come from the
guest's `ss`; successful HTTP responses set `curlReached`. Recorded commands
are bounded to 400 entries. Existing migration/history and `vmConsole`
session facts remain available.

## Assets and checks

Publish the existing Linux assets at `/v86/manifest.json`, BIOS files and
`/v86/lab/` (manifest, kernel, initramfs, filesystem indexes and content store).
The v86 npm package supplies its bundled WASM/worker. No new guest image is
needed. `scripts/cozystack-lab.vite.config.ts` proxies `/v86` to damn.academy
for pod development. Missing assets visibly select the CirrOS fallback.
Publish the updated `tools/cozy-wasm/console-shim.js` with the console for
asynchronous serial output; platform WASM and bundle do not need rebuilding.

In the work pod:

```sh
cd /w/e5/web
nice -n 10 npx tsc --noEmit
COZYSTACK_KW=/w/e5/web/public/cozystack-kw nice -n 10 npx vitest run tests/cozystack-*.test.ts --maxWorkers=1
nice -n 10 npx vite --config scripts/cozystack-lab.vite.config.ts --host 127.0.0.1 --port 5185
nice -n 10 node scripts/cozystack-vm-check.mjs --url http://127.0.0.1:5185/ --shots /w/e5/shots
```

## Guest storage boundaries

The first two disks are actual sparse IDE devices (`sda`, `sdb`), with the
requested capacities. Further disks are Linux device-mapper zero targets:
`lsblk` sees their exact sizes, but writes to these additional devices are
discarded. The API preserves the requested KubeVirt bus and optical type;
v86's devices do not emulate every KubeVirt controller or optical medium.

Stopping a running guest saves its machine state to OPFS, then destroys the
worker. Reopening restores its files and performs a real Linux reboot; a
changed firmware UUID (`cloudInitSeed`) reapplies cloud-config. This requires
OPFS support. The current saved state belongs to the page session; E3 must
include it in the cross-page lab persistence lifecycle. A restored v86
snapshot retains its original IDE layout, so resizing or replacing those
disks is currently represented in Kubernetes but not in the resumed guest.
Disk clone data is not copied between v86 guests. These limits must not be
used as successful lab goals about disk data persistence or disk growth.
