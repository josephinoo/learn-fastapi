FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm install

COPY . .

# Declarar la variable en tiempo de build para que next.config.ts la lea
# En Docker Compose, los contenedores se comunican por nombre de servicio
ENV API_URL=http://api:8000

RUN npm run build

CMD ["npm", "start"]
