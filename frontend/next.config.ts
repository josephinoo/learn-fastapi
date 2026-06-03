import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    // En Docker Compose, el servicio 'api' es accesible por su nombre de servicio.
    // Para desarrollo local sin Docker, cambia a http://localhost:8000
    const apiUrl = process.env.API_URL ?? "http://api:8000";
    return [
      {
        source: "/api/:path*",
        destination: `${apiUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
