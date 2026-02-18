import { spawn } from 'child_process';

console.log('Starting Interview Bot Webpage Server...\n');

const server = spawn('node', ['src/botWebpageServer.js'], {
  stdio: 'inherit',
  shell: true
});

server.on('error', (error) => {
  console.error('Failed to start server:', error);
});

server.on('close', (code) => {
  console.log(`Server exited with code ${code}`);
});
