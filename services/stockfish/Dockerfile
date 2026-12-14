FROM node:22-bookworm-slim AS builder

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    ca-certificates \
    curl \
    git \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /build
RUN git clone --depth 1 --branch sf_17 https://github.com/official-stockfish/Stockfish.git .
WORKDIR /build/src
RUN make -j"$(nproc)" build ARCH=x86-64-modern

FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    libstdc++6 \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY --from=builder /build/src/stockfish /usr/local/bin/stockfish
RUN chmod +x /usr/local/bin/stockfish

WORKDIR /app
COPY package.json server.mjs ./

ENV PORT=8080
ENV STOCKFISH_WORKERS=2
ENV STOCKFISH_THREADS=2
ENV STOCKFISH_HASH_MB=256

EXPOSE 8080
CMD ["node", "server.mjs"]
