# Cloud in the tab

English · [Русский](README.ru.md)

This directory is a small public cloud that runs inside the browser tab. It has projects and access keys, networks and subnets, security groups, SSH keys, virtual machines with disks, HTTP load balancers, DNS zones and an S3-compatible object store, all behind a REST API described in [`openapi.yaml`](openapi.yaml). The machines in the tab reach it by name, as `api.cloud.lab`, and every VM the API creates is a real Linux machine emulated by v86 in the same tab. The IaC lessons use it to teach working with a cloud API by `curl`, OpenTofu with the [`lab` provider](../../../../tools/terraform-provider-lab/README.md), remote state in S3 and a CI pipeline that applies a plan, without any account at a real provider.

## What it can do

- The REST API under `http://api.cloud.lab/v1` follows the conventions written at the top of `openapi.yaml`: JSON in and out, `Authorization: Bearer <access key secret>`, prefixed ids (`vm-`, `net-`, `op-` and so on), names matching `^[a-z][a-z0-9-]{0,62}$`, labels with `?label=key=value` filters, paging with `?limit=` and `?page_token=`, and errors with a fixed set of codes and an `X-Request-Id` header.
- Slow changes (VMs, disks, load balancers and their deletion) answer `202 Accepted` with an operation that goes `PENDING → RUNNING → DONE` or `ERROR`. `GET /v1/operations/{id}?wait=N` waits for the operation to finish; `api.ts` caps the wait at 60 seconds.
- Quotas per project come from `DEFAULT_LIMITS` in `api.ts`: 5 VMs, 1024 MiB of VM memory, 8 disks with 2048 MiB in total, 4 networks, 3 load balancers, 10 buckets and 64 MiB of object storage. The page can lower the memory limit to what the tab can give (`vmBudgetMB` in `web/src/blocks/iac/cloudlab/runtime.ts`).
- Four flavors are defined in `FLAVORS`: `lab.nano` (32 MiB), `lab.micro` (64 MiB), `lab.small` (128 MiB) and `lab.medium` (256 MiB), each with one vCPU.
- Load balancers own a virtual address, proxy HTTP to the target VMs with round robin or least connections, check the targets' health on a timer and respect their security groups. Each answer carries `X-Lab-Backend` with the name of the VM that served it.
- The metadata service at `169.254.169.254` answers EC2-style paths under `/latest/meta-data/`, `/latest/user-data`, a generated `/latest/cloud-config` and the OpenStack document `/openstack/latest/meta_data.json`. It recognises a VM by its source address and VLAN, as a real cloud does.
- `s3.cloud.lab` serves the subset of S3 that the Terraform/OpenTofu `s3` backend and the AWS CLI need: bucket listing and creation, object `GET`, `HEAD`, `PUT` (with `aws-chunked` bodies, `Content-MD5`, `If-Match` and `If-None-Match`) and `DELETE`, ListObjects v1 and v2, ranges, and both path-style and virtual-hosted-style addresses. Errors are S3 XML.
- The same lab host also serves Git over HTTP at `git.lab`, the package mirror at `mirror.lab`, DHCP and DNS for the lab networks, and routing between the subnets of a network.

The limits are these. Memory of the tab bounds the number of VMs. The S3 store identifies the project by the access key id in the `Authorization` header and does not verify the signature; multipart upload, `CopyObject` and the bucket sub-resources `acl`, `policy`, `lifecycle`, `cors`, `tagging`, `encryption`, `uploads` and `versions` answer `501 NotImplemented`. Load balancers speak HTTP only. Nothing leaves the tab: the cloud has no route to the internet.

## How it works

The cloud is plain TypeScript with no DOM. Time, randomness and the machine backend are injected, so the same code runs in the page and in Node tests.

