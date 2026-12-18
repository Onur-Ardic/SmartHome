import { fileURLToPath } from "node:url";

export default {
  ...(process.env.DOCKER_STANDALONE === "1" && {
    output: "standalone",
    outputFileTracingRoot: fileURLToPath(new URL("../../", import.meta.url)),
  }),
  transpilePackages: ["@home/shared"],
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${process.env.API_INTERNAL_URL || "http://127.0.0.1:8000"}/api/:path*`,
      },
    ];
  },
};
