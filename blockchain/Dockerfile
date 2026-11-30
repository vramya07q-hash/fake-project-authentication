
FROM node:24-bookworm-slim

WORKDIR /app

COPY package.json ./

RUN npm install

COPY . .

EXPOSE 8545

CMD ["npx", "hardhat", "node", "--hostname", "0.0.0.0"]
