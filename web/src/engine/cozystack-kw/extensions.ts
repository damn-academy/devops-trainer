// Every module that registers an emulator, a terminal command, a facts
// collector or a part of the saved state through ext.ts is imported here
// once. Add one import line per module; keep the lines sorted.

import './apps/s3store';
import './credentials';
import './ext';
import './gitops/flux';
import './gitops/repository';
import './net/controller';
import './net/curl';
import './obs/access';
import './obs/load';
import './obs/logs';
import './obs/metrics';
import './obs/rbac';
import './state/tenantsecrets';
import './tenantk8s/controller';
import './tenantk8s/facts';
