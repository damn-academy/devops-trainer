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
import './clients/facts';
import './clients/kafka';
import './clients/lifecycle';
import './clients/mysql';
import './clients/rabbitmq';
import './clients/redis';
import './ext';
