FROM node:24-bookworm-slim

WORKDIR /app

RUN printf '%s\n' '{"private":true,"type":"module"}' > package.json \
    && npm install --ignore-scripts --no-audit --no-fund --save-exact ipaddr.js@2.5.0

COPY scripts/runVettedProbe.js ./scripts/
COPY server/services/monitoring/pinnedHttpProbe.js \
     server/services/monitoring/probeDestination.js \
     server/services/monitoring/probeAddressPolicy.js \
     server/services/monitoring/probeMetrics.js \
     ./server/services/monitoring/

USER node

CMD ["node", "scripts/runVettedProbe.js"]