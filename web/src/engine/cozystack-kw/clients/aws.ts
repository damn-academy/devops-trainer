// AWS CLI s3 command/error format; COSI driver v0.5.0 BucketInfo wire shape.
import { apiPath, type Obj } from '../client';
import { registerCommand } from '../ext';
import { s3store } from '../apps/s3store';
import { option, recordAttempt } from './common';

export function awsProfile(text: string, profile = 'default'): Record<string, string> {
  let current = ''; const values: Record<string, string> = {};
  for (const line of text.split('\n')) {
    const section = /^\s*\[([^\]]+)\]/.exec(line); if (section) { current = section[1]; continue; }
    const entry = /^\s*([\w]+)\s*=\s*(.*?)\s*$/.exec(line); if (current === profile && entry) values[entry[1]] = entry[2];
  }
  return values;
}
// The chart names BucketAccess <bucket release>-<user> (apps/bucket/templates/bucketclaim.yaml).
const bucketUser = (o: Obj) => o.metadata.name.slice(o.spec.bucketClaimName.length + 1);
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
  const host = (url: string) => url.replace(/^\w+:\/\//, '').replace(/\/.*$/, '');
  const granted: { o: Obj; info: Obj }[] = [];
  for (const o of accesses) {
    if (!o.status?.accessGranted) continue;
    const secret = await ctx.tab.client.getOr(apiPath('v1', 'secrets', o.metadata.namespace, o.spec.credentialsSecretName));
    if (!secret?.data?.BucketInfo) continue;
    granted.push({ o, info: JSON.parse(atob(secret.data.BucketInfo)) });
  }
  const operation = action === 'cp' ? uri(source) ? 'GetObject' : 'PutObject' : action === 'rm' ? 'DeleteObject' : action === 'mb' ? 'CreateBucket' : 'ListObjectsV2';
  const fail = (code: string, message: string) => `An error occurred (${code}) when calling the ${operation} operation: ${message}`;
  const denied = fail('AccessDenied', 'Access Denied');
  // botocore EndpointConnectionError: the S3 endpoints of the tab are the SeaweedFS
  // COSI driver endpoints; without --endpoint-url the CLI goes to AWS itself.
  if (!endpoint || !granted.some((g) => host(g.info.spec.secretS3.endpoint) === host(endpoint))) {
    io.err(`\nCould not connect to the endpoint URL: "${endpoint ? endpoint.replace(/\/$/, '') : 'https://s3.amazonaws.com'}/${bucket ?? ''}"\n`);
    return 255;
  }
  // SeaweedFS S3 API errors (weed/s3api/s3err): unknown key, wrong secret, no access to the bucket.
  const keyed = granted.filter((g) => host(g.info.spec.secretS3.endpoint) === host(endpoint) && g.info.spec.secretS3.accessKeyID === accessKey);
  const refuse = (text: string) => { recordAttempt(keyed[0]?.o.metadata.namespace ?? '', keyed[0]?.o.spec.bucketClaimName ?? bucket ?? '', keyed[0] ? bucketUser(keyed[0].o) : accessKey ?? '', text); io.err(`${text}\n`); return 1; };
  if (!keyed.length) return refuse(fail('InvalidAccessKeyId', 'The AWS Access Key Id you provided does not exist in our records.'));
  if (!keyed.some((g) => g.info.spec.secretS3.accessSecretKey === secretKey)) return refuse(fail('SignatureDoesNotMatch', 'The request signature we calculated does not match the signature you provided. Check your key and signing method.'));
  const account = keyed.find((g) => g.info.spec.secretS3.accessSecretKey === secretKey && (!bucket || g.info.spec.bucketName === bucket));
  // A bucket the keys were not issued for: refused too, but not by the user's read-only access,
  // so the attempt says which bucket it went to (c1.bucket-exports counts only a refusal on its own bucket).
  if (!account) {
    recordAttempt(keyed[0].o.metadata.namespace, keyed[0].o.spec.bucketClaimName, bucketUser(keyed[0].o), `${denied} [bucket ${bucket}]`);
    io.err(`${denied}\n`);
    return 1;
  }
  const cls = await ctx.tab.client.getOr(apiPath('objectstorage.k8s.io/v1alpha1', 'bucketaccessclasses', undefined, account.o.spec.bucketAccessClassName));
  if (!cls) { io.err(`${denied}\n`); return 1; }
  const readonly = cls?.parameters?.accessPolicy === 'readonly';
  if (action === 'mb' || (readonly && (action === 'rm' || (action === 'cp' && !uri(source))))) { recordAttempt(account.o.metadata.namespace, account.o.spec.bucketClaimName, bucketUser(account.o), denied); io.err(`${denied}\n`); return 1; }
  recordAttempt(account.o.metadata.namespace, account.o.spec.bucketClaimName, bucketUser(account.o), 'ok');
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
