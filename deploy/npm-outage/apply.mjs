// Run inside the NPM 2.17.1 container, with this directory copied to /tmp.
// Existing records, certificates, secrets and unrelated hosts stay in place.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import ProxyHost from '/app/models/proxy_host.js';
import nginx from '/app/internal/nginx.js';
import audit from '/app/internal/audit-log.js';
import db from '/app/db.js';

const role = process.argv[2];
if (!['edge', 'tailgate'].includes(role)) throw new Error('Choose edge or tailgate');
const source = '/tmp/zoj-npm-outage';
const targets = role === 'edge'
    ? [[27, '100.64.0.6', 80]]
    : [[17, '10.10.10.101', 8080], [18, '10.10.10.110', 6001],
       [16, '10.10.10.118', 8090], [19, '10.10.10.101', 8081],
       [20, '10.10.10.101', 8180], [21, '10.10.10.138', 80]];
const domains = {
    27: ['admin.zoj.kr', 'contest.zoj.kr', 'editor.zoj.kr', 'judge.zoj.kr',
         'problems.zoj.kr', 'sso.zoj.kr', 'www.zoj.kr', 'zoj.kr'],
    17: ['zoj.kr', 'www.zoj.kr'], 18: ['contest.zoj.kr'],
    16: ['editor.zoj.kr'], 19: ['admin.zoj.kr'],
    20: ['sso.zoj.kr'], 21: ['problems.zoj.kr'],
};
const marker = '# ZOJ managed local outage response v1';
const connection = db();
const backup = `/data/backups/zoj-local-outage-${role}-${Date.now()}`;
const originals = [];
const changed = [];
const files = new Map();

function writeFile(path, content, mode = 0o644) {
    if (!files.has(path)) {
        const previous = fs.existsSync(path) ? fs.readFileSync(path) : null;
        files.set(path, previous);
        fs.writeFileSync(`${backup}/${path.replaceAll('/', '_')}.json`,
            JSON.stringify({path, existed: previous !== null, data: previous?.toString('base64')}), {mode: 0o600});
    }
    const temporary = `${path}.zoj-new`;
    fs.writeFileSync(temporary, content, {mode});
    fs.renameSync(temporary, path);
}
async function render(id) {
    const full = await ProxyHost.query().findById(id)
        .withGraphFetched('[owner,certificate,access_list.[clients,items]]');
    const result = await nginx.configure(ProxyHost, 'proxy_host', full);
    if (result.nginx_online !== true) throw new Error(`Nginx rejected host ${id}`);
}

try {
    fs.mkdirSync(backup, {recursive: true, mode: 0o700});
    for (const [id, host, port] of targets) {
        const row = await ProxyHost.query().findById(id);
        if (!row || JSON.stringify([...row.domain_names].sort()) !==
                JSON.stringify([...domains[id]].sort()) ||
            row.forward_host !== host || row.forward_port !== port ||
            !row.enabled || row.access_list_id !== 0 ||
            row.certificate_id !== (role === 'edge' ? 16 : 0)) {
            throw new Error(`Unexpected existing route ${id}; stop for review`);
        }
        if (row.advanced_config.includes(marker) ||
            row.advanced_config.includes('@zoj_gateway_unavailable')) {
            throw new Error(`Outage handler already exists on ${id}; inspect before reapplying`);
        }
        originals.push(row);
    }
    await connection.raw('VACUUM INTO ?', [`${backup}/database.sqlite`]);
    fs.chmodSync(`${backup}/database.sqlite`, 0o600);
    fs.writeFileSync(`${backup}/proxy-hosts.json`, JSON.stringify(originals), {mode: 0o600});

    if (role === 'edge') {
        const httpTop = '/data/nginx/custom/http_top.conf';
        const previous = fs.readFileSync(httpTop, 'utf8');
        if (!previous.includes('include /data/nginx/custom/zoj-routing-guards.conf;') ||
            previous.includes('zoj-outage-maps.conf')) {
            throw new Error('Unexpected HTTP maps configuration');
        }
        fs.mkdirSync('/data/zoj-outage', {recursive: true, mode: 0o755});
        writeFile('/data/zoj-outage/unavailable.html', fs.readFileSync(`${source}/unavailable.html`));
        writeFile('/data/nginx/custom/zoj-outage-maps.conf', fs.readFileSync(`${source}/maps.conf`));
        writeFile(httpTop, `${previous.trimEnd()}\ninclude /data/nginx/custom/zoj-outage-maps.conf;\n`);
        // Test maps before any managed record changes or reloads.
        execFileSync('nginx', ['-t'], {stdio: 'pipe'});
    }

    const snippet = fs.readFileSync(`${source}/${role === 'edge' ? 'edge-advanced.conf' : 'json-error.conf'}`, 'utf8');
    for (const original of originals) {
        const advanced = role === 'edge'
            ? `${marker}\n${snippet}`
            : `${original.advanced_config.trimEnd()}\n\n${marker}\n${snippet}`;
        const updated = await ProxyHost.query()
            .where({id: original.id, advanced_config: original.advanced_config})
            .patch({advanced_config: advanced});
        if (updated !== 1) throw new Error('Concurrent host edit; stop and restore our changes');
        changed.push(original);
        await render(original.id);
        console.log(JSON.stringify({id: original.id, domains: original.domain_names, online: true}));
    }
    for (const row of originals) {
        await audit.add({token: {getUserId: () => row.owner_user_id}}, {
            action: 'updated', object_type: 'proxy-host', object_id: row.id,
            meta: {domain_names: row.domain_names, reason: 'Authorized local ZOJ outage response; existing destinations and certificates preserved'},
        });
    }
    fs.writeFileSync('/data/backups/zoj-local-outage.last-backup', backup, {mode: 0o600});
    console.log(JSON.stringify({role, backup, success: true}));
} catch (error) {
    // Restore only this invocation's files and Advanced fields, not the whole DB.
    // Keep HTTP maps loaded while the current host config still references them.
    for (const row of changed.reverse()) {
        await ProxyHost.query().patchAndFetchById(row.id, {advanced_config: row.advanced_config});
        await render(row.id);
    }
    for (const [path, content] of files) {
        if (content === null) fs.rmSync(path, {force: true});
        else fs.writeFileSync(path, content);
    }
    execFileSync('nginx', ['-t'], {stdio: 'pipe'});
    execFileSync('nginx', ['-s', 'reload'], {stdio: 'pipe'});
    throw error;
} finally {
    await connection.destroy();
}
