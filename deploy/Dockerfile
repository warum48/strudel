# Panel server + tension-arc analysis. The arc endpoint evaluates tracks with
# @strudel/core, so dependencies are installed in the image; content (web/,
# tracks/, docs/, samples/) is bind-mounted from /opt/strudel, see compose.
FROM node:22-alpine

WORKDIR /app
COPY package.json ./
RUN npm install --ignore-scripts --no-audit --no-fund
COPY tools/serve.mjs ./tools/serve.mjs
COPY tools/arc.mjs tools/arc-lib.mjs tools/strudel-env.mjs tools/loud.mjs tools/viz-stub.mjs tools/panel-helpers.mjs ./tools/

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8093

EXPOSE 8093
CMD ["node", "tools/serve.mjs"]
