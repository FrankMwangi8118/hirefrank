---
title: "Post-quantum cryptography for backend engineers: what to know, unlearn and do"
date: 2026-12-13T09:00:00Z
kind: post
summary: Nothing is broken yet, but the clock started years ago. What actually changes, what stays the same, and where to start.
areas: [security, fintech, regtech]
system: pqc-inventory
---

I spent a weekend going through post-quantum cryptography properly: the standards, the deadlines, what's already deployed and what a migration actually involves. These are the notes I wish I'd had at the start, written for someone who builds backends, not for a cryptographer.

## Nothing is broken yet

No quantum computer today can break RSA or elliptic-curve cryptography. Your TLS, your JWTs and your SSH keys are safe against every attacker that exists right now.

What has changed is how close that machine looks. The estimate of how many physical qubits it would take to factor a 2048-bit RSA key has fallen steadily:

| Year | Estimate | Source |
|---|---|---|
| 2012 | about a billion | as cited by Google |
| 2019 | about 20 million, 8 hours | Gidney and Ekerå |
| 2025 | under a million, under a week | [Google Quantum AI](https://blog.google/security/tracking-cost-of-quantum-factori/) |
| 2026 | about 100,000, about a month | QLDPC-based "Pinnacle" analysis |
| Oct 2026 | 22,593 cat qubits, 3.14 days | [Alice & Bob](https://thequantuminsider.com/2026/10/29/alice-bob-22593-qubits-break-rsa-2048/) |

Almost all of that came from better algorithms and error correction, not bigger machines. Hardware that can actually run these attacks still doesn't exist. But the target keeps moving toward it, and quickly.

## Only half of cryptography is in trouble

It helps to split cryptography into its two families, because a quantum computer treats them very differently.

- **Symmetric** cryptography uses one shared secret: AES, ChaCha20, and in practice hashes and HMACs too. It's fast and does the bulk encryption.
- **Asymmetric** (public-key) cryptography uses a key pair: RSA, ECDSA, ECDH, Ed25519, X25519, Diffie-Hellman. It's slow, and it does the clever part: agreeing on a key with a stranger, and proving who signed something.

Almost every secure connection uses both. The asymmetric part sets up the session (key exchange, certificate signature), then the symmetric part encrypts everything that follows.

| | Symmetric | Asymmetric |
|---|---|---|
| Quantum attack | Grover's algorithm roughly halves security: AES-128 drops to about 64-bit, AES-256 to about 128-bit | Shor's algorithm breaks it outright |
| Fix | Use 256-bit keys | Replace the algorithm |
| Examples | AES, ChaCha20, SHA-2, SHA-3, HMAC | RSA, ECC, DH, DSA |

So the migration is mostly about replacing the handshake and the signatures. The part that actually encrypts your data mostly stays as it is, once it's AES-256.

## Why it matters before the machine exists

**Harvest now, decrypt later.** Encrypted traffic can be recorded today and stored. When a capable machine exists, it gets decrypted. Anything that has to stay secret for years (KYC documents, transaction histories, health records, trade secrets) is effectively exposed today if it travels over a classical key exchange.

**Migrations are slow.** Replacing cryptography touches application code, libraries, PKI, HSMs, network appliances, partner integrations and vendor products. In a big organization that's 5 to 10 years.

Put those together and you get **Mosca's inequality**: if the years your data must stay secret plus the years your migration will take add up to more than the years until a quantum computer exists, you're already late. Seven-year retention plus a three-year migration means a ten-year horizon, today.

## What has been standardized

NIST published the first three standards on 13 August 2024:

- **FIPS 203, ML-KEM** (was Kyber): key encapsulation, the replacement for ECDH and RSA key transport.
- **FIPS 204, ML-DSA** (was Dilithium): general-purpose signatures.
- **FIPS 205, SLH-DSA** (was SPHINCS+): hash-based signatures. Slower and bigger, but rests only on hash functions, so it's the conservative fallback.

Since then:

- **FN-DSA** (Falcon), with compact signatures, is coming as FIPS 206.
- **HQC** was picked on 11 March 2025 as a backup KEM built on different math, in case lattices ever fall.
- **LMS and XMSS**, stateful hash-based signatures, are already approved for firmware signing. They're simple and conservative, but reusing a state breaks them, so they need careful key management.
- **[RFC 10024](https://datatracker.ietf.org/doc/rfc10024/)** (August 2026) standardized the hybrid TLS 1.3 groups, including `X25519MLKEM768`.
- **[NIST IR 8547](https://csrc.nist.gov/pubs/ir/8547/final)** (October 2026) is the transition guide: what's vulnerable, what replaces it, and how to plan.

## The web already moved

Key exchange on the public web is largely done, because browsers and TLS libraries switched it on by default:

- Chrome, Edge, Firefox and Safari all offer `X25519MLKEM768`, and so do OpenSSL 3.5, Go 1.24, rustls, recent JDKs and Node.js.
- In a [census of the top 10,000 sites](https://www.stingrai.io/blog/post-quantum-tls-census-2026) on 4 December 2026, 63.3% chose the hybrid when it was offered.
- [Cloudflare's numbers](https://radar.cloudflare.com/post-quantum) show most human HTTPS traffic to its network already uses it.
- OpenSSH has defaulted to `mlkem768x25519-sha256` since 10.0.

The lagging side is **origin servers**: the services sitting behind the CDN, the internal APIs, the partner links. Those are where most backend engineers actually work.

Signatures and certificates are much further behind. Post-quantum certificates for the web are still being worked out.

## The deadlines

- **US:** Executive Order 14412 requires federal high-value systems to use post-quantum key establishment by 2030 and post-quantum signatures by 2031. NSM-10 targets 2035 for the whole federal transition.
- **UK:** the NCSC wants discovery and a migration plan by 2028, priority migrations by 2031, and everything done by 2035.
- **Everyone else:** these don't bind a private company in Nairobi directly. They reach you anyway through vendors and partners. Your HSM vendor, your cloud, your card scheme and the banks you integrate with are all moving on these timelines, and they'll start asking what you support.

## What to unlearn

| Old belief | What's actually true |
|---|---|
| "Quantum breaks all encryption." | It breaks public-key cryptography. AES-256 and SHA-2/3 are fine. |
| "We'll deal with it when quantum computers exist." | Recorded traffic is exposed now, and the migration takes years. |
| "Just use bigger RSA keys." | Shor's algorithm doesn't care about key size. RSA-8192 falls too. |
| "It's a drop-in swap." | The sizes change everything. See below. |
| "A KEM is just Diffie-Hellman." | It encapsulates a secret to a public key; it isn't two parties combining keys. Protocols built on static DH keys need redesigning, not just a new algorithm. |
| "Hard-coding the algorithm is fine." | Crypto-agility (algorithm as configuration) is now a requirement. |
| "QKD is the answer." | Most national agencies prefer PQC, which is software and standards, over quantum key distribution for ordinary IT. |
| "I'll implement it from the spec." | Side channels are the real risk. Use vetted libraries. |

The sizes deserve a closer look:

| | Public key | Signature or ciphertext |
|---|---|---|
| X25519 | 32 bytes | 32 bytes |
| ML-KEM-768 | 1,184 bytes | 1,088 bytes |
| Ed25519 | 32 bytes | 64 bytes |
| RSA-2048 | 256 bytes | 256 bytes |
| ML-DSA-65 | 1,952 bytes | 3,309 bytes |

A TLS ClientHello with a hybrid key share no longer fits in a single 1,500-byte packet. Some firewalls, load balancers and DPI boxes choke on that. A certificate chain with ML-DSA keys and signatures is several times bigger. Smart cards, IoT devices and anything that stores a signature in a fixed-size column will feel it.

## What to learn

- **The names.** ML-KEM for key exchange, ML-DSA for signatures, SLH-DSA as the conservative fallback, FN-DSA for compact signatures, LMS and XMSS for firmware, HQC as the backup KEM.
- **Hybrid mode.** Classical and post-quantum combined, so the result stays secure unless both are broken. That's what everyone is deploying first.
- **Key exchange and signatures are separate migrations.** Key exchange is urgent because of harvest-now. Signatures matter as soon as something has to be trusted for a long time: root CAs, code signing, firmware on devices that live in the field for 15 years.
- **CBOM**, the cryptography bill of materials: an inventory of which algorithms are used where, much like an SBOM lists software components.
- **Crypto-agility:** one place in the code where algorithms are chosen, driven by configuration, with short certificate lifetimes.

## What to do, in order

1. **Make someone own it.** A migration without an owner and a budget never gets past the slide deck.
2. **Inventory.** Find every use of RSA, ECC and DH: in code, on disk, on the wire, in the cloud and in vendor products. You can't prioritize what you haven't found.
3. **Rank it.** Use how long the data must stay secret, how long the system will live, and how exposed it is.
4. **Take the cheap wins.** Upgrade TLS stacks so they offer `X25519MLKEM768`. Upgrade OpenSSH. Move to AES-256 suites. Usually that's a package upgrade, not a project.
5. **Make it agile.** Centralize crypto calls behind one library and configuration, so the next change is a config change.
6. **Test the edges.** Packet sizes, latency, middleboxes, constrained devices.
7. **Change procurement.** New contracts should ask for a PQC roadmap and crypto-agility.
8. **Start the long-lead items.** PKI hierarchies, firmware signing, HSM refreshes.

For a fintech, the priority list looks roughly like this:

1. **Data in transit that has to stay secret:** public APIs, partner and bank links, mobile money integrations, VPNs, internal service-to-service traffic.
2. **Stored data wrapped with public keys:** backups, KMS key wrapping, encrypted KYC archives with long retention.
3. **Roots of trust:** CAs, code signing, mobile app signing, firmware.
4. **Hardware:** HSMs, payment terminals, smart cards. These have the longest replacement cycles.
5. **Identity:** SAML, OIDC and JWT signing, webhook signatures.

## What I'm building

Step 2 is where everyone stalls, because nobody has the list. The open-source tools each cover one slice. [CBOMkit](https://github.com/cbomkit) reads source code, [pqcscan](https://github.com/anvilsecure/pqcscan) probes TLS and SSH, and testssl.sh and ssh-audit cover the rest of the wire. Turning their output into one ranked list is left to you.

So I built [a post-quantum crypto inventory](/solutions/pqc-inventory): one Go binary that scans code, dependencies, files, TLS and SSH, ranks each finding by how long the data it protects has to stay secret, and writes a standard CycloneDX CBOM. It started as [an RFC](/log/2026-12-15-rfc-pqc-inventory), and the [source is on GitHub](https://github.com/FrankMwangi8118/post-quantum-cryptography-inventory). Tell me where it breaks.
