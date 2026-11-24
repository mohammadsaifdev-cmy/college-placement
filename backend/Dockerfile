# Node.js 20 Alpine lightweight runtime
FROM node:20-alpine

WORKDIR /app

# Install dependencies first for layer caching
COPY package*.json ./
RUN npm ci --omit=dev

# Copy application source code
COPY . .

# Cloud hosts (Render, Railway, Heroku) inject PORT dynamically
EXPOSE 5000

ENV NODE_ENV=production

# Start production server
CMD ["node", "src/server.js"]
