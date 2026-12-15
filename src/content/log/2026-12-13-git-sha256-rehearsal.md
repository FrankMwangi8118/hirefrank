---
title: Git's switch to SHA-256 is a dress rehearsal for post-quantum
date: 2026-12-13T19:00:00Z
kind: note
summary: One hash function, one tool, eight years. Every reason it took so long will show up again in the PQC migration.
areas: [security, devex]
system: pqc-inventory
---

On 3 December 2026 GitHub opened a public preview of SHA-256 repositories. You choose SHA-1 or SHA-256 when you create a repository, and you can't change it afterwards. Commit IDs go from 40 hex characters to 64:

```text
SHA-1    a94a8fe5ccb19ba61c4c0873d391e987982fbbd3
SHA-256  f9999821cdb0cbb0790903939446b4f270ebe742f0cfeb8dafdd8d3baf051708
```

Seeing a 64-character hash in `git log` after years of 40-character ones feels wrong at first.

## Why Git is moving

SHA-1 is broken by ordinary computers. In 2017 the SHAttered attack produced two different files with the same SHA-1 hash. Git added defenses against that specific attack, but nobody wants the history of every project resting on a hash that's known to collide.

That has nothing to do with quantum computers, and SHA-256 holds up fine against them. Hashes are only mildly weakened by quantum attacks.

## The timeline is the lesson

- **2017:** SHA-1 collision demonstrated.
- **2018:** Git picks SHA-256 as the successor.
- **2020:** Git 2.29 can create SHA-256 repositories.
- **2023:** Git 2.42 drops the "experimental" label.
- **2024:** GitLab supports SHA-256 repositories. Forgejo follows.
- **December 2026:** GitHub opens a public preview.
- **Git 3.0** (not yet released) will make SHA-256 the default for new repositories, [according to Git's list of planned breaking changes](https://git-scm.com/docs/BreakingChanges).

That's one hash function in one tool, and it took most of a decade. What held it up is exactly what will hold up post-quantum:

- **The ecosystem had to be ready.** Git could do SHA-256 for years, but nobody used it while the big forges couldn't host it. PQC will wait on HSM vendors, CAs, cloud providers and partners the same way.
- **Old and new have to work together.** Converting between SHA-1 and SHA-256 repositories is hard, unglamorous work, and [as LWN reported](https://lwn.net/SubscriberLink/1042172/869c5b0722123b13/) it fell almost entirely to one developer, brian m. carlson. Hybrid TLS is the PQC equivalent: running both, so nothing breaks while the world catches up.
- **Hard-coded assumptions.** GitHub is asking people to check their scripts and tools for anything that assumes 40 characters. Every `CHAR(40)` column, every `[0-9a-f]{40}` regex and every `len(sha) == 40` check is a bug now. For PQC, it's every `VARCHAR(512)` holding a signature, every 1,500-byte buffer for a handshake, every place an algorithm name is a string literal.

## Two things to take away

1. **SHA-256 commit IDs don't make signed commits quantum-safe.** Signing commits with GPG or SSH keys (RSA, ECDSA, Ed25519) still relies on public-key cryptography, and that's still in Shor's path. It's a separate migration.
2. **Hard-coded lengths and algorithm names are findable.** They're patterns in code, so a scanner can flag them. That's now a rule in [a post-quantum crypto inventory](/solutions/pqc-inventory): `sha1-length-assumption`.
