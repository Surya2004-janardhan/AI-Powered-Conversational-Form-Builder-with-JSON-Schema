FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN apk add --no-cache curl && npm install --omit=dev

COPY . .

EXPOSE 8080
CMD ["npm", "start"]
