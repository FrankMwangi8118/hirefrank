---
title: Probe post-quantum support with a HelloRetryRequest, not a full handshake
date: 2026-12-15T14:00:00Z
kind: adr
summary: Offer one group with no key share and let the server say whether it supports it. SSH tells you everything in its first packet.
areas: [security, devex]
system: pqc-inventory
---

**Status:** Proposed

## Context

The network question is narrow: **would a modern client get a post-quantum key exchange from this server?** A full handshake per group per server is slow and noisy across thousands of endpoints. It also tells you only what the server picked from your offer, not what it supports. Go's `crypto/tls` can offer `X25519MLKEM768` alone, but it can't speak the legacy protocols an inventory also needs to find.

## Decision

**TLS.** The scanner builds its own TLS 1.3 ClientHello that lists a single group in `supported_groups` and leaves `key_share` empty.

- Under TLS 1.3, a server that supports the group must answer with a **HelloRetryRequest** naming it. One that doesn't answers with a `handshake_failure` alert. Either way it's one round trip, and no 1,216-byte key share has to be generated.
- Probes cover `X25519MLKEM768` (`0x11EC`), `SecP256r1MLKEM768` (`0x11EB`), `SecP384r1MLKEM1024` (`0x11ED`) and the classical groups. One more probe offers the groups in the order Chrome does, to see which a real browser ends up with.
- Certificate chain, versions and cipher suites come from normal handshakes: `crypto/tls` for TLS 1.2 and 1.3, zcrypto for TLS 1.0, 1.1 and old ciphers.

**SSH.** After the version banners, the server sends `KEXINIT` before any authentication. It lists every key-exchange method, host key type and cipher the server supports. The scanner reads that one packet and disconnects. `mlkem768x25519-sha256` counts as post-quantum. `sntrup761x25519-sha512` counts as post-quantum hybrid, noted as non-NIST.

**Manners.** Only listed targets are probed, the rate is limited, and every probe identifies itself in SNI and the SSH banner.

## Not picked

- **Shelling out to `openssl s_client`.** It depends on the host's OpenSSL being 3.5 or newer, and on parsing text output.
- **Full handshakes only.** They're slower, and they show what the server chose rather than what it supports.

## Consequences

Each probe is one round trip and very cheap, so scanning a large estate is practical. The hand-built ClientHello is a small amount of code that has to be tested against real servers: OpenSSL 3.0 and 3.5, Go, nginx, Cloudflare. A server that answers an empty `key_share` badly would read as "unsupported", so a negative result is confirmed once with a real hybrid handshake through `crypto/tls`.
