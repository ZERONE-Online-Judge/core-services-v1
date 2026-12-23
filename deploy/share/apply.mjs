// Run in the front NPM 2.17.1 container, after deploy/npm-outage/apply.mjs.
// Default is a dry run. Only the ZOJ record is managed, including on rollback.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import ProxyHost from '/app/models/proxy_host.js';
import nginx from '/app/internal/nginx.js';
import audit from '/app/internal/audit-log.js';
import db from '/app/db.js';

const mode = process.argv[2] || 'check';
if (!['check', 'enable', 'disable'].includes(mode)) throw Error('Expected check, enable or disable');
const domains = ['admin.zoj.kr', 'contest.zoj.kr', 'editor.zoj.kr', 'judge.zoj.kr',
    'problems.zoj.kr', 'sso.zoj.kr', 'www.zoj.kr', 'zoj.kr'];
const front = 'include /data/zoj-share/front.conf;\n';
const filter = '    include /data/zoj-share/filter.conf;\n';
const locations = ['location / {\n', 'location @zoj_document_proxy {\n'];
const id = 27;
const connection = db();
const test = () => execFileSync('nginx', ['-t'], {stdio: 'pipe'});
async function replace(before, after) {
    const changed = await ProxyHost.query().where({id, advanced_config: before})
        .patch({advanced_config: after});
    if (changed !== 1) throw Error('Concurrent NPM edit');
}
async function render() {
    const full = await ProxyHost.query().findById(id)
        .withGraphFetched('[owner,certificate,access_list.[clients,items]]');
    const result = await nginx.configure(ProxyHost, 'proxy_host', full);
    if (!result.nginx_online) throw Error('Renderer failed');
    test();
}
try {
    test();
    const row = await ProxyHost.query().findById(id);
    if (!row?.enabled || row.is_deleted || row.forward_host !== '100.64.0.6' ||
        row.forward_port !== 80 || row.certificate_id !== 16 || row.access_list_id !== 0 ||
        JSON.stringify([...row.domain_names].sort()) !== JSON.stringify(domains))
        throw Error('Unexpected ZOJ configuration');
    const original = row.advanced_config;
    const base = original.replace(front, '').replaceAll(filter, '');
    let enabled = front + base;
    for (const anchor of locations) {
        if (base.split(anchor).length !== 2) throw Error('Unexpected gateway locations');
        enabled = enabled.replace(anchor,anchor+filter);
    }
    if (original !== base && original !== enabled) throw Error('Partial installation');
    if (mode === 'enable') {
        const expiry = Number(fs.readFileSync('/data/zoj-share/catalog/live/fresh','utf8'));
        if (!(expiry > Date.now()/1000)) throw Error('No fresh snapshot');
        execFileSync('curl',['--max-time','3','-fsS','http://zoj-share-cards:8098/health']);
    }
    const next = mode === 'disable' ? base : enabled;
    console.log({id, mode, enabled: base !== original, changes: next !== original});
    if (mode !== 'check' && original !== next) {
        const backup = '/data/backups/zoj-cards-' + Date.now();
        fs.mkdirSync(backup, {mode: 0o700});
        await connection.raw('VACUUM INTO ?', [backup + '/database.sqlite']);
        fs.chmodSync(backup + '/database.sqlite', 0o600);
        fs.writeFileSync(backup + '/host.json', JSON.stringify(row), {mode: 0o600});
        fs.copyFileSync('/data/nginx/proxy_host/27.conf', backup + '/27.conf');
        console.log({backup});
        await replace(original, next);
        try {
            await render();
            await audit.add({token:{getUserId: () => row.owner_user_id}}, {
                action: 'updated', object_type: 'proxy-host', object_id: id,
                meta: {domain_names: domains, reason: 'ZOJ link cards and sitemaps: ' + mode},
            });
        } catch (error) {
            await replace(next, original);
            await render();
            throw error;
        }
    }
} finally {
    await connection.destroy();
}
