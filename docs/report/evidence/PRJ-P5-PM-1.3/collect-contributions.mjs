import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const sourceSha = process.argv[2] || '4f574a2de8270bc7c752f45889d9a59fb9dc5eca';
const outputPath = process.argv[3];
const git = (args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
const hash = (text) => crypto.createHash('sha256').update(text).digest('hex');
const profiles = [
  { id: 'liem', name: 'Liêm', role: 'PM', github: 'liemnguyen-work', aliases: ['liemnguyen-work', 'liemnguyen31241023460-cell'],
    tasks: ['PRJ-P3-PM-1', 'PRJ-P4-PM-1', 'PRJ-P5-PM-1'],
    logCodes: ['LIEM-20261211-P5ACCESS-N7Q-001', 'LIEM-20261211-P5PROTECT-J4S-001'],
    example: '4f574a2de8270bc7c752f45889d9a59fb9dc5eca' },
  { id: 'dat', name: 'Đạt', role: 'PD', github: 'Dattran-ueh', aliases: ['Dattran-ueh'],
    tasks: ['PRJ-P4-PD-1', 'PRJ-P5-PD-1'],
    logCodes: ['DAT-20261122-P3-001', 'DAT-20261206-7C41D9B3-001'],
    example: 'ad78dd6a12944095fe4a7597c23eb1574088f2c9' },
  { id: 'thanh', name: 'Thành', role: 'FD1', github: 'thanhnguyen31241022712-UEH', aliases: ['thanhnguyen31241022712-UEH'],
    tasks: ['PRJ-P4-FD1-1', 'PRJ-P5-FD1-1', 'PRJ-P6-FD1-2'],
    logCodes: ['thanh-20261210-home-footer-01', 'thanh-20261210-home-knowledge-01'],
    example: 'a618f65f6b1f69a6d63f98c1e8bed492c4f0138f' },
  { id: 'phuc', name: 'Phúc', role: 'FD2', github: 'hngphc61', aliases: ['hngphc61'],
    tasks: ['PRJ-P4-FD2-1', 'PRJ-P5-FD2-1', 'PRJ-P6-FD2-1'],
    logCodes: ['P4-FD2-1-LOG-01', 'P4-FD2-1-LOG-02'],
    example: '896d8958e4ad07fe610a5f23fea4742fc83fe221' },
  { id: 'hoan', name: 'Hoàn', role: 'BD1', github: 'Hoan1604', aliases: ['Vũ Văn Hoàn'],
    tasks: ['PRJ-P2-BD1-2', 'PRJ-P4-BD1-1', 'PRJ-P5-BD1-1', 'PRJ-P6-BD1-3'],
    logCodes: ['hoan-20261209-locked-cookie-01', 'hoan-20261209-idor-01'],
    example: '44b1e3eaa3e35624d6a73e857a71095ebb4129f0' },
  { id: 'chau', name: 'Châu', role: 'BD2', github: 'nbchau571', aliases: ['nbchau571', 'Nguyễn Châu', 'bchau571'],
    tasks: ['PRJ-P4-BD2-1', 'PRJ-P5-BD2-1', 'PRJ-P5-BD2-2'],
    logCodes: ['chau-20261205-h3p8-02', 'chau-20261209-customer-only-01'],
    example: 'c31417c7e8fca54b14daf7b0164509e87deff834' },
  { id: 'ngoc', name: 'Ngọc', role: 'QA', github: 'ngocnguyen31241024603', aliases: ['Nguyen Thi Khanh Ngoc'],
    tasks: ['PRJ-P3-QA-1', 'PRJ-P4-QA-1', 'PRJ-P5-QA-1'],
    logCodes: ['ngoc-20261207-b27e-01', 'ngoc-20261207-d3c8-01'],
    example: '4cee73ebab33eb1a23f26bc80e839c8257f12730' },
  { id: 'kiet', name: 'Kiệt', role: 'DO', github: 'TuanKiet-coder1', aliases: ['TuanKiet-coder1', 'Mã Tuấn Kiệt'],
    tasks: ['PRJ-P3-DO-1', 'PRJ-P4-DO-1', 'PRJ-P5-DO-1'],
    logCodes: ['KIET-20261201-C7D2-001', 'PRJ-P5-DO-1'],
    example: '80963628f84a68b34f4afd31ada80c3b36f8027f' },
];

const resolvedSha = git(['rev-parse', sourceSha]).trim();
const raw = git(['log', resolvedSha, '--no-merges', '--format=%H%x09%aN']);
const commits = raw.trim().split('\n').filter(Boolean).map((line) => {
  const [sha, ...author] = line.split('\t');
  return { sha, author: author.join('\t') };
});
const ownerByAlias = new Map();
for (const member of profiles) for (const alias of member.aliases) {
  if (ownerByAlias.has(alias)) throw new Error('Ambiguous alias mapping');
  ownerByAlias.set(alias, member.id);
}
const unknownCount = commits.filter((commit) => !ownerByAlias.has(commit.author)).length;
if (unknownCount) throw new Error('Unmapped author entries: ' + unknownCount + '; inspect privately before publishing');
const roadmapPath = 'docs/ROADMAP.md';
const roadmap = git(['show', resolvedSha + ':' + roadmapPath]);
const plannedTasks = new Map(roadmap.split(/\r?\n/).filter((line) => /^\|\s*PRJ-P\d+-/.test(line)).map((line) => {
  const cells = line.split('|').map((value) => value.trim());
  return [cells[1], cells[2]];
}));
const members = profiles.map((member) => {
  const own = commits.filter((commit) => ownerByAlias.get(commit.author) === member.id);
  const aliases = member.aliases.map((author) => ({ author, commits: own.filter((commit) => commit.author === author).length })).filter((row) => row.commits);
  const logPath = 'docs/ai-logs/' + member.id + '.md';
  const log = git(['show', resolvedSha + ':' + logPath]);
  const lines = log.split(/\r?\n/);
  const logExamples = member.logCodes.map((code) => {
    const line = lines.findIndex((text) => text.includes(code)) + 1;
    if (!line) throw new Error('Missing selected log code: ' + member.id);
    return { code, line };
  });
  const tasks = member.tasks.map((task) => {
    const assignedTo = plannedTasks.get(task);
    if (!assignedTo || !assignedTo.startsWith(member.role + ' ')) throw new Error('Task assignment mismatch: ' + task);
    return { task, assignedTo, status: 'Assignment from ROADMAP, not completion acceptance' };
  });
  const selected = own.find((commit) => commit.sha === member.example);
  if (!selected) throw new Error('Example author mismatch: ' + member.id);
  const subject = git(['show', '-s', '--format=%s', selected.sha]).trim();
  const changedFiles = git(['diff-tree', '--no-commit-id', '--name-only', '-r', selected.sha]).trim().split('\n').filter(Boolean);
  return {
    id: member.id, name: member.name, role: member.role, github: member.github,
    nonMergeCommits: own.length, commitSharePercent: Number((own.length * 100 / commits.length).toFixed(2)),
    aliases, commitShas: own.map((commit) => commit.sha), assignedTaskExamples: tasks,
    log: { path: logPath, sourceSha256: hash(log), examples: logExamples },
    exampleCommit: { sha: selected.sha, author: selected.author, subject, changedFiles },
  };
});
const byAuthorFromLog = new Map();
for (const commit of commits) byAuthorFromLog.set(commit.author, (byAuthorFromLog.get(commit.author) || 0) + 1);
const shortlog = git(['shortlog', '-sn', '--no-merges', resolvedSha]);
const byAuthorFromShortlog = new Map(shortlog.trim().split('\n').filter(Boolean).map((line) => {
  const match = line.match(/^\s*(\d+)\s+(.+)$/);
  if (!match) throw new Error('Invalid shortlog output');
  return [match[2], Number(match[1])];
}));
if (byAuthorFromLog.size !== byAuthorFromShortlog.size || [...byAuthorFromLog].some(([author, count]) => byAuthorFromShortlog.get(author) !== count)) throw new Error('Shortlog cross-check failed');
const noMergeCount = Number(git(['rev-list', '--count', '--no-merges', resolvedSha]).trim());
const mergeCount = Number(git(['rev-list', '--count', '--merges', resolvedSha]).trim());
if (noMergeCount !== commits.length || members.reduce((sum, member) => sum + member.nonMergeCommits, 0) !== commits.length) throw new Error('Commit sum mismatch');
const roles = git(['show', resolvedSha + ':docs/ROLES.md']);
const result = {
  task: 'PRJ-P5-PM-1.3', sourceSha: resolvedSha,
  scope: 'Cumulative history reachable from the frozen report-branch commit; not --all or newest main; excludes this matrix commit',
  noMergeCount, excludedMergeCount: mergeCount, uniqueCommitShas: new Set(commits.map((commit) => commit.sha)).size,
  unmappedCommitCount: unknownCount, shortlogCrossCheck: true,
  recordedUsingGitVersion: git(['--version']).trim(),
  sourceManifest: [
    { file: 'docs/ROLES.md', sha256: hash(roles) },
    { file: roadmapPath, sha256: hash(roadmap) },
  ],
  members,
  limitations: [
    'Author metadata and selected GitHub mappings identify commit attribution; not proof of sole manual authorship or understanding.',
    'Commit share is not effort share, completion percentage, academic grade or quality score.',
    'Distinct commit SHAs are counted, not deduplicated by patch content; cherry-picks/rebases may produce multiple SHAs.',
    'Unmerged personal branches, uncommitted logs, offline design/review/deployment work are not fully covered.',
    'Log codes are copied from actual committed files; their existence does not independently validate every claim in the log.',
  ],
};
const output = JSON.stringify(result, null, 2) + '\n';
if (outputPath) {
  fs.mkdirSync(path.dirname(path.resolve(outputPath)), { recursive: true });
  fs.writeFileSync(outputPath, output);
} else process.stdout.write(output);
