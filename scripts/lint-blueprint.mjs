import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const blueprint = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const checks = blueprint.steps.filter(step => step.step === 'runPHP');
if (!checks.length) throw new Error('Missing PHP checks');
for (const step of checks) {
  execFileSync('php', ['-l'], {input:step.code, stdio:['pipe','inherit','inherit']});
}
