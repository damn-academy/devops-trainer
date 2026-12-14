// A small cloud-config executor for the shared Alpine lab image. Commands
// run in the actual guest through ttyS1; YAML never executes in the page.
import { parse } from 'yaml';
import { shq } from '../../v86/protocol';

export function cloudInitScript(userData: string, keys: string[] = []): string {
  if (userData.trimStart().startsWith('#!')) {
    const base = cloudInitScript('', keys).replace('touch /var/lib/cloud/instance/boot-finished', '');
    return `${base}\nprintf %s ${shq(userData)} > /var/lib/cloud/instance/user-data.txt\nchmod 700 /var/lib/cloud/instance/user-data.txt\n/var/lib/cloud/instance/user-data.txt\ntouch /var/lib/cloud/instance/boot-finished`;
  }
  const c = (parse(userData || '{}') ?? {}) as Record<string, any>;
  const lines = ['set -e', 'mkdir -p /var/lib/cloud/instance', `printf %s ${shq(userData)} > /var/lib/cloud/instance/user-data.txt`];
  const users = Array.isArray(c.users) ? c.users : [{ name: c.user ?? 'cirros', plain_text_passwd: c.password ?? 'gocubsgo' }];
  for (const item of users) {
    const u = typeof item === 'string' ? { name: item === 'default' ? 'cirros' : item } : item;
    const name = String(u.name ?? 'cirros');
    if (!/^[a-z_][a-z0-9_-]*[$]?$/.test(name)) throw new Error(`Invalid cloud-init user name: ${name}`);
    const home = name === 'root' ? '/root' : `/home/${name}`;
    lines.push(`id ${shq(name)} >/dev/null 2>&1 || adduser -D -s /bin/bash ${shq(name)}`);
    if (u.plain_text_passwd !== undefined) lines.push(`printf '%s\\n' ${shq(`${name}:${u.plain_text_passwd}`)} | chpasswd`);
    if (u.passwd !== undefined) lines.push(`printf '%s\\n' ${shq(`${name}:${u.passwd}`)} | chpasswd -e`);
    if (u.lock_passwd === true) lines.push(`passwd -l ${shq(name)}`);
    const authorized = [...(u.ssh_authorized_keys ?? []), ...(c.ssh_authorized_keys ?? []), ...keys];
    if (authorized.length) lines.push(`mkdir -p ${shq(`${home}/.ssh`)}`, `printf '%s\\n' ${shq(authorized.join('\n'))} > ${shq(`${home}/.ssh/authorized_keys`)}`, `chown -R ${shq(name)} ${shq(`${home}/.ssh`)}`, `chmod 700 ${shq(`${home}/.ssh`)}; chmod 600 ${shq(`${home}/.ssh/authorized_keys`)}`);
    if (u.sudo) lines.push(`mkdir -p /etc/sudoers.d; printf '%s\\n' ${shq(`${name} ALL=(ALL) NOPASSWD:ALL`)} > ${shq(`/etc/sudoers.d/${name}`)}; chmod 440 ${shq(`/etc/sudoers.d/${name}`)}`);
  }
  const passwords = c.chpasswd?.users;
  if (Array.isArray(passwords)) for (const p of passwords) lines.push(`printf '%s\\n' ${shq(`${p.name}:${p.password}`)} | chpasswd${p.type === 'hash' ? ' -e' : ''}`);
  if (typeof c.chpasswd?.list === 'string') lines.push(`printf '%s\\n' ${shq(c.chpasswd.list)} | chpasswd`);
  for (const f of c.write_files ?? []) {
    if (typeof f.path !== 'string' || !f.path.startsWith('/')) throw new Error('cloud-init write_files needs an absolute path');
    const parent = f.path.slice(0, f.path.lastIndexOf('/')) || '/';
    lines.push(`mkdir -p ${shq(parent)}`, `printf %s ${shq(String(f.content ?? ''))}${f.encoding === 'b64' || f.encoding === 'base64' ? ' | base64 -d' : ''} ${f.append ? '>>' : '>'} ${shq(f.path)}`);
    if (f.permissions) lines.push(`chmod ${shq(String(f.permissions))} ${shq(f.path)}`);
    if (f.owner) lines.push(`chown ${shq(String(f.owner))} ${shq(f.path)}`);
  }
  for (const cmd of c.runcmd ?? []) lines.push(Array.isArray(cmd) ? cmd.map((a: unknown) => shq(String(a))).join(' ') : `sh -c ${shq(String(cmd))}`);
  lines.push('touch /var/lib/cloud/instance/boot-finished');
  return lines.join('\n');
}
