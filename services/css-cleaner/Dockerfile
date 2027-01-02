# Builds the service from this folder, which is laid out like upstream's
# Cargo workspace; upstream's own Dockerfile expects the whole Dreamwidth tree
# as its context. No architecture is pinned, so it builds natively for ARM64
# as well as x86-64. Keep the stages in step with upstream's
# etc/docker/css-cleaner/Dockerfile.
FROM rust:1.100.1-bookworm AS build
WORKDIR /build
COPY Cargo.toml Cargo.lock ./
COPY css-cleaner/ css-cleaner/
COPY fetch/ fetch/
# Prefix of the service's environment variables; empty gives CSS_CLEANER_*.
ARG CSS_CLEANER_ENV_PREFIX=""
RUN cargo test --locked -p dw-css-cleaner -p dw-fetch \
    && cargo build --locked --release -p dw-css-cleaner

FROM debian:bookworm-slim
# Upstream names the binary dw-css-cleaner.
COPY --from=build /build/target/release/dw-css-cleaner /usr/local/bin/css-cleaner
COPY css-cleaner/profiles.json /etc/css-cleaner/profiles.json
RUN chmod 0644 /etc/css-cleaner/profiles.json
ENV CSS_CLEANER_BIND=0.0.0.0:8190
ENV CSS_CLEANER_PROFILES=/etc/css-cleaner/profiles.json
# Origins see this when the service fetches a stylesheet; a deployment can
# override it to name its own site.
ENV CSS_CLEANER_USER_AGENT=liveopenjournal-css-cleaner
EXPOSE 8190/tcp
USER 65534:65534
ENTRYPOINT ["/usr/local/bin/css-cleaner"]
