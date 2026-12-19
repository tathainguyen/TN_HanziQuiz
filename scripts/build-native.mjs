import { spawnSync } from 'node:child_process';

const run = (command, extraEnv = {}) => {
  const result = spawnSync(command, {
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, ...extraEnv },
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
};

run('npx tsc -b');
run('npx vite build', { BUILD_TARGET: 'native' });
