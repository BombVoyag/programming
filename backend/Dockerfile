FROM node:24-alpine3.25 as dev


WORKDIR app

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

CMD ["npm", "run", "start:dev"]
