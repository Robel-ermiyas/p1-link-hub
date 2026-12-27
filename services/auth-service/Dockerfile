FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund --fetch-retries=10 --fetch-retry-mintimeout=15000 --fetch-retry-maxtimeout=60000 --fetch-timeout=120000
COPY src ./src
EXPOSE 4001
HEALTHCHECK --interval=10s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1:4001/health || exit 1
CMD ["npm", "start"]
