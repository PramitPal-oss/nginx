# ---- base ----
FROM node:22-alpine AS base
WORKDIR /app
COPY package*.json ./

# ---- build stage ----
FROM base AS build
RUN npm install
COPY . .
RUN npm run build

# ---- production stage ----
FROM base AS production
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY --from=build /app/src/public ./dist/public
EXPOSE 4000
CMD [ "npm", "start" ]
