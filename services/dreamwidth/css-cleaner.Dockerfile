# Our build of Dreamwidth's CSS cleaner. Upstream's Dockerfile expects the
# whole Dreamwidth tree as its context; this one builds from this folder, so
# that `docker build -f css-cleaner.Dockerfile services/dreamwidth` works.
# It has no architecture pinned, so it builds natively for ARM64 (Graviton)
# as well as x86-64. Keep the stages in step with upstream's
# etc/docker/css-cleaner/Dockerfile.
FROM rust:1.100.1-bookworm AS build
WORKDIR /build
COPY Cargo.toml Cargo.lock ./
COPY css-cleaner/ css-cleaner/
COPY fetch/ fetch/
RUN cargo test --locked -p dw-css-cleaner -p dw-fetch \
    && cargo build --locked --release -p dw-css-cleaner

FROM debian:bookworm-slim
COPY --from=build /build/target/release/dw-css-cleaner /usr/local/bin/dw-css-cleaner
COPY css-cleaner/profiles.json /etc/dw-css-cleaner/profiles.json
RUN chmod 0644 /etc/dw-css-cleaner/profiles.json
ENV DW_CSS_CLEANER_BIND=0.0.0.0:8190
ENV DW_CSS_CLEANER_PROFILES=/etc/dw-css-cleaner/profiles.json
EXPOSE 8190/tcp
USER 65534:65534
ENTRYPOINT ["/usr/local/bin/dw-css-cleaner"]
