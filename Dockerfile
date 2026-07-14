FROM node:22-alpine AS deps
WORKDIR /app
COPY package*.json ./
# npm install (not ci): esbuild's platform-specific optional deps trip strict `npm ci`
# EBADPLATFORM when a macOS-generated lockfile is installed on linux.
RUN npm install --no-audit --no-fund

FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=build /app/fixtures ./fixtures
EXPOSE 3000
CMD ["node", "server.js"]
