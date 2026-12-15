// Every module that registers an emulator, a terminal command, a facts
// collector or a part of the saved state through ext.ts is imported here
// once. Add one import line per module; keep the lines sorted.

import './apps/s3store';
import './ext';
import './psql';
import './state/backups';
