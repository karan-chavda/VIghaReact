import net from 'node:net';

const ports = [5000, 5173];

function assertPortFree(port) {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        reject(new Error(`Port ${port} is already in use. Stop the existing process before running npm run dev.`));
      } else {
        reject(error);
      }
    });
    server.once('listening', () => {
      server.close(() => resolve());
    });
    server.listen(port, '0.0.0.0');
  });
}

for (const port of ports) {
  await assertPortFree(port);
}

console.log('Dev ports 5000 and 5173 are available.');