- `api.ts` holds the `Cloud` class: the state (`CloudState`), validation, address pools, quotas, operations and the HTTP handler `handleHttp`, which routes `/v1/...` requests. Addresses on the default subnet `10.0.0.0/24` come from `.20–.99` for VMs and `.200–.249` for load balancers.
- `vm-backend.ts` is the narrow seam to whatever boots machines. The cloud decides what a VM is (name, flavor, image, address, MAC, VLAN, keys, disks) and passes a validated `VmSpec` to a `VmBackend`. `MockVmBackend` here is for unit tests and pages without the emulator; the real backend, which boots v86 machines of the lab image and plugs them into the same switch, is `web/src/blocks/iac/cloudlab/backend.ts`.
- `lab.ts` holds `CloudLab`: one `LabHost` (from `../labhost`) attached to the page's `dt-switch`, with an `HttpMux` that sends each request to the API, S3, Git, the mirror, the metadata service or a load balancer. After every change in the cloud, `sync()` reconciles the host with the state: interfaces per VLAN, fixed DHCP leases for VMs, the pool `10.0.0.100–199` for other machines, virtual addresses and listener ports. The host's forwarding filter applies security groups to routed packets. Events from all services go into one log for the page's panel, and the state is saved 300 ms after a change when a persistence hook is given.
- `lb.ts` holds `LoadBalancers`: the health checks (2 s timeout) and the proxy (10 s timeout), both over real TCP connections into the guests' kernels.
- `metadata.ts` builds the metadata answers and the `#cloud-config` with the hostname, SSH keys and firewall rules of a VM.
- `s3.ts` holds `S3Store`: objects in memory with a persistence hook, ETags as MD5, the storage quota and the S3 error format. Buckets themselves are cloud resources in `api.ts`.
- `openapi.yaml` is the contract. The Terraform provider and the lessons rely on it, and the lab host serves it at `http://api.cloud.lab/openapi.yaml`.

The directory has no `module.ts`. It is a library: the IaC block (`web/src/blocks/iac/cloudlab/`) wires it to v86, adds the CI on `ci.lab`, registers the widget `iac.cloudlab` and the page `#/lab/cloud`, and reads facts from it for lesson goals. Block and engine modules plug in with `defineModule` and are discovered by `web/src/core/registry.ts`; the contracts are in [`web/CONTRACTS.md`](../../../CONTRACTS.md). The design source is `design/00-DESIGN.md` §6.13.

## Using it on its own

In the course, the sandbox page without tasks runs a workstation with curl, git and OpenTofu next to the cloud: <https://damn.academy/#/sandbox/cloud>. Locally the same page opens at `http://localhost:5173/#/lab/cloud` after:

```bash
cd web
npm ci
npm run fetch:v86          # the emulator
npm run build:lab-image    # the lab image with OpenTofu and the provider (needs Go)
npm run dev
```

The API can also be used without the emulator, from TypeScript, with the mock backend. This is how `web/tests/terraform-provider-lab.test.ts` puts it behind a Node HTTP server for the official OpenTofu binary:

```ts
import { Cloud } from './api';
import { S3Store } from './s3';
import { MockVmBackend } from './vm-backend';

const cloud = new Cloud({ backend: new MockVmBackend() });
const s3 = new S3Store(cloud);
const token = cloud.state.bootstrapSecret; // secret of the first key of project "default"
// cloud.handleHttp(req) and s3.handle(req) take an HttpRequest from ../labhost/http
```

`CloudLab.create({ backend, mirror?, hosts?, limits?, delays?, persist?, gitPersist? })` builds the whole lab host, and `attach(switch)` connects it to an `L2Switch` from `../v86/switch`. To boot machines of your own images, implement `VmBackend`.

## Tests

- `web/tests/iac-cloudlab.test.ts` checks the cloud's facts, the CI bridge and the lesson checks; it runs with `npm test`.
- `TF_LAB=1 npx vitest run tests/terraform-provider-lab.test.ts` runs OpenTofu on the host against the API with mock VMs: init, plan, apply, drift, import and destroy, with state in the in-tab S3. It needs Go and downloads OpenTofu once (`scripts/fetch-tofu.mjs`).
- `V86_TF=1 npx vitest run tests/terraform-v86.test.ts --silent=false` runs OpenTofu inside a v86 machine and boots a real VM.
- `V86_CLOUDLAB=1 npx vitest run tests/iac-cloudlab-v86.test.ts --silent=false` walks the lessons end to end on the emulator: `curl` against the API, SSH into the new VM, and a push to `git.lab` that runs `tofu apply` in CI.

The last two need `npm run fetch:v86` and `npm run build:lab-image` first and take minutes.

## Contributing

The code lives in `web/src/engine/cloud`, with the lab host pieces in `web/src/engine/labhost` and the lesson side in `web/src/blocks/iac/cloudlab`. A change to the API must keep `openapi.yaml`, the provider in `tools/terraform-provider-lab` and the lessons in agreement. Before sending a change, `npm run typecheck` and `npm test` must pass in `web`. The general rules are in [CONTRIBUTING.md](../../../../CONTRIBUTING.md).

## License

Apache License 2.0, see [LICENSE](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) organization on GitHub, and contributions are welcome.
