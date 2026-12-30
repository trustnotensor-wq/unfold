FROM oven/bun:1.3.14
WORKDIR /service
COPY package.json bun.lock tsconfig.json ./
RUN bun install --production --frozen-lockfile --ignore-scripts
COPY src/ src/
ENV NODE_ENV=production PORT=3000
USER bun
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD bun -e "if (!(await fetch('http://127.0.0.1:3000/health')).ok) process.exit(1)"
CMD ["bun","src/server.ts"]
