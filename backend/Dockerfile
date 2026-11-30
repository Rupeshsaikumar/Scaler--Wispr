FROM node:22-alpine

WORKDIR /app

RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm install

COPY . .

WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm install

COPY frontend/ ./
RUN npm run build

WORKDIR /app

RUN mkdir -p /app/data

ENV PORT=5000
ENV DB_PATH=/app/data/voice-vyapari.db

EXPOSE 5000

CMD ["npm", "start"]
