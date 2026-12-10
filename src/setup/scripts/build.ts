// 📦 internal dependencies
import {
    shutdown,
    // startProcesses,
    buildApps,
    startEleventy,
    startVite,
    checkEnv,
} from '@robert.tools/task';
import { APPS } from './config';
import { spawnSync, SpawnSyncReturns } from 'node:child_process';

// 🧩 types
import type { PROCESSES, TASKS } from '@robert.tools/task';

// ⚓ CONSTANTS
const processes: TASKS = [
    ...buildApps(APPS),
    startVite('build', 'vite.config.ts'),
    startVite('build', 'vite.sw.config.ts'),
    startEleventy(false),
];

type ProcessResult = SpawnSyncReturns<Buffer>;

export const runProcessesSequentially = (processes: TASKS): ProcessResult[] => {
    const results: ProcessResult[] = [];

    for (const { command, args } of processes) {
        if (!command) continue;

        const result = spawnSync(command, args, {
            stdio: 'inherit',
            shell: true,
        });

        results.push(result);

        if (result.error) throw result.error;

        if (result.status !== 0) {
            throw new Error(
                `${command} failed with exit code ${result.status}`
            );
        }
    }

    return results;
};

// 🧪 CHECKS
if (!checkEnv()) process.exit(1); // stop when checks fail

const children: PROCESSES = runProcessesSequentially(processes);

process.on('SIGINT', () => shutdown(children));
process.on('SIGTERM', () => shutdown(children));
