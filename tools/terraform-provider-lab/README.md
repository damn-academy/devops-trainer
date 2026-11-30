# terraform-provider-lab

English · [Русский](README.ru.md)

terraform-provider-lab is the Terraform/OpenTofu provider for the in-tab cloud of DevOps Trainer (`api.cloud.lab`, contract in [`web/src/engine/cloud/openapi.yaml`](../../web/src/engine/cloud/openapi.yaml), described in [`web/src/engine/cloud`](../../web/src/engine/cloud/README.md)). Every `lab_vm` is a real Linux machine emulated by v86 in the browser tab. The IaC lessons use it so that a learner describes networks, machines, load balancers, DNS and buckets in code and applies them with `tofu apply` against a cloud that lives in the page, without an account at a real provider. The provider is installed in the lab image, so `tofu init` works there without the internet.

## What it can do

| Resource | Notes |
|---|---|
| `lab_network`, `lab_subnet` | A network is one VLAN on the lab switch |
| `lab_security_group` | `rules` are updated in place on running VMs |
| `lab_ssh_key` | Keys for `lab_vm.ssh_key_ids` |
| `lab_vm` | Creating it boots a machine; apply waits for the guest |
| `lab_disk` | Blank disk, attached with `lab_vm.disk_ids` |
| `lab_lb` | HTTP load balancer with a VIP |
| `lab_dns_zone`, `lab_dns_record` | Zones under `.lab` |
| `lab_bucket`, `lab_object` | S3-compatible storage at `s3.cloud.lab` |

Data sources: `lab_images`, `lab_flavors`, `lab_network`, `lab_subnet`.

Every resource supports `tofu import` by id or name. A DNS record is imported as `<zone>/<record>` and an object as `<bucket>/<key>`. Read refreshes every attribute from the API, so changes made in the Cloud panel show up as drift. A resource deleted outside Terraform is planned for creation again. An object whose ETag changed is planned for an update.

The provider can do only what the cloud's API does, so the cloud's limits apply: VMs are bounded by the tab's memory and the project's quotas, load balancers speak HTTP only, and the object store has no multipart upload. The provider reaches the cloud only where `api.cloud.lab` is reachable: inside the tab's machines, or on a workstation through a bridge such as the one in the host test below.

## How it works

`main.go` serves the provider with `providerserver.Serve` of the Terraform Plugin Framework under the address `registry.opentofu.org/lab/lab`; the version is set at build time with `-X main.version=...`, and `-debug` runs it for debuggers (it prints `TF_REATTACH_PROVIDERS`). The code is in `internal/lab`:

- `provider.go` reads the configuration and registers the resources and data sources;
- `client.go` is the HTTP client of the API and of S3, including the long poll of operations;
- `common.go` holds shared schema parts (labels) and helpers;
- `res_network.go` (networks, subnets, SSH keys), `res_security_group.go`, `res_vm.go` (VMs and disks), `res_lb.go`, `res_dns.go` and `res_bucket.go` (buckets and objects) are the resources, and `data.go` the data sources.

Slow changes return an operation, and the provider waits for it with `GET /v1/operations/{id}?wait=30`. One operation may take up to `operation_timeout` seconds (900 by default), and each HTTP request has a 75-second timeout to leave room for the long poll.

### Configuration

```hcl
provider "lab" {
  # endpoint          = "http://api.cloud.lab/v1"   # LAB_ENDPOINT
  # s3_endpoint       = "http://s3.cloud.lab"       # LAB_S3_ENDPOINT
  # token             = "..."                       # LAB_TOKEN, secret of an access key
  # project           = "default"                   # LAB_PROJECT
  # operation_timeout = 900                         # seconds for one slow operation
}
```

The token is required. The Cloud panel of the page shows the secret of the first key of project `default`, and the page may also write it to `/etc/dt/cloud.env`, which `/etc/profile.d/lab-cloud.sh` reads in the lab machines.

### In the lab image

`web/scripts/build-lab-image.mjs` (through `web/scripts/iac.mjs`) runs the build when the sources are newer than the binary. It puts the binary in the image's filesystem mirror at `/usr/share/terraform/plugins/registry.opentofu.org/lab/lab/0.1.0/linux_386/`, and `registry.terraform.io` gets the same copy. It also installs `~/.tofurc` and `~/.terraformrc` for `root` and `learner`, so `tofu init` works offline, and an example configuration in `/usr/share/doc/lab-cloud/examples/vm/`.

## Using it on its own

The cloud and a workstation with OpenTofu and this provider are on the sandbox page <https://damn.academy/#/sandbox/cloud>. In a lab machine:

```hcl
terraform {
  required_providers {
    lab = { source = "lab/lab", version = "~> 0.1" }
  }
}

provider "lab" {}

data "lab_images" "all" {}

resource "lab_vm" "web" {
  name   = "web-1"
  flavor = "lab.small"
  image  = data.lab_images.all.names[0]
}
```

```bash
export LAB_TOKEN=<secret from the Cloud panel>
tofu init && tofu apply
```

Build for the lab machines (linux/386):

```bash
CGO_ENABLED=0 GOOS=linux GOARCH=386 go build -trimpath -ldflags "-s -w -X main.version=0.1.0" \
  -o dist/linux_386/terraform-provider-lab_v0.1.0 .
```

A build for your own machine is `go build -o terraform-provider-lab .`. To use it from a workstation, point `LAB_ENDPOINT` and `LAB_S3_ENDPOINT` at an HTTP bridge to the cloud and install the binary in a filesystem mirror, as `web/tests/terraform-provider-lab.test.ts` does.

## Tests

```bash
cd web
TF_LAB=1 npx vitest run tests/terraform-provider-lab.test.ts   # host OpenTofu against the cloud API (mock VMs)
V86_TF=1 npx vitest run tests/terraform-v86.test.ts --silent=false   # inside v86, real VM
```

The first test builds the provider for the host with Go, downloads OpenTofu once (`web/scripts/fetch-tofu.mjs`) and runs init, plan, apply, drift detection, import and destroy, with state in the in-tab S3. The second needs `npm run fetch:v86` and `npm run build:lab-image` and boots a VM that answers ping and SSH. The Go module has no unit tests of its own; CI runs `go vet ./...` and `go test ./...` here, which compiles every package.

## Contributing

The provider lives in `tools/terraform-provider-lab`, and the API it calls lives in `web/src/engine/cloud`. A new attribute or resource needs the API and `openapi.yaml` to have it first. Before sending a change, `go vet ./...` and `go test ./...` must pass here, and `TF_LAB=1 npx vitest run tests/terraform-provider-lab.test.ts` in `web` is the check that the provider still works with OpenTofu. The general rules are in [CONTRIBUTING.md](../../CONTRIBUTING.md).

## License

Apache License 2.0, see [LICENSE](../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) organization on GitHub, and contributions are welcome.
