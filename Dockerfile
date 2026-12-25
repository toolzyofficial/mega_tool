FROM node:20-slim

# Install Python, ffmpeg, ca-certificates, and curl for yt-dlp media extraction
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    ffmpeg \
    python3 \
  && curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp \
  && chmod a+rx /usr/local/bin/yt-dlp \
  && apt-get purge -y curl \
  && apt-get autoremove -y \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Only server/index.mjs is required (zero external npm dependencies)
COPY server ./server

ENV NODE_ENV=production
ENV PORT=8787
ENV TOOLZY_MAX_DOWNLOAD_MB=1000

EXPOSE 8787

CMD ["node", "server/index.mjs"]
