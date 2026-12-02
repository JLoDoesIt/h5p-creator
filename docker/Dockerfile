# syntax=docker/dockerfile:1

# Build the static site (quiz preview, library page, .h5p packages).
FROM node:24-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
# h5p-standalone ships a "preinstall" script that insists on yarn; its dist
# folder is already built, so installing without scripts is fine.
RUN npm ci --ignore-scripts

COPY index.js ./
COPY scripts ./scripts
COPY src ./src
COPY vendor ./vendor

RUN npm run build


# Serve it with nginx and merge any dropped-in .h5p files at startup.
FROM nginx:1.27-alpine

RUN apk add --no-cache jq unzip

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/entrypoint.sh /usr/local/bin/h5p-entrypoint

RUN sed -i 's/\r$//' /usr/local/bin/h5p-entrypoint \
    && chmod +x /usr/local/bin/h5p-entrypoint \
    && mkdir -p /library

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

ENTRYPOINT ["/usr/local/bin/h5p-entrypoint"]
CMD ["nginx", "-g", "daemon off;"]
