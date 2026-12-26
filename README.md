# 🖨️ PaperPal — Campus Smart Printing

**A print-order workflow prototype for students and campus print shops.**

PaperPal explores how a student could compare nearby print shops, configure a print job, review document layout, and follow its progress from the print queue to collection. The companion shop view brings order status, pickup racks and a simulated settlement summary into one workspace.

> **Prototype status:** built for exploration and demonstration. Payments, escrow and fulfillment are simulated; this is not a live printing or payment service.

## What you can explore

| Student workflow | Shop workflow |
| --- | --- |
| Browse shops by print services, rates and preferences | Review queued, printing and ready orders |
| Estimate page, copy, binding and bulk-print costs | Update order progress and manage pickup racks |
| Save frequently used print presets | Explore OTP collection and settlement interfaces |
| Preview layouts and review illustrative preflight issues | Explore shop registration and review flows |
| Choose pickup or delivery and see order tracking | View a dashboard of demo order metrics |

## How it's built

```
React + TypeScript / Vite
   ├── Student workspace and shop dashboard
   ├── Pricing and document-preview utilities
   ├── Firebase Auth + Firestore client
   └── Express API
          ├── Metadata-based preflight / optional Gemini
          └── In-memory order, review and settlement fixtures
```

- **Interface:** React 19, TypeScript, Tailwind CSS, Motion and Lucide icons.
- **Server:** Express with Vite development middleware.
- **Data:** Firebase Authentication and Firestore integration, browser-local presets and in-memory demonstration endpoints.
- **Preflight:** optional Gemini requests using filename, page count and other metadata, plus deterministic sample and fallback findings. It does not inspect the full PDF on the server or guarantee print readiness.

## Run locally

Prerequisites: Node.js 22+ and [Bun](https://bun.sh/). Use a separate test Firebase project rather than the checked-in applet configuration for sign-in and persistence experiments.

```bash
git clone https://github.com/revankarsushant46-cyber/PaperPal---Campus-Smart-Printing.git
cd PaperPal---Campus-Smart-Printing
bun install --frozen-lockfile
bun run dev
```

Open **http://localhost:3000**. The development server binds to all interfaces; keep it on a trusted local machine and do not expose its endpoints or sample records to public traffic.

### Configuration

- For a Firebase-enabled trial, configure your own project and Firestore database in `firebase-applet-config.json`; enable Google sign-in and configure authorized domains. Review `firestore.rules` before testing. Do not point this prototype at production data.
- Optionally set `GEMINI_API_KEY` in a local `.env` file using `.env.example` as a reference. The AI path runs on the server; leave the key unset to exercise the demo/fallback flow. Never commit credentials or use confidential filenames when testing.
- `PORT` overrides the default server port (3000).

## Quality checks

```bash
npm test
bun run lint
bun run build
```

The [CI workflow](.github/workflows/ci.yml) runs offline tests for print pricing, preflight response handling and preview-model behavior, then type-checks and builds the app. It does not validate a live payment provider or Firebase deployment.

## Before a real deployment

- Remove personal-looking fixture fields and use fictional sample data only.
- Authenticate and authorize every server endpoint; enforce student/shop ownership and access rules in end-to-end tests.
- Implement actual file validation and proofing, secure document handling and deletion policies.
- Replace simulated payment, escrow, pickup verification and settlement with audited integrations and transactional persistence.

The existing implementation is a product exploration, not a security or privacy guarantee.

---

**Project goal:** make the campus print-order experience more understandable, predictable and convenient — from selecting a shop to collecting a finished job.
