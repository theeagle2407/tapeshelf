# TapeShelf

**Discover the software. Verify the asset.**

A discovery and due-diligence platform for on-chain software, built on X Layer and the TapeOut protocol.

TapeShelf helps people find DeWEB applications, understand the containers behind them, verify published files, and return to see what has changed. It turns protocol-level data into a product that application users, developers, technical teams and circuit NFT buyers can use without learning contract interfaces or running a blockchain node.

**Network:** X Layer mainnet · Chain ID `196` · TapeOut area `2`  
**Release:** v0.16.0 with light and dark appearance  
**Access:** Run locally at [http://127.0.0.1:5173/](http://127.0.0.1:5173/) using the instructions below. Public deployment is pending.  
**Ecosystem:** [TapeOut TAP-10](https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-10.md) · [TapeKit](https://github.com/TapeOutProtocol/TapeKit) · [X Layer](https://web3.okx.com/xlayer/build-x-series)

![TapeShelf discovery interface with 65 listings](docs/evidence/directory.webp)

*Development capture, December 5, 2026. Screenshots in this document are actual development captures from local mainnet testing, not independent security attestations. Some show earlier interface revisions; browser chrome or unrelated UI has been cropped where needed.*

## Why TapeShelf exists

Publishing software on-chain answers an important question: where can its published data be found? It does not, by itself, answer the questions people ask before using or acquiring software:

- Where can I discover relevant applications without collecting scattered project links?
- Which circuit NFT controls a particular container, and what does that container currently hold?
- Do the website bytes I can retrieve match the hashes registered on-chain?
- Is the canonical DeWEB name activated, and do its protocol bindings match the expected deployment?
- Has ownership, code, balance or registered file metadata changed since the last time I inspected it?
- Can someone else reproduce the evidence I used to make a decision?

These questions matter when software is associated with a tradable circuit asset. A listing or screenshot can become stale; a block explorer provides individual facts but does not organize them into a software discovery and review workflow.

TapeShelf brings discovery, inspection, evidence sharing and repeat checks together. The objective is not to replace a marketplace, gateway or security auditor, but to make those ecosystem services more useful by making the software asset easier to understand.

## The product

| Discover | Inspect | Revisit |
| --- | --- | --- |
| Search and browse DeWEB applications from curated and on-chain discovery sources. | Resolve a `.tape` name or X Layer address and inspect the underlying state and published files. | Save containers, compare observations and share evidence that another person can recheck. |

No wallet is necessary for discovery, inspection, hash checks, receipt review or saved collections. Wallet connection is optional and is used for holder-authenticated listings.

### Directory evidence from the initial mainnet collection

| Metric | Observed on December 5, 2026 |
| --- | ---: |
| Unique directory listings | 65 |
| Curated ecosystem references | 12 |
| Website candidates from direct processor probes | 59 |
| Overlap between curated and snapshot entries | 6 |
| Processor observations | 489 |
| Non-curated website metadata candidates | 53 |
| Successful metadata checks | 46 |
| Website-provided titles extracted | 43 |
| Checked HTML files without a title | 3 |
| Metadata files beyond the size limit | 7 |

The initial processor pass successfully probed circuit #1 on all 489 processors then observed. This is **not** a census of all circuits or every TapeOut project. The directory contains references and observed website candidates, not 65 independently audited applications. Counts are historical development observations; the generated index and in-app coverage details show the data available in a particular release.

![Initial shared snapshot coverage](docs/evidence/index-coverage.webp)

*Initial indexing evidence: 489 of 489 observed processors were successfully probed for circuit #1, with no unavailable probes. This is bounded coverage, not an exhaustive list of circuits.*

## Features

### 1. Discover: an independently indexed DeWEB directory

- Browse curated ecosystem references alongside applications found directly through TapeOut's deployed contracts.
- Search by application name, coordinate or X Layer address from the unified search interface; filter the directory by name and category.
- Filter by DeFi & Liquidity, Developer Tools, On-Chain Social & Games, Creator Pages or Other.
- Sort by recommended order, recent bindings, observed code or name; browse paginated results.
- Inspect a listing's coordinate, processor, source, observed container and relevant block information.
- Use **Verify apps** to check the currently displayed non-local listings and compare their registered `index.html` bytes with their SHA-256 hashes where that path is available.
- Open an external TapeKit gateway link, visit the original project source when available, or open Container X-Ray without leaving the directory.
- Save applications to a personal shelf and refresh discovery on demand.
- See indexing provenance, publication timestamps and coverage in the expandable network details, rather than cluttering the browsing interface.

The directory distinguishes indexed references, cached discoveries, local listings, observed bytecode and checked holder claims. A directory entry or metadata title is never a blanket safety endorsement.

### 2. Container X-Ray: inspect the actual software asset

Enter an EVM address, a canonical TapeOut coordinate such as `6.2.272.tape`, or shorthand such as `#6@2.272`. TapeShelf validates the format, preserves large integer identifiers without JavaScript number truncation, and rejects other area codes.

For addresses, the inspector reads deployed runtime bytecode, byte length, Keccak-256 code hash, exact native OKB balance, account nonce, observed activity and processor-factory membership. It provides direct explorer links and copyable addresses. Empty code is reported as such, not automatically classified as an active wallet.

For coordinates, the inspector additionally resolves the processor, circuit NFT holder, container address, opened state and registered path count. The block number, block hash and observation time accompany the evidence. Inspection can be opened as a drawer from a directory card or used in the dedicated X-Ray tab; a fresh inspection link can be shared with another user.

### 3. DeWEB readiness: more than bytecode

TapeShelf checks additional protocol signals at the inspected block:

| Check | Purpose |
| --- | --- |
| Reciprocal NFT binding | Compare the container's ERC-6551 token identity with the expected chain, processor and circuit ID. |
| SiteRegistry implementation | Compare the ERC-1967 implementation address with the published TAP-10 reference. |
| DomainBinding implementation | Check the expected implementation before trusting its activation methods. |
| Name/container activation | Read the canonical name and container activation signals. |

Matching, differing, inactive and unavailable evidence are distinguished. This panel supplements the basic inspection; it is not a full TAP-10 compliance check, gateway availability test or independent audit. Its results are not currently included in the original observation receipt format.

![Forgeout readiness checks](docs/evidence/deweb-readiness.webp)

*Forgeout, `6.2.272.tape`, block 77,712,556: reciprocal binding and both implementation comparisons matched; activation was reported active.*

### 4. SiteRegistry file integrity and content previews

TapeShelf retrieves registered file information and actual file bytes directly through X Layer RPC calls, then computes SHA-256 and compares it to the registry value. It exposes both hashes and file size. Users can check an individual path or check all listed paths in one action.

The batch summary distinguishes matched, mismatched, unavailable and pending checks. Complete matching coverage is shown only when every registered path is within the listed coverage and all checks succeed at the same observed block. The current limits are 25 paths and 256 KiB per file. Larger or inaccessible files do not receive a successful verification result.

Hash-matched text can be previewed without executing it. HTML content can also be reconstructed into a restricted static preview, without original scripts, styles, images, links, external resources or active controls. Text previews are capped at 12,000 characters; static reconstruction is bounded to 3,500 nodes and 40 levels. JavaScript-rendered pages may have little static content. Opening the live external application remains a separate, explicit action.

![Two registered Forgeout files with matching SHA-256 hashes](docs/evidence/file-verification.webp)

*Forgeout at block 77,712,139: both registered files were checked, with 2 matches, 0 mismatches, 0 unavailable and 0 pending. Integrity does not establish application safety.*

![Static preview of hash-matched Forgeout HTML](docs/evidence/static-preview.webp)

*Earlier development capture: the restricted preview displays Forgeout’s registered page content without executing its original scripts or loading external resources.*

### 5. Multi-RPC corroboration

Fallback transports improve availability, while an explicit comparison separately queries all three configured RPC endpoints for the same block hash and relevant inspected state. At least two matching observations and no observed disagreement are required for corroboration. Unavailable endpoints and disagreement remain visible, along with measured request duration.

This is useful when a single RPC cannot be treated as definitive. It does not establish independent provider operation, consensus, finality, cryptographic state inclusion or matching file bytes across every endpoint.

![Three matching RPC observations](docs/evidence/rpc-agreement.webp)

*An earlier mainnet inspection returned 3/3 matching endpoint observations. A later local release check also demonstrated the supported 2/3 result when one endpoint was unavailable.*

### 6. Portable, reproducible observation receipts

TapeShelf exports a JSON inspection record with a SHA-256 checksum. The receipt includes the observed address or circuit state, chain and block identity, completed file comparisons, and available RPC agreement evidence for that block. Users can copy or download it.

The recipient can import a receipt in Container X-Ray, validate its structure and checksum, then requery the recorded block to reproduce the included state and file evidence. Reproduction does not merely trust a seller's screenshot or checksum. If historical data is unavailable, or evidence differs, the UI reports the limitation rather than passing the check.

A checksum is not an authenticated signature, receipt review does not revalidate imported multi-RPC agreement claims, and historical evidence does not establish current ownership or deployment safety. Source file contents are not included in the receipt. Readiness checks and change reports are separate evidence surfaces.

![Historical receipt reproduction](docs/evidence/receipt-review.webp)

*Recorded genesis-circuit state and the `.well-known/taperelay.json` file reproduced against historical X Layer data during local testing.*

### 7. Container history and Saved Shelf

Inspection is not necessarily a one-time activity. Save a baseline and return later to compare:

- Circuit holder and container binding, where applicable.
- Runtime code hash and observed contract state.
- Native OKB balance and registered file count.
- Registered file paths and metadata, including recorded hashes.

Container history shows the saved block, latest observation, coverage and changes. Users can export the comparison, replace a baseline or remove it. Added and removed paths are only classified when coverage permits that conclusion; partial comparisons explicitly identify paths outside comparable coverage.

Saved Shelf combines bookmarks and existing baselines, allows individual or sequential batch rechecks, provides inspection links and displays comparison results. Bookmarks can be removed without deleting the underlying baseline. The current shelf limit is 50 circuits. Baselines and bookmarks are local to the browser; checks are user-initiated, not background alerts. Snapshot comparison is a comparison of recorded metadata, not a new verification of every file's bytes.

![Forgeout container baseline comparison](docs/evidence/container-history.webp)

*Earlier development capture: comparison of blocks 77,709,656 and 77,709,672 reported no differences in the observed fields, with two registered paths recorded at each block. This demonstrates the comparison and export workflow, not detection of a real change in this particular test.*

### 8. Creator listings and wallet ownership

Creators enter a coordinate, name, category and short description. TapeShelf resolves the container automatically, with an optional expected-address cross-check. An unsigned listing can be saved locally without a wallet.

For holder authentication, connect an injected EVM wallet (such as OKX Wallet or MetaMask). TapeShelf requests X Layer (`0xc4`), adding the network if necessary, and reads the current account. It checks the wallet against the circuit NFT holder before requesting an origin-bound `personal_sign` message. After signing, it checks the account, chain, container and holder again.

Holder-signed listings can be exported as JSON or shared by link. Recipients using the same TapeShelf origin can review the listing, recover and check the signature, and verify the current circuit binding and holder before saving. Listings can be edited, re-signed or removed. A nonholder cannot claim holder verification, and editing signed metadata requires a new signature to retain that status.

No spending approval, seed phrase, paid transaction or custody is required. Account or network changes invalidate the wallet connection until it is re-established. The current signing workflow supports externally owned accounts (EOAs), not every smart-contract wallet. A holder signature authenticates a listing claim, not original authorship, safety or perpetual ownership. Creator entries are local or explicitly shared; they are not published by the shared directory workflow. Nonholder rejection has been demonstrated; a successful live holder-signed exchange remains to be tested with a real holder.

![Creator listing with nonholder warning](docs/evidence/holder-check.webp)

*Earlier development capture: the connected wallet was not the current holder of Forgeout’s circuit. The listing flow reported the mismatch; this is negative-path evidence, not a successful creator signature.*

### 9. Accessible product interface

A restrained, responsive interface keeps discovery and search prominent. Network telemetry (chain ID, live block, gas price, RPC check time and the circuit/container/SiteRegistry selector) is available in an expandable header panel. Technical index details are separate from the main browsing experience. Light and dark modes preserve the selected preference across refreshes. No user must connect a wallet simply to browse or inspect.

## TapeOut and X Layer integration

TapeShelf is an application built around existing TapeOut contracts and on-chain data. It does not deploy a new processor or execute a new circuit, and it does not claim to use every ecosystem kit.

| Integration | How it creates product value |
| --- | --- |
| Processor Factory | Enumerates processors, resolves a processor number and checks processor membership. |
| Circuit NFTs | Reads the holder of a circuit through `ownerOf` for inspection and authenticated creator claims. |
| Container Opener | Resolves the bound container through `accountOf` and checks `isOpened`. |
| ERC-6551 container identity | Cross-checks the NFT binding in the reverse direction. |
| SiteRegistry | Reads registered paths, file metadata and file bytes for discovery, integrity checks and previews. |
| DomainBinding | Reads activation and canonical `Bound` events for incremental website discovery. |
| ERC-1967 implementation slots | Compares SiteRegistry and DomainBinding implementations against TAP-10 references. |
| TapeKit gateway | Provides an external route to open a discovered DeWEB application. |
| X Layer | Provides mainnet state, block identity, logs, bytecode, balances, gas and nonces. |

### Contract references

These are the X Layer contract addresses configured in [`src/lib/xlayer.ts`](src/lib/xlayer.ts), with implementation references in [`src/lib/readiness.ts`](src/lib/readiness.ts).

| Contract | Address on X Layer |
| --- | --- |
| Processor Factory | [`0x1f09daefa827f02cbb40967cc91b259763760761`](https://www.okx.com/web3/explorer/xlayer/address/0x1f09daefa827f02cbb40967cc91b259763760761) |
| Container Opener | [`0x536add8f30f03b69f6fbf29d425a816a0dc50106`](https://www.okx.com/web3/explorer/xlayer/address/0x536add8f30f03b69f6fbf29d425a816a0dc50106) |
| SiteRegistry | [`0xd6efb7adcc9c83dc4924ad56f6a8e4e969b9adb6`](https://www.okx.com/web3/explorer/xlayer/address/0xd6efb7adcc9c83dc4924ad56f6a8e4e969b9adb6) |
| DomainBinding | [`0x68809fd2fb343aa57d0aeb7f33defe477c9666f9`](https://www.okx.com/web3/explorer/xlayer/address/0x68809fd2fb343aa57d0aeb7f33defe477c9666f9) |

The TAP-10 references can evolve. A differing implementation must be investigated, not automatically described as malicious.

## Architecture

```mermaid
flowchart LR
    A[Processor Factory] --> B[Circuit NFT]
    B --> C[Container Opener]
    C --> D[Bound container]
    D --> E[SiteRegistry]
    D --> F[DomainBinding]
    E --> G[File verification and metadata]
    F --> H[Incremental discovery]
    G --> I[TapeShelf]
    H --> I
    I --> J[Receipts and history]
    I --> K[Discovery and external launch]
```

The React/TypeScript frontend reads X Layer with viem. Read operations check chain ID 196; inspections pin a mined block and check its hash before accepting related observations. The static frontend is independent of a database or application server. A separate scheduled indexer can publish updated public discovery data; personal data remains browser-local.

### Discovery pipeline

TapeShelf combines four sources, deduplicating coordinates:

1. **Curated references.** Twelve documented ecosystem applications with attributed sources.
2. **Processor snapshot.** Directly probe circuit #1 for selected processors. A positive candidate needs an opened container, deployed code, matching reciprocal token identity and an HTML path within the first 25 registered paths. Batches use four concurrent probes, a pinned block and atomic writes; earlier positive observations are retained when rechecks are unavailable.
3. **Recent binding events.** Scan canonical `DomainBinding.Bound` events. The initial scan covers the most recent 640 blocks ending 12 blocks behind the head (a delay, not finality). Browser sync reads up to four 80-block ranges per cycle, approximately every minute while visible. It preserves the cursor on failure and anchors completed ranges by block hash. Candidate pairs are checked against direct resolution and HTML path evidence; pending candidates are retried. A changed anchor requires an explicit reset rather than silently claiming valid history.
4. **Public shared feed.** A validated JSON document merges the generated snapshot, metadata and persistent recent event observations. A scheduled GitHub Actions workflow is included to refresh and publish it without rebuilding the frontend.

For metadata enrichment, the indexer retrieves a registered HTML file, prefers `index.html`, verifies the bytes at the recorded block, and extracts explicit head title and description using Python's standard library. Original scripts are never executed. Website-supplied text is not proof of creator identity. Curated labels are preserved; unnamed candidates retain their coordinate and unclassified sites remain under Other. No competitor directory API is needed.

### Shared directory refresh

```mermaid
flowchart TD
    A[X Layer contracts and events] --> B[Processor probes and log scanner]
    B --> C[Hash-matched HTML metadata]
    C --> D[Validated shared JSON feed]
    D --> E[TapeShelf frontend]
    F[Bundled snapshot] --> E
    G[Browser recent discovery] --> E
```

The included workflow targets a 30-minute cadence on `main`. It runs the unit and metadata tests, refreshes up to 12 processor probes, enriches metadata, scans up to 64 recent 80-block ranges and commits the generated data files only. The configured browser refreshes the public feed about every two minutes while visible. Validation rejects malformed or oversized feeds and guards against older or regressive snapshots; the last usable index remains if fetching fails.

Local publishing and synchronization have passed on mainnet. Remote GitHub Actions execution and production feed consumption are pending activation and validation. Scheduler delays, RPC errors and CDN caching can affect freshness. The recent cache is bounded to 500 candidate pairs, the feed is bounded to 4 MiB, and complete historical circuit enumeration, custom domains and every publication method are outside the current coverage. Public discovery synchronization is distinct from paid personal background monitoring, which is proposed, not implemented.

## Ecosystem applications

TapeShelf helps users discover and inspect existing applications instead of competing with their underlying services. These initial curated references illustrate the range of use cases:

| Project | Coordinate | Source |
| --- | --- | --- |
| Forgeout | `6.2.272.tape` | [Project](https://github.com/davieslennox0/tapeout-forge) |
| Fusebox | `15.2.272.tape` | [Project](https://github.com/0xdopewilly/fusebox) |
| TapeRelay Chat | `1388.2.265.tape` | [Project](https://www.taperelay.com/) |
| ProofDrop | `1.2.413.tape` | [Project](https://github.com/PhiBao/proofdrop) |
| TapeID | `1.2.245.tape` | [Project](https://github.com/JogJohgoeg/tapeid) |
| Tape Pool | `1.2.382.tape` | [Project](https://github.com/TapePool/TapePool-Dapp/) |
| PeekBox | `1.2.339.tape` | [Ecosystem catalogue](https://tape4fun.com/en/ecosystem.html) |
| SnapVault | `10.2.6.tape` | [Ecosystem catalogue](https://tape4fun.com/en/ecosystem.html) |
| TapeXCafé | `1.2.357.tape` | [Ecosystem catalogue](https://tape4fun.com/en/ecosystem.html) |
| YouTape | `1.2.416.tape` | [Ecosystem catalogue](https://tape4fun.com/en/ecosystem.html) |
| Dolphin Radar | `11.2.4.tape` | [Ecosystem catalogue](https://tape4fun.com/en/ecosystem.html) |
| SafeRouter Receipt Desk | `2.2.409.tape` | [Ecosystem catalogue](https://tape4fun.com/en/ecosystem.html) |

Additional discovered titles include Circuit Commons, TapePack, Bulla, Gris, ExitProof and TapeGate Agent. These are website-supplied titles from the recorded metadata collection, not endorsements or evidence of partnerships.

## Target users, distribution and commercial potential

TapeShelf starts with TapeOut developers and users, where the underlying protocol already provides a concrete software asset model. Its long-term market is the people and organizations that need to review on-chain software and integrate reliable evidence into their decisions.

| User | Problem solved | How to reach them | Why they return |
| --- | --- | --- | --- |
| Application users | Finding useful DeWEB applications and understanding the published deployment. | Ecosystem directories, community channels, developer-shared links and search. | New applications, saved collections, repeat integrity checks. |
| Creators and development teams | Providing discoverable, inspectable deployment references and reducing manual evidence-sharing work. | Direct outreach to TapeOut builders, onboarding guides and shareable listing links. | New releases, deployment reviews, updated ownership claims. |
| Circuit NFT buyers and technical reviewers | Understanding the container and its observed state before evaluating an asset. | Marketplace communities, inspection links shared by sellers and buyer education. | New acquisition decisions and changes to previously inspected assets. |
| Marketplaces and ecosystem services | Integrating protocol-specific inspection into existing workflows instead of building another inspector. | Developer integrations and targeted partnership outreach. | Repeat evidence requests and changing inventory. |

### Proposed revenue model

The free product is useful on its own. Revenue should come from reducing recurring work and integrating inspection evidence, not selling trust badges or charging users for a public blockchain read.

| Offering | Proposed charging model | Reason customers would pay |
| --- | --- | --- |
| Professional container monitoring | Subscription for teams and portfolios | Automated change detection and notifications reduce repetitive manual review. |
| Verification API and evidence automation | Usage-based plans | Marketplaces and developers can integrate normalized, reproducible evidence into their own tools. |
| Marketplace integrations | Commercial integration agreements | Asset review workflows can be improved without rebuilding TapeOut-specific discovery and inspection logic. |
| Sponsored discovery | Clearly disclosed paid placements | Creators can reach relevant ecosystem users without purchasing a verification outcome. |

Monitoring, API billing, marketplace agreements and sponsored placements are **proposed commercial services**, not shipped paid functionality or existing revenue. Basic discovery, local repeat checks and receipts remain free. Verification labels must never depend on payment.

### Go-to-market and retention

The first distribution channel is the existing TapeOut ecosystem: creators share their app pages and inspection links; buyers and reviewers receive reproducible receipts; new users encounter applications through a searchable directory. The next step is to validate willingness to pay with creators, technical reviewers and marketplace operators before building paid automation.

Key metrics to measure are unique directory visitors, inspections per visitor, saved containers, repeat baseline checks, shared receipt imports, creator listing conversions and professional integration pilots. These are proposed metrics, not reported traction. A static frontend, bounded index jobs and read-only workflows keep early operating complexity low; higher-volume services would need dedicated indexing capacity and operational guarantees.

## What makes TapeShelf different

TapeShelf is not designed to be another general-purpose explorer, a trading venue or a DeWEB browser. It combines existing ecosystem capabilities into a workflow focused on software-asset due diligence.

| Design decision | Value |
| --- | --- |
| Independent discovery plus direct contract inspection | A directory reference is a starting point, not the final evidence. |
| Compare actual file bytes with registered hashes | Inspect what was published, rather than relying on a listing label. |
| Historical, reproducible receipts | A recipient can recheck a seller's recorded evidence instead of trusting a screenshot. |
| Persistent local baselines and saved collections | A reason to return when ownership or deployed state changes. |
| Holder-authenticated shareable listings | A creator can substantiate a claim using the current circuit holder, without buying an endorsement. |
| Explicit coverage and failure states | Incomplete or unavailable evidence is not silently promoted to a successful check. |
| Wallet-free inspection and simplified UX | Low technical and financial barriers for Web2 and Web3 users. |

The innovation is the integration of these capabilities into one repeatable workflow, not an assertion that no other TapeOut tool supports any individual capability. TapeShelf complements explorers, gateways, directories and marketplaces.

## Try the core workflow

1. Open Discover and search for **Forgeout** or `6.2.272.tape`.
2. Select **Inspect**, review the holder, container, code, balance and block information.
3. Run **Check readiness**, then **Check all listed files**. Review coverage and compare the registered and computed hashes.
4. Open a static content preview of the verified HTML, or separately launch the external application.
5. Run **Compare RPCs**. Download an observation receipt, open the X-Ray tab, import the receipt and recheck the recorded block.
6. Save a baseline in Container history. Save the application to your shelf and use **Recheck** or **Check saved baselines** on a subsequent observation.
7. Test `1.2.0.tape` or the Processor Factory address using the unified search. Optional creator testing: save an unsigned listing and confirm that a nonholder cannot sign as the holder. A real holder can test signing and import on the same origin.

All core read-only checks use real X Layer mainnet data. No OKB purchase is necessary. Current observations may differ from the historical screenshots.

## Development and deployment

**Stack:** React 19, TypeScript, Vite, Tailwind CSS, viem, lucide-react, Node.js and Python 3 (standard library for metadata parsing). Node 22 is recommended. The project uses an npm lockfile for reproducible installs.

```bash
npm ci
npm test
npm run test:metadata
npm run dev
```

Open `http://127.0.0.1:5173/`. Stop with Ctrl+C.

### Mainnet and index operations

```bash
npm run check:chain
npm run check:discovery
npm run index:directory -- --from 330 --limit 30
npm run index:metadata
npm run index:publish
npm run index:sync
```

These commands are read-only on-chain. The index commands update generated local observation files. Use `npm run index:directory -- --limit 40` to continue from the first unprobed processor; select `--from` explicitly to recheck a range. Preserve collected files instead of replacing them with empty seeds.

Configured RPCs:

- `https://xlayerrpc.okx.com`
- `https://rpc.xlayer.tech`
- `https://rpc.nodeflare.app/xlayer/public`

### Production build

```bash
npm audit
npm test
npm run test:metadata
npm run build
npm run check:release
```

Output: `dist/`. Deploy only this directory to an HTTPS static host such as Cloudflare Pages. No secret RPC credentials are required. For an actual public repository, set the feed's repository identifier at build time:

```bash
VITE_DIRECTORY_REPOSITORY=theeagle2407/tapeshelf npm run build
npm run check:release
```

The example assumes the intended repository name; change it if the published repository differs. The corresponding feed URL is `https://raw.githubusercontent.com/theeagle2407/tapeshelf/main/directory/index.json`. Enable the included **Refresh shared directory** workflow, run it manually once, and check the generated feed and application network details. The workflow needs write access to its own repository contents. Do not commit secrets. Use the permanent HTTPS origin for sharing signed listings.

### Repository layout

```text
.github/workflows/directory.yml   Scheduled directory refresh
 directory/index.json           Public discovery observations
 public/_headers                Static hosting security headers
 scripts/                       Chain checks, index jobs, release checker
 src/main.tsx                   Discovery, X-Ray, creator and wallet UI
 src/ReadinessPanel.tsx          Protocol readiness checks
 src/ReceiptReviewPanel.tsx      Historical receipt review
 src/SnapshotPanel.tsx           Container history
 src/SavedShelf.tsx              Bookmarks and repeat checks
 src/VisualPreview.tsx           Static content preview
 src/lib/                       Chain reads, parsing, evidence, indexing,
                                listings, metadata, history and theme
 tests/                         Unit and metadata parser tests
 docs/evidence/                 Actual development screenshots
```

Generated inputs: `src/lib/shared-index-data.ts`, `src/lib/site-metadata-data.ts`, `directory/index.json`. The published feed is public protocol observation data, not a registry of personal listings or wallet secrets.

## Testing, evidence and release status

The development workflow includes TypeScript tests covering coordinates, file coverage, creator claims, discovery, receipts, readiness, public-feed validation, snapshot comparisons, shelf storage, static previews, metadata and theme preferences, plus Python metadata parser tests.

The locally demonstrated mainnet evidence includes successful circuit resolution, file retrieval and SHA-256 matches, all four readiness checks for Forgeout, multi-RPC corroboration, historical receipt reproduction, baseline comparison, positive website discovery and metadata extraction. Build 16 local synchronization preserved 489 processor observations and 46 metadata records. The reported dependency audit returned zero vulnerabilities, and the latest theme-enabled TypeScript/Vite production build and local artifact checker passed on December 5, 2026.

The latest release checker recorded a five-file production artifact inventory, verified local entrypoint asset references and checked security headers. Bundle-size and mixed dynamic/static import warnings were non-fatal. A clean npm audit and release inventory are not independent application security audits or proof of deployment parity.

| Status | Capability |
| --- | --- |
| Demonstrated locally | Mainnet discovery and inspection, file and readiness checks, RPC comparison, historical receipts, baseline comparison, directory publishing/synchronization, production compilation. |
| Implemented; further live validation needed | Holder-signed listing exchange, remote scheduled publishing and production feed consumption, complete public release smoke test. |
| Proposed | Personal automated monitoring, commercial APIs, billing and marketplace partnerships. |
| Outside current scope | Exhaustive circuit and custom-domain census, full TAP-10 verification, cryptographic state proofs, live execution of arbitrary website previews, trading and custody. |

Before final release, verify the public site, response headers, actual deployed artifact hashes, feed freshness, mainnet inspection and receipt reproduction in a clean browser. Repeat wallet and theme checks on the permanent origin.

## Security and interpretation

TapeShelf reads public blockchain data. It does not hold user assets, request a seed phrase, sign transactions or request token spending permissions. Bookmarks, baselines, personal listings and theme preferences are stored in the browser. Website metadata is displayed as data; previews do not execute original website code. External gateway pages and project links have their own trust boundaries. The deployed security headers restrict script and connection origins, framing and unnecessary browser permissions; inline styles are retained for static preview presentation.

An observation can become stale; a matching hash establishes correspondence with the declared registry bytes, not source-code quality, economic value or freedom from vulnerabilities. RPC observations do not establish consensus or finality. Coverage limits and missing evidence must remain visible. Use TapeShelf to inform review, not as a substitute for a security audit or a guarantee of asset value.

## Built for TapeOut on X Layer

TapeShelf was developed for X Layer TapeOut Accelerate as a practical product that uses existing TapeOut contracts, circuit NFTs, DeWEB registry data and gateway infrastructure to solve the discovery and evaluation problem. The event development includes the directory, direct chain resolution, readiness and file verification, receipts, change comparisons, saved collections, creator workflow, independent indexer, metadata enrichment, shared-feed infrastructure and interface refinements documented above.

**The goal is to make on-chain software easier to find, easier to understand and easier to revisit — from first discovery to reproducible evidence.**
