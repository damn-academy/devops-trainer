// AWS CLI s3 command/error format; COSI driver v0.5.0 BucketInfo wire shape.
import { apiPath, type Obj } from '../client';
import { registerCommand } from '../ext';
import { s3store } from '../apps/s3store';
import { option, recordConnection } from './common';
import { storedVerifier, verify } from '../credentials';

export function awsProfile(text: string, profile = 'default'): Record<string, string> {
  let current = ''; const values: Record<string, string> = {};
  for (const line of text.split('\n')) {
    const section = /^\s*\[([^\]]+)\]/.exec(line); if (section) { current = section[1]; continue; }
    const entry = /^\s*([\w]+)\s*=\s*(.*?)\s*$/.exec(line); if (current === profile && entry) values[entry[1]] = entry[2];
  }
  return values;
}
registerCommand({ names: ['aws'], complete: ['s3', 'ls', 'cp', 'rm', '--endpoint-url'], async run(ctx, args, io, env) {
  if (!args.includes('s3')) { io.err('aws: error: argument command: Invalid choice\n'); return 2; }
  const profile = awsProfile(ctx.files()['.aws/credentials'] ?? '', option(args, ['--profile'], env.AWS_PROFILE ?? 'default'));
  const accessKey = option(args, ['--access-key'], env.AWS_ACCESS_KEY_ID ?? profile.aws_access_key_id);
  const secretKey = option(args, ['--secret-key'], env.AWS_SECRET_ACCESS_KEY ?? profile.aws_secret_access_key);
  const endpoint = option(args, ['--endpoint-url'], env.AWS_ENDPOINT_URL_S3 ?? env.AWS_ENDPOINT_URL ?? profile.endpoint_url);
  const clean = args.filter((arg, i) => !arg.startsWith('--') && (i === 0 || !['--endpoint-url', '--profile', '--region', '--access-key', '--secret-key'].includes(args[i - 1])));
  const at = clean.indexOf('s3'), action = clean[at + 1], source = clean[at + 2], dest = clean[at + 3];
  const uri = (value: string | undefined) => /^s3:\/\/([^/]+)\/?(.*)$/.exec(value ?? '');
  const s3 = uri(source) ?? uri(dest), bucket = s3?.[1], key = s3?.[2] ?? '';
  const accesses: Obj[] = (await ctx.tab.client.get(apiPath('objectstorage.k8s.io/v1alpha1', 'bucketaccesses'))).items ?? [];
  let account: { o: Obj; info: Obj } | undefined;
  for (const o of accesses) {
    if (!o.status?.accessGranted) continue;
    const secret = await ctx.tab.client.getOr(apiPath('v1', 'secrets', o.metadata.namespace, o.spec.credentialsSecretName));
    if (!secret?.data?.BucketInfo) continue;
    if (secret.metadata?.annotations?.['credentials.cozystack.io/origin'] === 'Revoked') continue;
    const info = JSON.parse(atob(secret.data.BucketInfo));
    const user = o.metadata.name.slice(o.spec.bucketClaimName.length + 1);
    const accountVerifier = await storedVerifier(ctx.tab.client, o.metadata.namespace, o.spec.bucketClaimName, user);
    if (accountVerifier !== undefined && !await verify(secretKey, accountVerifier)) continue;
    if (info.spec.secretS3.accessKeyID === accessKey && info.spec.secretS3.accessSecretKey === secretKey && (!bucket || info.spec.bucketName === bucket) && (!endpoint || info.spec.secretS3.endpoint.replace(/\/$/, '') === endpoint.replace(/\/$/, ''))) { account = { o, info }; break; }
  }
  const operation = action === 'cp' ? uri(source) ? 'GetObject' : 'PutObject' : action === 'rm' ? 'DeleteObject' : action === 'mb' ? 'CreateBucket' : 'ListObjectsV2';
  const denied = `An error occurred (AccessDenied) when calling the ${operation} operation: Access Denied`;
  if (!account) { recordConnection('', bucket ?? '', accessKey, denied); io.err(`${denied}\n`); return 1; }
  const cls = await ctx.tab.client.getOr(apiPath('objectstorage.k8s.io/v1alpha1', 'bucketaccessclasses', undefined, account.o.spec.bucketAccessClassName));
  if (!cls) { io.err(`${denied}\n`); return 1; }
  const readonly = cls?.parameters?.accessPolicy === 'readonly';
  if (action === 'mb' || (readonly && (action === 'rm' || (action === 'cp' && !uri(source))))) { recordConnection(account.o.metadata.namespace, account.o.spec.bucketClaimName, accessKey, denied); io.err(`${denied}\n`); return 1; }
  recordConnection(account.o.metadata.namespace, account.o.spec.bucketClaimName, accessKey, 'ok');
  const physical = bucket ?? account.info.spec.bucketName;
  if (action === 'ls') {
    if (!bucket) io.out(`1970-01-01 00:00:00 ${physical}\n`);
    else for (const obj of s3store.list(physical, key)) io.out(`${new Date(obj.modified).toISOString().slice(0, 19).replace('T', ' ')} ${String(obj.size).padStart(10)} ${obj.key}\n`);
  } else if (action === 'cp') {
    if (uri(source)) {
      const obj = s3store.get(physical, key);
      if (!obj) { io.err(`An error occurred (404) when calling the HeadObject operation: Key "${key}" does not exist\n`); return 1; }
      if (dest === '-') io.out(obj.body); else ctx.files()[dest.replace(/^~\//, '').replace(/^\.\//, '')] = obj.body;
      if (dest !== '-') io.out(`download: ${source} to ${dest}\n`);
    } else {
      const body = source === '-' ? io.stdin : ctx.files()[source?.replace(/^~\//, '').replace(/^\.\//, '')];
      if (body === undefined) { io.err(`The user-provided path ${source} does not exist.\n`); return 1; }
      const name = !key || key.endsWith('/') ? key + source.split('/').at(-1) : key;
      s3store.put(physical, name, body); io.out(`upload: ${source} to s3://${physical}/${name}\n`);
    }
  } else if (action === 'rm') { s3store.delete(physical, key); io.out(`delete: ${source}\n`); }
  else { io.err('aws: error: argument subcommand: Invalid choice\n'); return 2; }
  return 0;
} });
