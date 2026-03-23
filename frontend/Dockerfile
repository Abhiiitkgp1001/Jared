FROM node:20-alpine

# set working directory
WORKDIR /app

# copy package files first for better caching
COPY package*.json .
RUN npm install

# copy the rest of the app
COPY . .

# build the Next.js app
RUN npm run build

# expose the port
EXPOSE 3000

# start the server
CMD ["npm", "start"]