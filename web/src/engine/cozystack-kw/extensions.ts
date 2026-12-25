// Every module that registers an emulator, a terminal command, a facts
// collector or a part of the saved state through ext.ts is imported here
// once. Add one import line per module; keep the lines sorted.

import './apps/bucket';
import './apps/clickhouse';
import './apps/kafka';
import './apps/mariadb';
import './apps/mongodb';
import './apps/rabbitmq';
import './apps/redis';
import './apps/s3store';
import './clients/aws';
import './clients/clickhouse';
import './clients/date';
import './clients/facts';
import './clients/kafka';
import './clients/lifecycle';
import './clients/mysql';
import './clients/rabbitmq';
import './clients/redis';
import './credentials';
import './platform-components';
import './ext';
import './gitops/flux';
import './gitops/repository';
import './keycloak';
import './net/controller';
import './net/curl';
import './obs/access';
import './obs/load';
import './obs/logs';
import './obs/metrics';
import './obs/rbac';
import './state/backup-rbac';
import './obs/writer';
import './psql';
import './state/backup-rbac';
import './state/backups';
import './state/tenant-projection';
import './state/tenantsecrets';
import './tenantk8s/controller';
import './tenantk8s/facts';
import './vm/curl';
import './vm/facts';
import './vm/images';
import './vm/runtime';
