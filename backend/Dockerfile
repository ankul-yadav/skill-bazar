FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN mkdir -p uploads/avatars uploads/portfolio uploads/gigs uploads/delivery
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=10s CMD wget -qO- http://localhost:5000/ || exit 1
CMD ["node", "server.js"]
