# Multi-stage Dockerfile for QCR Service Metrics
# Optimized for production deployment

ARG NODE_VERSION=22
ARG LINUX_VERSION=alpine3.20

# Stage 1: Development dependencies
FROM node:${NODE_VERSION}-${LINUX_VERSION} AS development
WORKDIR /usr/src/app
COPY --chown=node:node package*.json ./
RUN npm ci
COPY --chown=node:node . .
USER node

# Stage 2: Build stage
FROM node:${NODE_VERSION}-${LINUX_VERSION} AS build
WORKDIR /usr/src/app
COPY --chown=node:node package*.json ./
COPY --chown=node:node --from=development /usr/src/app/node_modules ./node_modules
COPY --chown=node:node . .

# Generate Prisma client
COPY --chown=node:node prisma ./prisma
RUN npx prisma generate

# Build the application
RUN npm run build 2>/dev/null || echo "No build step required for TypeScript with tsx"

# Remove dev dependencies
RUN npm ci --only=production && npm cache clean --force
USER node

# Stage 3: Production image
FROM node:${NODE_VERSION}-${LINUX_VERSION} AS production

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Create app directory
WORKDIR /usr/src/app

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Copy production dependencies and built application
COPY --chown=nodejs:nodejs --from=build /usr/src/app/node_modules ./node_modules
COPY --chown=nodejs:nodejs --from=build /usr/src/app/dist ./dist 2>/dev/null || true
COPY --chown=nodejs:nodejs --from=build /usr/src/app/src ./src
COPY --chown=nodejs:nodejs --from=build /usr/src/app/prisma ./prisma
COPY --chown=nodejs:nodejs --from=build /usr/src/app/package*.json ./
COPY --chown=nodejs:nodejs --from=build /usr/src/app/tsconfig.json ./tsconfig.json

# Set environment to production
ENV NODE_ENV=production

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/health/liveness', (r) => {r.statusCode === 200 ? process.exit(0) : process.exit(1);})"

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start the application using tsx for TypeScript support
CMD ["npx", "tsx", "src/main.ts"]