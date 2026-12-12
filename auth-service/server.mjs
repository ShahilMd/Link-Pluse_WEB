import { auth, config, pool } from "./auth.mjs";
import { createIdentityServer } from "./http-server.mjs";

const server = createIdentityServer(auth, config);
server.listen(config.port, config.host, () =>
  console.log(`LinkPulse identity service listening on port ${config.port}`),
);
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () =>
    server.close(() => {
      void pool.end().finally(() => process.exit(0));
    }),
  );
}
