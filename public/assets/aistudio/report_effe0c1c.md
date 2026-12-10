\# Holy Eucharist Backend Verification\
\
Verification date: 2026-12-10 (updated)\
\
\## Executive status\
\
\| Area | Result |\
\|---|---|\
\| Migration \`0046\` on a clean local PostgreSQL cluster | \*\*PASS\*\* — all 47 migrations, \`0000\` through \`0046\`, applied in order |\
\| Migration \`0046\` on isolated \`.env.test\` Neon branch | \*\*PASS\*\* — journal hash, tables, columns, constraints, foreign keys and indexes verified |\
\| Lifecycle API and database persistence | \*\*PASS\*\* — route tests ran against \`.env.test\`; media provider was mocked |\
\| Production identity and migration journal | \*\*PASS\*\* — production \`.env\` target verified; \`0045\` and \`0046\` recorded and schema checked read-only |\
\| Production snapshot/recovery | \*\*USER-CONFIRMED\*\* — manual snapshot details and recovery verification were provided by the user; not independently inspected |\
\| Production migration | \*\*PASS\*\* — approved standard migration sequence applied \`0045\` and \`0046\` |\
\| Production application-data writes, API request, deployment, Cloudinary request | \*\*NOT PERFORMED\*\* |\
\
\## Corrected database execution history\
\
The prior reconciliation report contained a contradiction: its Section 9 claim that no live Neon database had been contacted and no production migration had run was incorrect for migration \`0044\`. The report's Section 14 statement that \`0044\` had been applied is supported by the migration journal and prior execution record.\
\
\### Migration \`0044\` — production\
\
\- Target: \`.env\` \`DATABASE_URL\`; Neon project \`fancy-bird-97731010\`, production branch \`br-falling-paper-bjpen3y4\`, endpoint \`ep-bitter-star-bjxuvf22\`, database \`Asffuta\`.\
\- Execution command recorded in the prior task: \`npx drizzle-kit migrate\`. \`drizzle.config.ts\` imports \`dotenv/config\`, and the invocation used \`.env\`.\
\- The read-only production journal query returned migration row \`id=111\`, hash \`41a97913f73012e99b4f2b6ca73d507a3f0c2720a7c20f758b58f45f0a8f297b\`, matching \`0044_bible_study_import_lifecycle.sql\`.\
\- The pre-command journal state was not captured, so the exact set of migrations newly applied by that earlier command cannot be reconstructed. This follow-up did not rerun it.\
\
\### Migration \`0046\` — isolated test branch verification\
\
\- Target: \`.env.test\` \`DATABASE_URL\`; Neon project \`fancy-bird-97731010\`, test branch \`br-broad-grass-bj8vlb0l\`, endpoint \`ep-raspy-bird-bj6z3ole\`, database \`Asffuta\`.\
\- The test branch was verified to differ from the production branch and endpoint. The migration command was \`npx drizzle-kit migrate\`, with \`DATABASE_URL\` loaded in the process from \`.env.test\`; neither environment file was edited.\
\- Before applying \`0046\`, the test branch journal ended at \`0045\`. The command applied the pending migration successfully.\
\- The new journal entry is \`id=113\`, \`created_at=1797000000001\`, hash \`60346d057fdeec9fe15fef9b194cef91a85da5089d60574a850b4c202b96bc74\`, matching the local \`0046\` migration file.\
\- Read-only catalog checks confirmed all three tables, every declared column, the primary/unique/check constraints, all five foreign-key relationships, and both version indexes. The one-published-version partial unique index and document/version unique index were present.\
\- The migration is DDL-only and only creates the three Holy Eucharist tables; it does not alter existing tables, constraints, or indexes. The new tables contained zero rows before lifecycle tests. Tests subsequently created and removed their own rows; post-test read-only counts were zero for documents, versions, activation rows, test media assets, and generated test users.\
\
\### Clean-start migration chain\
\
A disposable local PostgreSQL cluster applied all 47 journal entries from \`0000\` through \`0046\`. The final journal hash matched the \`0046\` file and all three Holy Eucharist tables existed. The temporary cluster and its data directory were stopped and removed.\
\
\### Production identity and state before the December migration\
\
A read-only transaction used \`default_transaction_read_only=on\` and confirmed:\
\
\- Database \`Asffuta\`, role \`neondb_owner\`, PostgreSQL \`18.7\`.\
\- Neon project \`fancy-bird-97731010\`, branch \`br-falling-paper-bjpen3y4\`, endpoint \`ep-bitter-star-bjxuvf22\`, matching the production target previously confirmed by the owner.\
\- At that time, the latest journal entry was \`0044\` (row \`id=111\`); \`0045\` and \`0046\` were pending, and no \`holy_eucharist\_\*\` tables existed.\
\
No credentials or connection string were displayed. \`.env\` and \`.env.test\` were not modified.\
\
\## Production snapshot confirmation and migration\
\
The user reported taking a manual production snapshot, identified it as \`production\`, provided a timestamp around \`2026-12-10 11:57 UTC\` (also reporting a \`production_old_2026-12-10T11:50:00Z\` label and size of \`111.36 MB\`), and stated that recovery was verified. The reported database endpoint matched the previously verified production endpoint. The snapshot itself was not independently inspected in this environment.\
\
The user explicitly requested production migration and approved applying both pending migrations because the standard Drizzle migrator applies the full pending sequence. Using \`.env\` and the established command \`npx drizzle-kit migrate\`, the command applied \`0045\` followed by \`0046\`.\
\
Read-only post-migration verification confirmed:\
\
\- Production remains project \`fancy-bird-97731010\`, branch \`br-falling-paper-bjpen3y4\`, endpoint \`ep-bitter-star-bjxuvf22\`, database \`Asffuta\`.\
\- Production journal row \`id=112\` records \`0045_bible_study_lesson_page_provenance.sql\`, hash \`b70b7aafa11c9e26d79e9ee20bab0a0aaa4c849f7e35e13fb65176971dd3c5e2\`.\
\- Production journal row \`id=113\` records \`0046_holy_eucharist_content_management.sql\`, hash \`60346d057fdeec9fe15fef9b194cef91a85da5089d60574a850b4c202b96bc74\`.\
\- \`bible_studies.source_page_range\` exists as nullable JSONB.\
\- All Holy Eucharist tables, columns, foreign keys, checks, unique constraints, and indexes exist, including the single-published-version partial unique index.\
\- The Holy Eucharist tables contained zero rows immediately after migration. Migration \`0045\` adds one nullable column; \`0046\` creates three new tables. Neither migration inserts application content.\
\
No \`.env\` value was edited. No production API request, content/activation write, deployment, Cloudinary request, \`drizzle-kit push\`, or migration rollback was performed.\
\
\## Lifecycle verification on \`.env.test\`\
\
\`tests/holyEucharist.routes.test.ts\` uses the real Express routes, auth/session middleware, PostgreSQL persistence, and a mocked media provider. It does not call Cloudinary.\
\
Verified in the successful route flow:\
\
\- Coordinator and member authorization; unauthenticated and unauthorized responses.\
\- Missing/invalid PDF and content/query/activation validation responses.\
\- PDF ingestion creates a persisted draft with source PDF metadata.\
\- A forced database insertion failure rolls back the document/asset/version transaction and invokes the storage compensation path.\
\- Admin version list/retrieval, draft revision/update, approval, publication, and missing-record behavior.\
\- Unreviewed extraction cannot be approved; a reviewed version can be approved and published; publishing a revision archives the previous version and preserves the original PDF association.\
\- Activation is server-timed, lasts exactly 48 hours, can be disabled early, and gates member content. Disabled alternatives remain stored but are omitted from member content.\
\- Member content is unavailable before activation and after early disable.\
\
\`tests/holyEucharist.test.ts\` and \`tests/holyEucharist.service.test.ts\` also verify the 29-page source extraction and source-line order, alternative validation/filtering, expiry behavior, and mocked raw-PDF metadata/checksum/provider compensation.\
\
The first database-backed activation test exposed a defect: the raw SQL \`now()\` result was treated as a JavaScript \`Date\`, causing enablement to fail. The repository now calculates availability in PostgreSQL, preserving the database clock as the source of truth.\
\
\## Final validation\
\
\`\`\`text\
npx vitest run tests/holyEucharist.routes.test.ts tests/holyEucharist.test.ts tests/holyEucharist.service.test.ts\
Result: 3 test files passed, 7 tests passed.\
\
npx tsc --noEmit\
Result: passed.\
\
npm run build\
Result: passed.\
\
npx drizzle-kit check\
Result: passed.\
\
git diff --check\
Result: passed.\
\`\`\`\
\
The route integration suite ran against the isolated \`.env.test\` Neon branch. Cloudinary was mocked. No production API request, application-data write, \`0046\` production migration, deployment, or live Cloudinary call was made.\
\
\## Remaining limitations\
\
\- Production schema migration is verified, but production content persistence and member-facing behavior have not been tested or populated.\
\- The snapshot and recovery capability are user-reported; they were not independently inspected in this environment.\
\- No application deployment was performed. Coordinate a separate deployment after confirming the deployed application version is compatible with migrations \`0045\` and \`0046\`.\
\- No frontend workspace was available for implementation or visual testing. The frontend contract is in [HOLY_EUCHARIST_FRONTEND_INTEGRATION.md]\(./HOLY_EUCHARIST_FRONTEND_INTEGRATION.md).\
\- Extraction flags ambiguous alternative boundaries for human review; it does not rewrite source text or invent missing variable Collect-for-the-Day or Proper Preface wording.\
\# Holy Eucharist PDF Ingestion and Backend Contract\
\
\## Architecture findings\
\
\- Backend: TypeScript, Express 5, PostgreSQL, Drizzle ORM.\
\- Authentication: active sessions are read from the \`asf_session\` cookie by \`requireAuth\`.\
\- Authorization: \`requireOffice("publicity-coordinator")\` checks the user's assigned executive office. No separate Holy Eucharist role or module existed.\
\- Upload/storage: Multer memory uploads, \`file-type\` content detection, and the shared media provider. Cloudinary stores PDFs as raw media; \`media_assets\` records their URL, provider ID, filename, MIME type, size, tags, and uploader.\
\- API conventions: success responses use \`{ success, data, message, meta? }\`; failures use \`{ success: false, error: { code, message, details } }\`.\
\- Existing CMS and Bible Study models use relational records with JSONB for nested content. No frontend source or Holy Eucharist implementation was present in this backend workspace.\
\
\## Source PDF inspection and scope\
\
The supplied PDF was parsed with the repository's installed \`pdf-parse\` library. It contains 29 pages. The member reading order starts at \*\*The Preparation\*\* (page 2) and ends with the dismissal (page 29); the cover remains available through the archived original PDF.\
\
The extracted top-level order is:\
\
1\. The Preparation (pages 2–8), including the Collect for Purity.\
2\. The Ministry of the Word (pages 8–10).\
3\. The Intercession (pages 10–18).\
4\. The Ministry of the Sacrament (pages 18–29), ending with dismissal.\
\
Seasonal opening material present in the source is preserved and tagged: Advent/Lent, Christmas, Easter Day to Pentecost, and Pentecost. The PDF refers to the Collect for the Day and Proper Prefaces but does not provide their variable wording. The extraction preserves the source instructions, flags these passages for review, and does not invent missing text.\
\
The source contains multiple \`OR\` markers, including in the Act of Penitence, Intercession, Peace, preparation of the gifts, Eucharistic prayers, distribution, post-communion, and dismissal. Some marker boundaries do not identify their branch scope unambiguously. Extraction keeps the original marker and surrounding blocks in order and flags unresolved markers for coordinator grouping. The source does not identify a primary branch; approval requires an administrator to choose exactly one enabled primary branch. Disabled branches remain stored.\
\
\## Content and persistence model\
\
Migration \`0046_holy_eucharist_content_management.sql\` adds:\
\
\- \`holy_eucharist_documents\`: stable document identity and title.\
\- \`holy_eucharist_versions\`: version number, draft/approved/published/archived state, structured JSONB content, extraction warnings, source checksum/page count, original PDF asset, and creator/approver timestamps. A partial unique index permits one published version per document.\
\- \`holy_eucharist_activation\`: singleton activation window with server-generated \`enabled_at\`, \`expires_at\`, early \`disabled_at\`, and updater.\
\
The JSONB tree is versioned and validated at the API boundary. It has ordered sections and recursive nodes for headings, source text, speaker lines, rubrics, unresolved alternative markers, and reviewed alternative groups. Nodes retain page ranges, seasonal tags, and review flags. A reviewed alternative group stores ordered branches with \`enabled\`, \`primary\`, and child nodes. The source PDF remains a separate \`media_assets\` record and is never replaced by extracted text.\
\
Upload creates a \*\*draft\*\*. Saving corrections does not approve or publish it. Approval is blocked while any review flag or ungrouped alternative remains, or unless every alternative group has exactly one enabled primary. Publishing is a separate coordinator action; a previous published version is retained as archived. Activation is independent of publication and can be disabled without deleting content.\
\
\## API contract\
\
All routes are under \`/api/holy-eucharist\`. Authentication uses the existing \`asf_session\` cookie; browser clients use \`credentials: "include"\`.\
\
\| Method and path | Access | Request | Response |\
\|---|---|---|---|\
\| \`POST /admin/versions\` | Authenticated Publicity Coordinator | \`multipart/form-data\`, required \`file\` PDF, max 10 MiB and 100 pages | \`201 ApiSuccess<{ version: HolyEucharistVersionDetail; extractionWarnings: string[] }>\` |\
\| \`GET /admin/versions?page=1&limit=20\` | Coordinator | Optional pagination | \`ApiSuccess\<HolyEucharistVersionSummary[]>\`, \`meta.total/page/limit\` |\
\| \`GET /admin/versions/:id\` | Coordinator | UUID path ID | \`ApiSuccess\<HolyEucharistVersionDetail>\`; includes original PDF URL and editable draft content |\
\| \`POST /admin/versions/:id/revise\` | Coordinator | No body | \`201 ApiSuccess\<HolyEucharistVersionDetail>\`; creates a new draft from the selected version |\
\| \`PUT /admin/versions/:id\` | Coordinator | \`{ "content": HolyEucharistContent }\` | \`ApiSuccess\<HolyEucharistVersionDetail>\`; drafts only |\
\| \`POST /admin/versions/:id/approve\` | Coordinator | No body | \`ApiSuccess\<HolyEucharistVersionDetail>\` |\
\| \`POST /admin/versions/:id/publish\` | Coordinator | No body | \`ApiSuccess\<HolyEucharistVersionDetail>\` |\
\| \`GET /admin/activation\` | Coordinator | No body | \`ApiSuccess\<ActivationState>\` |\
\| \`PUT /admin/activation\` | Coordinator | \`{ "enabled": true }\` or \`{ "enabled": false }\` | \`ApiSuccess\<ActivationState>\`; enable requires a published version |\
\| \`GET /availability\` | Authenticated member | No body | \`ApiSuccess\<ActivationState>\` |\
\| \`GET /\` | Authenticated member | No body | \`ApiSuccess\<PublishedHolyEucharist>\` only while enabled and unexpired |\
\
Activation request timestamps are not accepted from clients. Enable records database-server time and sets expiry to 48 hours later; another enable starts a new 48-hour window. Disable records server time immediately. Member content reads check the expiry against database \`now()\` and return HTTP \`503\` with \`HOLY_EUCHARIST_UNAVAILABLE\` if disabled, expired, or unpublished.\
\
\### TypeScript content shape\
\
\`\`\`ts\
type HolyEucharistVersionStatus = "draft" | "approved" | "published" | "archived";\
type HolyEucharistSeason = "advent" | "lent" | "christmas" | "easter" | "pentecost";\
\
interface HolyEucharistPageRange {\
&#x20; startPage: number;\
&#x20; endPage: number;\
}\
\
interface HolyEucharistNodeBase {\
&#x20; id: string;\
&#x20; order: number;\
&#x20; sourcePageRange: HolyEucharistPageRange | null;\
&#x20; seasonTags: HolyEucharistSeason[];\
&#x20; needsReview: boolean;\
&#x20; reviewNotes: string[];\
}\
\
type HolyEucharistNode =\
&#x20; \| (HolyEucharistNodeBase & { type: "heading" | "text" | "rubric" | "alternative_marker"; text: string })\
&#x20; \| (HolyEucharistNodeBase & { type: "speaker_line"; speaker: string; text: string })\
&#x20; \| (HolyEucharistNodeBase & { type: "alternative_group"; label: string; branches: HolyEucharistAlternativeBranch[] });\
\
interface HolyEucharistAlternativeBranch {\
&#x20; id: string;\
&#x20; label: string;\
&#x20; order: number;\
&#x20; enabled: boolean;\
&#x20; primary: boolean;\
&#x20; nodes: HolyEucharistNode[];\
}\
\
interface HolyEucharistSection {\
&#x20; id: string;\
&#x20; title: string;\
&#x20; kind: "main_order" | "seasonal" | "other";\
&#x20; order: number;\
&#x20; sourcePageRange: HolyEucharistPageRange | null;\
&#x20; seasonTags: HolyEucharistSeason[];\
&#x20; nodes: HolyEucharistNode[];\
}\
\
interface HolyEucharistContent {\
&#x20; schemaVersion: 1;\
&#x20; sections: HolyEucharistSection[];\
}\
\
interface HolyEucharistVersionSummary {\
&#x20; id: string;\
&#x20; document: { id: string; slug: string; title: string };\
&#x20; version: number;\
&#x20; status: "draft" | "approved" | "published" | "archived";\
&#x20; pageCount: number;\
&#x20; sha256: string;\
&#x20; originalPdf: {\
&#x20;   id: string;\
&#x20;   filename: string | null;\
&#x20;   mimeType: string;\
&#x20;   bytes: number;\
&#x20;   resourceType: string;\
&#x20;   format: string;\
&#x20; };\
&#x20; createdBy: string;\
&#x20; approvedBy: string | null;\
&#x20; approvedAt: string | null;\
&#x20; publishedAt: string | null;\
&#x20; createdAt: string;\
&#x20; updatedAt: string;\
}\
\
interface HolyEucharistVersionDetail extends HolyEucharistVersionSummary {\
&#x20; originalPdf: HolyEucharistVersionSummary["originalPdf"] & {\
&#x20;   provider: string;\
&#x20;   publicId: string;\
&#x20;   url: string;\
&#x20; };\
&#x20; content: HolyEucharistContent;\
&#x20; extractionWarnings: string[];\
}\
\
interface ActivationState {\
&#x20; available: boolean;\
&#x20; enabledAt: string | null;\
&#x20; expiresAt: string | null;\
&#x20; disabledAt: string | null;\
}\
\
interface PublishedHolyEucharist {\
&#x20; document: { slug: string; title: string };\
&#x20; version: { number: number; publishedAt: string | null };\
&#x20; activation: { enabledAt: string | null; expiresAt: string | null };\
&#x20; content: HolyEucharistContent;\
}\
\
interface ApiSuccess\<T> {\
&#x20; success: true;\
&#x20; data: T;\
&#x20; message: string;\
&#x20; meta?: { total: number; page: number; limit: number };\
}\
\`\`\`\
\
\### Representative response examples\
\
Import response (source wording is intentionally omitted from this documentation):\
\
\`\`\`json\
{\
&#x20; "success": true,\
&#x20; "message": "Holy Eucharist PDF imported for review",\
&#x20; "data": {\
&#x20;   "version": {\
&#x20;     "id": "\<uuid>",\
&#x20;     "version": 1,\
&#x20;     "status": "draft",\
&#x20;     "pageCount": 29,\
&#x20;     "sha256": "<64-character-sha256>",\
&#x20;     "content": {\
&#x20;       "schemaVersion": 1,\
&#x20;       "sections": [{\
&#x20;         "id": "\<uuid>",\
&#x20;         "title": "\<section heading>",\
&#x20;         "kind": "main_order",\
&#x20;         "order": 0,\
&#x20;         "sourcePageRange": { "startPage": 2, "endPage": 8 },\
&#x20;         "seasonTags": [],\
&#x20;         "nodes": [{\
&#x20;           "id": "\<uuid>",\
&#x20;           "type": "speaker_line",\
&#x20;           "speaker": "President",\
&#x20;           "text": "\<unaltered source line>",\
&#x20;           "order": 0,\
&#x20;           "sourcePageRange": { "startPage": 2, "endPage": 2 },\
&#x20;           "seasonTags": [],\
&#x20;           "needsReview": false,\
&#x20;           "reviewNotes": []\
&#x20;         }]\
&#x20;       }]\
&#x20;     },\
&#x20;     "extractionWarnings": ["\<review warnings>"],\
&#x20;     "originalPdf": {\
&#x20;       "filename": "anglican-holy-communion.pdf",\
&#x20;       "mimeType": "application/pdf",\
&#x20;       "resourceType": "raw",\
&#x20;       "url": "\<provider secure URL>"\
&#x20;     }\
&#x20;   },\
&#x20;   "extractionWarnings": ["\<review warnings>"]\
&#x20; }\
}\
\`\`\`\
\
Availability and member content:\
\
\`\`\`json\
{\
&#x20; "success": true,\
&#x20; "data": {\
&#x20;   "available": true,\
&#x20;   "enabledAt": "\<server timestamp>",\
&#x20;   "expiresAt": "\<server timestamp>",\
&#x20;   "disabledAt": null\
&#x20; }\
}\
\`\`\`\
\
\`\`\`json\
{\
&#x20; "success": true,\
&#x20; "data": {\
&#x20;   "document": { "slug": "anglican-holy-communion", "title": "The Order for Holy Communion or the Eucharist" },\
&#x20;   "version": { "number": 1, "publishedAt": "\<server timestamp>" },\
&#x20;   "activation": { "enabledAt": "\<server timestamp>", "expiresAt": "\<server timestamp>" },\
&#x20;   "content": {\
&#x20;     "schemaVersion": 1,\
&#x20;     "sections": [{\
&#x20;       "id": "\<uuid>",\
&#x20;       "title": "\<section heading>",\
&#x20;       "kind": "main_order",\
&#x20;       "order": 0,\
&#x20;       "sourcePageRange": { "startPage": 2, "endPage": 8 },\
&#x20;       "seasonTags": [],\
&#x20;       "nodes": [{\
&#x20;         "id": "\<uuid>",\
&#x20;         "type": "alternative_group",\
&#x20;         "label": "\<reviewed group label>",\
&#x20;         "order": 1,\
&#x20;         "sourcePageRange": { "startPage": 3, "endPage": 5 },\
&#x20;         "seasonTags": [],\
&#x20;         "needsReview": false,\
&#x20;         "reviewNotes": [],\
&#x20;         "branches": [{\
&#x20;           "id": "\<uuid>",\
&#x20;           "label": "\<primary alternative label>",\
&#x20;           "order": 0,\
&#x20;           "enabled": true,\
&#x20;           "primary": true,\
&#x20;           "nodes": [{\
&#x20;             "id": "\<uuid>",\
&#x20;             "type": "text",\
&#x20;             "text": "\<unaltered source text>",\
&#x20;             "order": 0,\
&#x20;             "sourcePageRange": { "startPage": 3, "endPage": 3 },\
&#x20;             "seasonTags": [],\
&#x20;             "needsReview": false,\
&#x20;             "reviewNotes": []\
&#x20;           }]\
&#x20;         }]\
&#x20;       }]\
&#x20;     }]\
&#x20;   }\
&#x20; }\
}\
\`\`\`\
\
Clients should render sections/nodes by \`order\`, retain source-page provenance, display the selected enabled primary branch first, then offer other enabled branches through “More options”. Disabled branches remain in version content but are not shown to members.\
\
\### Errors\
\
\- \`400\`: \`NO_FILE\`, \`EMPTY_FILE\`, \`MIME_EXTENSION_MISMATCH\`, \`INVALID_PDF\`, \`FILE_TOO_LARGE\`, \`PAGE_LIMIT_EXCEEDED\`, \`PDF_EXTRACTION_FAILED\`, \`VALIDATION_ERROR\`, \`INVALID_ID_FORMAT\`.\
\- \`401\`: existing \`NO_SESSION\`, \`INVALID_SESSION\`.\
\- \`403\`: existing \`OFFICE_REQUIRED\` for coordinator-only routes.\
\- \`404\`: \`HOLY_EUCHARIST_VERSION_NOT_FOUND\`.\
\- \`409\`: \`HOLY_EUCHARIST_VERSION_NOT_EDITABLE\`, \`HOLY_EUCHARIST_VERSION_NOT_APPROVABLE\`, \`HOLY_EUCHARIST_VERSION_NOT_PUBLISHABLE\`, \`HOLY_EUCHARIST_REVIEW_REQUIRED\`, \`HOLY_EUCHARIST_NOT_PUBLISHED\`.\
\- \`503\`: \`HOLY_EUCHARIST_UNAVAILABLE\` for member content while unavailable.\
\
\## Implementation and verification status\
\
Implemented: Drizzle schema and migration file, authenticated coordinator routes, PDF type/size/page validation, ordered text extraction with speaker/rubric/heading classification, source-page provenance, seasonal tags, review flags, original-PDF archive metadata, draft/revise/edit/approve/publish lifecycle, alternative validation, audit records, and 48-hour server-timed activation.\
\
Validation results:\
\
\- \`npx tsc --noEmit\`: passed.\
\- \`npm run build\`: passed.\
\- \`npx vitest run tests/holyEucharist.test.ts tests/holyEucharist.service.test.ts\`: passed, 6 tests. The supplied source PDF extracts as 29 pages with the expected four top-level sections; a full line-by-line assertion confirms that text from The Preparation through the final dismissal remains in source order. Tests also cover speaker labels, alternatives/review flags, season tags, alternative primary/visibility validation, expiry/early-disable behavior, original-file metadata, and cleanup if database persistence fails.\
\- \`npx drizzle-kit check\`: passed.\
\- \`git diff --check\`: passed.\
\
The Cloudinary integration test mocks the media provider and verifies the raw resource type, Holy Eucharist folder, filename, checksum, and compensating deletion path; it makes no provider request.\
\
\## Isolated verification update — 2026-06-02 (historical status)\
\
\- Migration \`0046\` was applied to the isolated \`.env.test\` Neon branch only. Its journal hash and complete table, column, constraint, foreign-key, and index definitions were verified. It was not applied to production.\
\- A disposable local PostgreSQL cluster applied the complete migration chain \`0000\`–\`0046\`; it was stopped and removed after verification.\
\- The Holy Eucharist API routes and persistence were exercised against the isolated test database. The test suite also verified rollback after a database insertion failure, with the media provider mocked.\
\- The database-backed activation test exposed a raw \`now()\` decoding issue. Availability now uses PostgreSQL-side comparison, and the 48-hour activation/early-disable lifecycle passes.\
\- Production identity and journal were checked read-only. The production branch remains at migration \`0044\`; \`0046\` is not recorded and no Holy Eucharist tables exist there.\
\- No production recovery point could be verified. Production migration and deployment are therefore blocked; do not deploy code that depends on \`holy_eucharist\_\*\` tables until recovery is verified.\
\- Test cleanup was verified read-only: zero Holy Eucharist document/version/activation rows, generated test users, and test media assets remained.\
\- No production API request, application-data write, migration \`0046\`, deployment, or live Cloudinary request was performed for this feature.\
\
See [HOLY_EUCHARIST_BACKEND_VERIFICATION.md]\(./HOLY_EUCHARIST_BACKEND_VERIFICATION.md) for database identity, execution history, verification details, and final command results. The exact client contract is in [HOLY_EUCHARIST_FRONTEND_INTEGRATION.md]\(./HOLY_EUCHARIST_FRONTEND_INTEGRATION.md).\
\
\## Production migration update — 2026-12-10\
\
\- The user reported a manual production snapshot (\`production\`, around \`2026-12-10 11:57 UTC\`; reported size \`111.36 MB\`) and confirmed recovery was verified. The snapshot itself was not independently inspected in this environment.\
\- With explicit approval for both pending migrations, \`npx drizzle-kit migrate\` ran against the verified production \`.env\` target and applied \`0045\` followed by \`0046\`.\
\- Read-only verification confirmed journal rows \`id=112\`/\`id=113\` match the local \`0045\`/\`0046\` migration hashes, \`bible_studies.source_page_range\` exists, and all Holy Eucharist schema objects exist.\
\- The new Holy Eucharist tables remain empty. No Holy Eucharist content, production API request, Cloudinary request, or deployment was performed.\
\- \`.env\` was not changed. The application deployment is separate and was not performed.\
\
Production schema migration is now verified. Holy Eucharist content persistence is verified on the isolated test branch only; production content persistence and frontend implementation/visual integration remain unverified because no frontend workspace was available.
\# Bible Study PDF Processing — Reconciliation and Verification Report\
\
Date: 2026-12-10 (updated)\
\
\## 1. Actual repository, branch and commit\
\
\- Repository: \`SmashRex/asf-digital-platform-backend\`\
\- Branch: \`fix/restore-website-copy-defaults\`\
\- Commit: \`52d504979f3ba0f9d97c6593dd697200c5bebb7f\`\
\- Working tree was already modified before this reconciliation, as listed in the initial git status.\
\
\## 2. Working-tree changes\
\
The initial working tree contained modifications to \`.env.example\`, the Bible Study controller/parser, related tests, and untracked PDF/report/test files. This reconciliation made additional changes to the parser, Cloudinary provider/interface, environment schema/example, and tests.\
\
Neither \`.env\` nor \`.env.test\` secret values were edited or printed. Render variables were not changed.\
\
\## 3. Reconciliation against the previous report\
\
\| Feature | Actual implementation location | Evidence | Test coverage | Status | Remaining action |\
\|---|---|---|---|---|---|\
\| 10 MB limit | \`src/modules/bible-study/bibleStudy.controller.ts\` | Multer memory storage limit is 10 MB | Existing API tests | Verified | Add explicit MIME/size API cases |\
\| 50-page limit | \`src/modules/bible-study/bibleStudy.controller.ts\` | Page count check against 50 | PDF/API tests | Partially verified | Add synthetic >50-page fixture |\
\| PDF signature/MIME/extension/empty-file validation | Bible Study controller | Signature, MIME, extension and size checks | Existing API tests | Verified | Expand invalid/empty API cases |\
\| SHA-256 | Bible Study controller | \`createHash("sha256")\` | Existing extractor/API tests | Verified | None |\
\| Page provenance | \`src/utils/pdfOutlineExtractor.ts\` | Page ranges added to front matter and studies | PDF unit tests | Verified | None |\
\| Front matter/intro extraction | \`src/utils/pdfOutlineExtractor.ts\` | Dynamic heading discovery where identifiable | 26-page fixture test | Partially verified | Add unrelated synthetic front matter tests |\
\| Study boundary detection | \`src/utils/pdfOutlineExtractor.ts\` | Explicit \`STUDY\`/\`LESSON\`/\`UNIT\` and topic fallback | 26-page and synthetic tests | Partially verified | Add irregular and heading-only fixtures |\
\| Nested questions | Parser \`parseNestedList\` | Recursive \`children\` structure | Existing nested/required-field tests | Verified | Add isolated multi-level fixture |\
\| Preview-only persistence | Bible Study controller/parser | \`previewOnly: true\`, Neon false, no preview writes | Combined API tests | Verified | Durable acceptance remains |\
\| Cloudinary preview archive | Controller and media provider | Original PDF uploaded with PDF \`raw\` resource type, checksum context and unique SHA/public-ID naming | Combined API test disables Cloudinary in test mode | Partially verified | Mock/provider integration test and acceptance lifecycle |\
\| Acceptance workflow | Import schema, repository, service, routes and migrations 0044/0045 | Dedicated import and acceptance routes; atomic acceptance, provenance persistence and retry protection | Previously passed on isolated test branch; latest added provenance-fallback case could not connect to that branch | Implemented; prior integration evidence exists, latest regression case unverified | Rerun lifecycle tests when isolated test Neon is reachable |\
\| OCR | Not implemented | Empty/text page warning remains | Synthetic empty-page test | Not implemented | Separate OCR capability |\
\
\## 4. Verified existing functionality\
\
\- 26-page fixture extraction: 26 pages and 11 studies.\
\- Page provenance for foreword, preface, introductory study and regular studies.\
\- 11 regular studies and source page ranges in the original fixture.\
\- Preview stores a pending import record in Neon but does not create permanent series/lesson content.\
\- Publicity-coordinator authorization remains enforced.\
\- Existing approval/publication routes remain separate and unchanged.\
\- TypeScript and build checks pass.\
\- Parser and Cloudinary suites pass. Lifecycle API suites passed in earlier isolated runs; the latest rerun could not connect to the isolated test branch.\
\
\## 5. Defects or missing functionality\
\
\- Scheduled abandoned-import cleanup is implemented and tested. It respects the configured retention period, excludes accepted imports, checks media/import references before deletion, and records each action in \`system_events\`.\
\- Acceptance is idempotent by import ID. A transaction row lock prevents concurrent retries from creating duplicate series.\
\- OCR is not implemented.\
\- Cloudinary behavior is tested with a mocked provider; no isolated live Cloudinary account was used.\
\- Frontend member popup integration contract is documented, but no frontend workspace was inspected or changed.\
\
\## 6. Changes actually made\
\
\- Removed several fixed title, sub-theme and 11-study assumptions from metadata and fallback logic.\
\- Added dynamic front-matter discovery and 6 synthetic/parser test areas.\
\- Added \`confidenceStatus\`, numeric confidence and translation-label fields to scripture matches.\
\- Added Cloudinary folder and unique checksum/public-ID support.\
\- Added original-PDF Cloudinary preview archiving in non-test environments.\
\- Added persistent import/review schema and migration \`0044_bible_study_import_lifecycle.sql\`.\
\- Added migration \`0045_bible_study_lesson_page_provenance.sql\` for lesson-level page provenance; production was not migrated to 0045.\
\- Added import list/get/update/reject/accept endpoints.\
\- Added row-locked atomic acceptance with rollback coverage, source-document association and duplicate-retry protection.\
\- Added series archive/restore endpoints.\
\- Added recursive nested-study-guide types, persisted lesson page provenance, series listing and original-PDF retrieval.\
\- Added configurable import retention, daily cleanup scheduling, reference-safe document cleanup and per-import system-event logging.\
\- Added \`.env.example\` cleanup configuration; \`.env\` and \`.env.test\` values were not edited.\
\- Updated the frontend handover contract.\
\
\## 7. Files changed\
\
\- [src/utils/pdfOutlineExtractor.ts]\(../src/utils/pdfOutlineExtractor.ts)\
\- [src/utils/scriptureRefScanner.ts]\(../src/utils/scriptureRefScanner.ts)\
\- [src/modules/bible-study/bibleStudy.controller.ts]\(../src/modules/bible-study/bibleStudy.controller.ts)\
\- [src/modules/media/providers/cloudinaryMediaProvider.ts]\(../src/modules/media/providers/cloudinaryMediaProvider.ts)\
\- [src/modules/media/providers/mediaProvider.interface.ts]\(../src/modules/media/providers/mediaProvider.interface.ts)\
\- [src/db/schema/bibleStudyImports.ts]\(../src/db/schema/bibleStudyImports.ts)\
\- [src/db/migrations/0044_bible_study_import_lifecycle.sql]\(../src/db/migrations/0044_bible_study_import_lifecycle.sql)\
\- [src/db/migrations/0045_bible_study_lesson_page_provenance.sql]\(../src/db/migrations/0045_bible_study_lesson_page_provenance.sql)\
\- [src/modules/bible-study/bibleStudyImportCleanup.service.ts]\(../src/modules/bible-study/bibleStudyImportCleanup.service.ts)\
\- [src/types/bibleStudy.ts]\(../src/types/bibleStudy.ts)\
\- [tests/bibleStudyImportLifecycle.test.ts]\(../tests/bibleStudyImportLifecycle.test.ts)\
\- [tests/cloudinaryMediaProvider.test.ts]\(../tests/cloudinaryMediaProvider.test.ts)\
\- [src/config/env.config.ts]\(../src/config/env.config.ts)\
\- [.env.example]\(../.env.example)\
\- [tests/pdfOutlineExtractor.test.ts]\(../tests/pdfOutlineExtractor.test.ts)\
\- [tests/bibleStudy.test.ts]\(../tests/bibleStudy.test.ts)\
\- [scripts/triumphant_believer_frontend_handover_template.md]\(../scripts/triumphant_believer_frontend_handover_template.md)\
\
\## 8. Tests run and exact results\
\
\`\`\`text\
npx tsc --noEmit\
Result: passed\
\
npx vitest run tests/pdfOutlineExtractor.test.ts\
Result: 1 test file passed, 6 tests passed, 0 failed\
\
npx tsc --noEmit\
Result: passed\
\
npm run build\
Result: passed\
\
npx vitest run tests/pdfOutlineExtractor.test.ts tests/bibleStudy.test.ts\
Result after lifecycle schema changes: PDF tests passed; the Bible Study API suite failed. Aggregate: 10 passed, 6 failed. Failures reported missing \`nested_study_guide\` and \`bible_study_imports\` in the database then configured for the test process.\
\
This command is not proven to have used an isolated database. The test config does not load \`.env.test\`, while the app imports \`dotenv/config\`, which defaults to \`.env\`. The test helper registers users and inserts office assignments; cleanup removes office assignments but not registered users. The test command may therefore have issued throwaway-account writes against the Neon \`.env\` target. Whether those writes succeeded is unknown because no application-row inspection has been performed.\
\
The explicit test-database migration attempt set the local \`asf_test\` URL and failed with \`password authentication failed for user "postgres"\`; no migration was applied to that database.\
\
npm run build\
Result: passed\
\`\`\`\
\
\### Final follow-up results (supersede the earlier failures above)\
\
\`\`\`text\
npx tsc --noEmit\
Result: passed\
\
npm run build\
Result: passed\
\
npx vitest run tests/bibleStudyImportLifecycle.test.ts tests/bibleStudy.test.ts tests/pdfOutlineExtractor.test.ts tests/cloudinaryMediaProvider.test.ts\
Result: 4 test files passed, 22 tests passed, 0 failed.\
Coverage includes lifecycle endpoint success/validation/auth/not-found responses; concurrent retry; acceptance rollback; payload/provenance/document retention; archive/restore publication preservation; expired-import cleanup; parser behavior; and mocked Cloudinary raw-resource metadata/provider failure.\
\
Fresh local PostgreSQL:\
npx drizzle-kit migrate\
Result: all 46 migrations (0000–0045) applied successfully to a disposable empty local cluster. The complete journal, import table/indexes, lesson columns and series status constraint were verified. The cluster and temporary data directory were removed.\
\`\`\`\
\
After adding test-data cleanup hooks, serial reruns passed \`tests/bibleStudyImportLifecycle.test.ts\` (4/4) and \`tests/bibleStudy.test.ts\` (10/10). Parser and Cloudinary suites passed 8/8.\
\
Final validation after the provenance fallback/test adjustment:\
\- \`npx tsc --noEmit\`: passed.\
\- \`npm run build\`: passed.\
\- \`npx vitest run tests/pdfOutlineExtractor.test.ts tests/cloudinaryMediaProvider.test.ts\`: passed, 8/8.\
\- \`git diff --check\`: passed.\
\- \`npx vitest run tests/bibleStudyImportLifecycle.test.ts\`: blocked during setup because registration hit a Neon connection timeout; all 4 tests were skipped. Retrying once serially produced the same timeout. The configured \`.env.test\` guard selected the isolated branch; no production fallback or database write was attempted.\
\
\## 9. Database execution history and identity — correction\
\
The previous statement that no live Neon database was contacted and no migration was executed was incorrect. Section 14's execution history is the accurate one.\
\
\- Exact command: \`npx drizzle-kit migrate\`.\
\- Environment source: \`drizzle.config.ts\` imports \`dotenv/config\`; no \`DATABASE_URL\` override was supplied, so dotenv loaded the repository \`.env\`. The contents/credentials were not printed.\
\- Read-only server metadata identified a Neon PostgreSQL endpoint using a pooled hostname in \`eu-west-2\`, database \`Asffuta\`, role \`neondb_owner\`, PostgreSQL \`18.7\`. The pooler reports loopback as its server address.\
\- The owner has confirmed this is \*\*production Neon\*\*.\
\- No \`.env.test\` URL was used for the migration.\
\- No user/Bible Study rows were written by the migration command itself. The DDL added a non-null JSONB column with default \`[]\` (existing rows now read with that default), created the import table and two indexes, and dropped/recreated the series status check constraint to allow \`Archived\`.\
\- This is limited to the migration invocation. The earlier Vitest API command did write generated user and lesson rows to the same Neon endpoint; the references and exact candidates were audited and cleaned under the user's prior authorization below.\
\- Read-only verification after migration confirmed the column, table and updated constraint exist.\
\- The database migration journal records row \`id=111\`, \`created_at=1796920000000\`, for the migration timestamp corresponding to index 44. Its stored hash matches the SHA-256 of local \`0044_bible_study_import_lifecycle.sql\`.\
\- Migration SHA-256: \`41a97913f73012e99b4f2b6ca73d507a3f0c2720a7c20f758b58f45f0a8f297b\`.\
\- The prior migration state was not captured before running Drizzle Kit. Its migrator applies every journal migration pending at invocation, so the exact set of migrations newly applied by that invocation cannot be established retrospectively. Current history shows contiguous entries corresponding to \`0040\`–\`0044\`.\
\- The statement above that only read-only queries had been run described the earlier investigation, before the isolated test branch was used for migrations, test seeding, and API tests.\
\
The preceding statement reflects the status before this follow-up and is superseded below: \`.env.test\` now points to a verified isolated Neon branch, and lifecycle integration tests have run there.\
\
\### Current follow-up state\
\
\- \`.env.test\` resolves to Neon branch \`br-broad-grass-bj8vlb0l\`, endpoint \`ep-raspy-bird-bj6z3ole\`, distinct from production branch \`br-falling-paper-bjpen3y4\` and endpoint \`ep-bitter-star-bjxuvf22\`. Both branches are in the same Neon project.\
\- The test branch had a baseline through migration \`0038\`. With \`DOTENV_CONFIG_PATH=.env.test\`, Drizzle applied pending migrations \`0039\`–\`0044\`, then \`0045\`. Read-only verification confirmed 46 journal entries through \`0045\` and the \`source_page_range\` column. Only minimum registration prerequisites were seeded for tests.\
\- \`vitest.config.ts\` loads \`.env.test\`, forces \`NODE_ENV=test\` to prevent real Cloudinary uploads, and refuses a database hostname equal to \`.env\`. Earlier API integration runs completed only against the confirmed test branch. Both suites clean their generated records/accounts; read-only verification after those runs confirmed no generated test users or cleanup-event rows remained there. One rerun timed out at that stage; the later successful reruns are recorded in Section 16.\
\- A disposable local PostgreSQL cluster verified the full clean-start sequence \`0000\`–\`0045\`; its data directory was removed. The later Holy Eucharist verification below re-ran the clean-start chain through \`0046\`.\
\- No migration, rollback, Cloudinary request, or deployment was performed against production during this follow-up. Under the earlier cleanup authorization, a guarded transaction removed the eight exact verified Vitest accounts and three associated unpublished “Round Three Persistence Lesson” rows. Read-only verification confirmed all eleven IDs are absent. No audit-log rows or office assignments were found for those users.\
\
\## 10. Cloudinary implementation and isolated test evidence\
\
\- \`resource_type: "raw"\` is used for PDFs.\
\- A dedicated configurable folder is supported via \`CLOUDINARY_FOLDER\`.\
\- Unique public-ID naming uses the document SHA-256 plus a sanitized filename stem.\
\- Original filename and SHA-256 are supplied as Cloudinary context metadata.\
\- Upload is skipped in \`NODE_ENV=test\`, preventing test uploads to a configured account.\
\- No production Cloudinary assets were created or deleted for this reconciliation.\
\- \`tests/cloudinaryMediaProvider.test.ts\` uses a mocked Cloudinary SDK and verifies raw PDF type, folder, original filename/SHA-256 context, response mapping, and provider-failure handling. It makes no network request and uses no production account.\
\- Expired unaccepted imports are cleaned by a daily worker. It records actions, skips accepted imports, checks media-asset and import references, and relies on the provider's idempotent "not found" delete result for retries.\
\
\## 11. General-purpose parser test evidence\
\
\- Real 26-page PDF: passed.\
\- Real 8-page alternate PDF fixture: passed.\
\- Real 5-page sample PDF fixture: passed.\
\- Synthetic short document: passed.\
\- Synthetic more/irregular numbered units: passed.\
\- Synthetic missing foreword/preface and unknown sections: passed.\
\- Synthetic empty image-only page with OCR warning: passed.\
\- OCR remains explicitly unsupported.\
\
\## 12. Scripture recognition and Bible popup integration findings\
\
\- Existing \`scriptureRefScanner\` and alias resolver integration are reused.\
\- Scanner now includes high, medium, low and unrecognised status data. Confirmed database alias resolution is authoritative.\
\- Translation labels are preserved where explicitly present in the matched text.\
\- Existing Bible routes support translations, books and chapter/verse ranges:\
&#x20; \- \`GET /api/bible/translations\`\
&#x20; \- \`GET /api/bible/books\`\
&#x20; \- \`GET /api/bible/:translationId/:bookId/:chapter\`\
\- Frontend contract is defined in the handover.\
\- Confirmed references should remain on the Bible Study screen and call the existing popup/verse service.\
\
\## 13. Updated frontend handover location\
\
\- [scripts/triumphant_believer_frontend_handover_template.md]\(../scripts/triumphant_believer_frontend_handover_template.md)\
\
\## 14. Deployment and database status\
\
\- Migration \`0044\` was applied to the Neon endpoint loaded from \`.env\`; the owner confirmed this endpoint is production.\
\- Schema verification succeeded. The migration itself performed DDL only; it did not insert Bible Study/import records.\
\- At the June 2026 verification point, migration \`0045\` (lesson provenance) and \`0046\` (Holy Eucharist tables) had been applied only to the isolated \`.env.test\` branch and disposable local cluster. Both were later applied to production in the approved December 2026 migration sequence; see Section 17.\
\- Earlier API integration tests did create throwaway user/office rows on this endpoint. A read-only audit found eight exact generated accounts and three draft test lessons, with no audit-log records or office assignments. The authorized cleanup transaction removed only those verified records; follow-up read-only queries confirmed zero remain.\
\- No Render deployment or environment-variable change occurred.\
\- No production Cloudinary upload/deletion occurred.\
\- No further production migration or deployment occurred during the June 2026 follow-up. The later approved production migration and its scope are recorded in Section 17.\
\
\## Lifecycle endpoint status\
\
Implemented and verified against the isolated test branch:\
\
\`\`\`text\
GET    /api/bible-study/imports\
GET    /api/bible-study/imports/:id\
PUT    /api/bible-study/imports/:id\
POST   /api/bible-study/imports/:id/reject\
POST   /api/bible-study/imports/:id/accept\
PATCH  /api/bible-study/series/:id/archive\
PATCH  /api/bible-study/series/:id/restore\
\`\`\`\
\
All require a valid session and \`publicity-coordinator\`.\
\
\## 15. Remaining limitations and follow-up\
\
\- No frontend repository was available for implementation or visual integration verification; the backend contract is documented in the handover.\
\- At the June 2026 checkpoint, migration \`0045\` had not been deployed to production; it was applied later under the approval recorded in Section 17.\
\- OCR implementation remains a separate capability.\
\
The lifecycle implementation was verified on isolated test infrastructure. A historical timeout prevented one earlier rerun but did not change production; later successful reruns are recorded in Section 16.\
\
\## 16. Holy Eucharist verification addendum — 2026-06-02 (historical status)\
\
This addendum records the June 2026 state and clarifies that migration numbers in the earlier sections are shared across features. Its statement that production had not applied \`0045\`/\`0046\` was correct at that time and is superseded by Section 17 below.\
\
\### Direct answers on database execution\
\
1\. \*\*Environment receiving migration \`0044\`:\*\* production Neon, confirmed by the owner; \`0044\` was previously applied there. Migration \`0046\` was applied only to the isolated \`.env.test\` Neon branch and a disposable local cluster.\
2\. \*\*URL source:\*\* the earlier \`0044\` invocation used \`.env\` via \`dotenv/config\` in \`drizzle.config.ts\`. The \`0046\` test-branch invocation set \`DATABASE_URL\` from \`.env.test\` in the process. Neither \`.env\` nor \`.env.test\` was modified.\
3\. \*\*Non-sensitive identity:\*\* read-only metadata identified production as project \`fancy-bird-97731010\`, branch \`br-falling-paper-bjpen3y4\`, endpoint \`ep-bitter-star-bjxuvf22\`, database \`Asffuta\`, role \`neondb_owner\`, PostgreSQL \`18.7\`. The test branch is \`br-broad-grass-bj8vlb0l\`, endpoint \`ep-raspy-bird-bj6z3ole\`, in the same project but on a distinct branch/endpoint.\
4\. \*\*Command:\*\* both recorded migration invocations used \`npx drizzle-kit migrate\`; \`0044\` used \`.env\`, and this follow-up's \`0046\` used \`.env.test\`. No \`drizzle-kit push\` was run.\
5\. \*\*Journal:\*\* production records \`0044\` as row \`id=111\`, hash \`41a97913f73012e99b4f2b6ca73d507a3f0c2720a7c20f758b58f45f0a8f297b\`. The isolated test branch records \`0046\` as row \`id=113\`, hash \`60346d057fdeec9fe15fef9b194cef91a85da5089d60574a850b4c202b96bc74\`. Production has no \`0046\` entry or Holy Eucharist tables.\
6\. \*\*DDL effects:\*\* \`0044\` added \`nested_study_guide\` with default \`[]\`, created the Bible Study import table and indexes, and changed the series status constraint to allow \`Archived\`; the default affects how existing rows read but the migration inserted no application records. \`0046\` creates three Holy Eucharist tables with their declared columns, foreign keys, checks, and indexes. It was applied to the test branch when those new tables held no rows. It made no production schema or record changes.\
\
\### Migration safety and test evidence\
\
\- Production identity and migration history were queried in a read-only transaction. No production migration, application-data write, API request, deployment, or Cloudinary request was made for Holy Eucharist.\
\- Production backup/PITR retention and an available recovery point could not be verified. Therefore production migration \`0046\` remains blocked; do not deploy code that depends on its production tables until recovery is verified.\
\- A disposable local PostgreSQL cluster successfully applied all 47 migrations, \`0000\` through \`0046\`; its temporary data directory was removed.\
\- The isolated test branch applied \`0046\` after its existing \`0045\` journal. Catalog checks verified the three tables, columns, constraints, foreign keys, and indexes. Test records were removed after verification; read-only counts returned zero for Holy Eucharist rows, test media assets, and generated test users.\
\- \`tests/holyEucharist.routes.test.ts\`, \`tests/holyEucharist.test.ts\`, and \`tests/holyEucharist.service.test.ts\` passed: 3 files, 7 tests. The route test exercised the real API and PostgreSQL on \`.env.test\` with a mocked media provider. A failed insert verified transactional rollback and compensating media cleanup.\
\- The final isolated Bible Study rerun, \`npx vitest run tests/bibleStudyImportLifecycle.test.ts tests/bibleStudy.test.ts tests/pdfOutlineExtractor.test.ts tests/cloudinaryMediaProvider.test.ts\`, passed: 4 files, 22 tests. Read-only cleanup checks afterward returned zero generated test users, Holy Eucharist records, test media assets, lifecycle imports/series, and persistence-test lessons.\
\- This route test exposed and led to a fix for activation-state evaluation: raw SQL \`now()\` was being treated as a JavaScript \`Date\`. Availability now compares timestamps in PostgreSQL.\
\- Final \`npx tsc --noEmit\`, \`npm run build\`, \`npx drizzle-kit check\`, and \`git diff --check\` all passed.\
\
Detailed evidence and the frontend contract are in [HOLY_EUCHARIST_BACKEND_VERIFICATION.md]\(./HOLY_EUCHARIST_BACKEND_VERIFICATION.md) and [HOLY_EUCHARIST_FRONTEND_INTEGRATION.md]\(./HOLY_EUCHARIST_FRONTEND_INTEGRATION.md).\
\
\## 17. Approved production migration update — 2026-12-10\
\
This section supersedes the June 2026 production status in Sections 14–16.\
\
\- The user reported taking a manual production snapshot named \`production\` around \`2026-12-10 11:57 UTC\`, supplied a \`production_old_2026-12-10T11:50:00Z\` label and size of \`111.36 MB\`, and confirmed \`recoveryVerified=yes\`. The reported target matched the verified production endpoint. The snapshot itself was not independently inspected in this environment.\
\- A read-only preflight confirmed production branch \`br-falling-paper-bjpen3y4\` was at migration \`0044\`; both \`0045_bible_study_lesson_page_provenance.sql\` and \`0046_holy_eucharist_content_management.sql\` were pending.\
\- Because the standard \`npx drizzle-kit migrate\` command applies all pending migrations, the user explicitly approved applying both migrations in order. The command ran with \`DATABASE_URL\` from \`.env\`; \`.env\` was not edited.\
\- \`npx drizzle-kit migrate\` completed successfully. Production journal rows now include:\
&#x20; \- \`0045\`, row \`id=112\`, hash \`b70b7aafa11c9e26d79e9ee20bab0a0aaa4c849f7e35e13fb65176971dd3c5e2\`.\
&#x20; \- \`0046\`, row \`id=113\`, hash \`60346d057fdeec9fe15fef9b194cef91a85da5089d60574a850b4c202b96bc74\`.\
\- Read-only post-migration checks on production confirmed \`bible_studies.source_page_range\` is nullable JSONB; all three Holy Eucharist tables and their columns, foreign keys, checks, unique constraints, and indexes exist. The Holy Eucharist tables contained zero rows.\
\- Migration \`0045\` adds one nullable JSONB column and does not populate existing rows. Migration \`0046\` creates new tables and indexes; it does not modify existing tables or insert application content.\
\- No production API request, Holy Eucharist content/activation write, Cloudinary request, deployment, \`drizzle-kit push\`, or migration rollback was performed. The application has not been deployed as part of this migration.\
\- Production schema migration is now \*\*applied and verified\*\*. Production content persistence/member behavior and application deployment remain separate, unverified steps.\
\
See [HOLY_EUCHARIST_BACKEND_VERIFICATION.md]\(./HOLY_EUCHARIST_BACKEND_VERIFICATION.md) for the read-only post-migration evidence and current status.\
\# Holy Eucharist PDF Ingestion and Backend Contract\
\
\## Architecture findings\
\
\- Backend: TypeScript, Express 5, PostgreSQL, Drizzle ORM.\
\- Authentication: active sessions are read from the \`asf_session\` cookie by \`requireAuth\`.\
\- Authorization: \`requireOffice("publicity-coordinator")\` checks the user's assigned executive office. No separate Holy Eucharist role or module existed.\
\- Upload/storage: Multer memory uploads, \`file-type\` content detection, and the shared media provider. Cloudinary stores PDFs as raw media; \`media_assets\` records their URL, provider ID, filename, MIME type, size, tags, and uploader.\
\- API conventions: success responses use \`{ success, data, message, meta? }\`; failures use \`{ success: false, error: { code, message, details } }\`.\
\- Existing CMS and Bible Study models use relational records with JSONB for nested content. No frontend source or Holy Eucharist implementation was present in this backend workspace.\
\
\## Source PDF inspection and scope\
\
The supplied PDF was parsed with the repository's installed \`pdf-parse\` library. It contains 29 pages. The member reading order starts at \*\*The Preparation\*\* (page 2) and ends with the dismissal (page 29); the cover remains available through the archived original PDF.\
\
The extracted top-level order is:\
\
1\. The Preparation (pages 2–8), including the Collect for Purity.\
2\. The Ministry of the Word (pages 8–10).\
3\. The Intercession (pages 10–18).\
4\. The Ministry of the Sacrament (pages 18–29), ending with dismissal.\
\
Seasonal opening material present in the source is preserved and tagged: Advent/Lent, Christmas, Easter Day to Pentecost, and Pentecost. The PDF refers to the Collect for the Day and Proper Prefaces but does not provide their variable wording. The extraction preserves the source instructions, flags these passages for review, and does not invent missing text.\
\
The source contains multiple \`OR\` markers, including in the Act of Penitence, Intercession, Peace, preparation of the gifts, Eucharistic prayers, distribution, post-communion, and dismissal. Some marker boundaries do not identify their branch scope unambiguously. Extraction keeps the original marker and surrounding blocks in order and flags unresolved markers for coordinator grouping. The source does not identify a primary branch; approval requires an administrator to choose exactly one enabled primary branch. Disabled branches remain stored.\
\
\## Content and persistence model\
\
Migration \`0046_holy_eucharist_content_management.sql\` adds:\
\
\- \`holy_eucharist_documents\`: stable document identity and title.\
\- \`holy_eucharist_versions\`: version number, draft/approved/published/archived state, structured JSONB content, extraction warnings, source checksum/page count, original PDF asset, and creator/approver timestamps. A partial unique index permits one published version per document.\
\- \`holy_eucharist_activation\`: singleton activation window with server-generated \`enabled_at\`, \`expires_at\`, early \`disabled_at\`, and updater.\
\
The JSONB tree is versioned and validated at the API boundary. It has ordered sections and recursive nodes for headings, source text, speaker lines, rubrics, unresolved alternative markers, and reviewed alternative groups. Nodes retain page ranges, seasonal tags, and review flags. A reviewed alternative group stores ordered branches with \`enabled\`, \`primary\`, and child nodes. The source PDF remains a separate \`media_assets\` record and is never replaced by extracted text.\
\
Upload creates a \*\*draft\*\*. Saving corrections does not approve or publish it. Approval is blocked while any review flag or ungrouped alternative remains, or unless every alternative group has exactly one enabled primary. Publishing is a separate coordinator action; a previous published version is retained as archived. Activation is independent of publication and can be disabled without deleting content.\
\
\## API contract\
\
All routes are under \`/api/holy-eucharist\`. Authentication uses the existing \`asf_session\` cookie; browser clients use \`credentials: "include"\`.\
\
\| Method and path | Access | Request | Response |\
\|---|---|---|---|\
\| \`POST /admin/versions\` | Authenticated Publicity Coordinator | \`multipart/form-data\`, required \`file\` PDF, max 10 MiB and 100 pages | \`201 ApiSuccess<{ version: HolyEucharistVersionDetail; extractionWarnings: string[] }>\` |\
\| \`GET /admin/versions?page=1&limit=20\` | Coordinator | Optional pagination | \`ApiSuccess\<HolyEucharistVersionSummary[]>\`, \`meta.total/page/limit\` |\
\| \`GET /admin/versions/:id\` | Coordinator | UUID path ID | \`ApiSuccess\<HolyEucharistVersionDetail>\`; includes original PDF URL and editable draft content |\
\| \`POST /admin/versions/:id/revise\` | Coordinator | No body | \`201 ApiSuccess\<HolyEucharistVersionDetail>\`; creates a new draft from the selected version |\
\| \`PUT /admin/versions/:id\` | Coordinator | \`{ "content": HolyEucharistContent }\` | \`ApiSuccess\<HolyEucharistVersionDetail>\`; drafts only |\
\| \`POST /admin/versions/:id/approve\` | Coordinator | No body | \`ApiSuccess\<HolyEucharistVersionDetail>\` |\
\| \`POST /admin/versions/:id/publish\` | Coordinator | No body | \`ApiSuccess\<HolyEucharistVersionDetail>\` |\
\| \`GET /admin/activation\` | Coordinator | No body | \`ApiSuccess\<ActivationState>\` |\
\| \`PUT /admin/activation\` | Coordinator | \`{ "enabled": true }\` or \`{ "enabled": false }\` | \`ApiSuccess\<ActivationState>\`; enable requires a published version |\
\| \`GET /availability\` | Authenticated member | No body | \`ApiSuccess\<ActivationState>\` |\
\| \`GET /\` | Authenticated member | No body | \`ApiSuccess\<PublishedHolyEucharist>\` only while enabled and unexpired |\
\
Activation request timestamps are not accepted from clients. Enable records database-server time and sets expiry to 48 hours later; another enable starts a new 48-hour window. Disable records server time immediately. Member content reads check the expiry against database \`now()\` and return HTTP \`503\` with \`HOLY_EUCHARIST_UNAVAILABLE\` if disabled, expired, or unpublished.\
\
\### TypeScript content shape\
\
\`\`\`ts\
type HolyEucharistVersionStatus = "draft" | "approved" | "published" | "archived";\
type HolyEucharistSeason = "advent" | "lent" | "christmas" | "easter" | "pentecost";\
\
interface HolyEucharistPageRange {\
&#x20; startPage: number;\
&#x20; endPage: number;\
}\
\
interface HolyEucharistNodeBase {\
&#x20; id: string;\
&#x20; order: number;\
&#x20; sourcePageRange: HolyEucharistPageRange | null;\
&#x20; seasonTags: HolyEucharistSeason[];\
&#x20; needsReview: boolean;\
&#x20; reviewNotes: string[];\
}\
\
type HolyEucharistNode =\
&#x20; \| (HolyEucharistNodeBase & { type: "heading" | "text" | "rubric" | "alternative_marker"; text: string })\
&#x20; \| (HolyEucharistNodeBase & { type: "speaker_line"; speaker: string; text: string })\
&#x20; \| (HolyEucharistNodeBase & { type: "alternative_group"; label: string; branches: HolyEucharistAlternativeBranch[] });\
\
interface HolyEucharistAlternativeBranch {\
&#x20; id: string;\
&#x20; label: string;\
&#x20; order: number;\
&#x20; enabled: boolean;\
&#x20; primary: boolean;\
&#x20; nodes: HolyEucharistNode[];\
}\
\
interface HolyEucharistSection {\
&#x20; id: string;\
&#x20; title: string;\
&#x20; kind: "main_order" | "seasonal" | "other";\
&#x20; order: number;\
&#x20; sourcePageRange: HolyEucharistPageRange | null;\
&#x20; seasonTags: HolyEucharistSeason[];\
&#x20; nodes: HolyEucharistNode[];\
}\
\
interface HolyEucharistContent {\
&#x20; schemaVersion: 1;\
&#x20; sections: HolyEucharistSection[];\
}\
\
interface HolyEucharistVersionSummary {\
&#x20; id: string;\
&#x20; document: { id: string; slug: string; title: string };\
&#x20; version: number;\
&#x20; status: "draft" | "approved" | "published" | "archived";\
&#x20; pageCount: number;\
&#x20; sha256: string;\
&#x20; originalPdf: {\
&#x20;   id: string;\
&#x20;   filename: string | null;\
&#x20;   mimeType: string;\
&#x20;   bytes: number;\
&#x20;   resourceType: string;\
&#x20;   format: string;\
&#x20; };\
&#x20; createdBy: string;\
&#x20; approvedBy: string | null;\
&#x20; approvedAt: string | null;\
&#x20; publishedAt: string | null;\
&#x20; createdAt: string;\
&#x20; updatedAt: string;\
}\
\
interface HolyEucharistVersionDetail extends HolyEucharistVersionSummary {\
&#x20; originalPdf: HolyEucharistVersionSummary["originalPdf"] & {\
&#x20;   provider: string;\
&#x20;   publicId: string;\
&#x20;   url: string;\
&#x20; };\
&#x20; content: HolyEucharistContent;\
&#x20; extractionWarnings: string[];\
}\
\
interface ActivationState {\
&#x20; available: boolean;\
&#x20; enabledAt: string | null;\
&#x20; expiresAt: string | null;\
&#x20; disabledAt: string | null;\
}\
\
interface PublishedHolyEucharist {\
&#x20; document: { slug: string; title: string };\
&#x20; version: { number: number; publishedAt: string | null };\
&#x20; activation: { enabledAt: string | null; expiresAt: string | null };\
&#x20; content: HolyEucharistContent;\
}\
\
interface ApiSuccess\<T> {\
&#x20; success: true;\
&#x20; data: T;\
&#x20; message: string;\
&#x20; meta?: { total: number; page: number; limit: number };\
}\
\`\`\`\
\
\### Representative response examples\
\
Import response (source wording is intentionally omitted from this documentation):\
\
\`\`\`json\
{\
&#x20; "success": true,\
&#x20; "message": "Holy Eucharist PDF imported for review",\
&#x20; "data": {\
&#x20;   "version": {\
&#x20;     "id": "\<uuid>",\
&#x20;     "version": 1,\
&#x20;     "status": "draft",\
&#x20;     "pageCount": 29,\
&#x20;     "sha256": "<64-character-sha256>",\
&#x20;     "content": {\
&#x20;       "schemaVersion": 1,\
&#x20;       "sections": [{\
&#x20;         "id": "\<uuid>",\
&#x20;         "title": "\<section heading>",\
&#x20;         "kind": "main_order",\
&#x20;         "order": 0,\
&#x20;         "sourcePageRange": { "startPage": 2, "endPage": 8 },\
&#x20;         "seasonTags": [],\
&#x20;         "nodes": [{\
&#x20;           "id": "\<uuid>",\
&#x20;           "type": "speaker_line",\
&#x20;           "speaker": "President",\
&#x20;           "text": "\<unaltered source line>",\
&#x20;           "order": 0,\
&#x20;           "sourcePageRange": { "startPage": 2, "endPage": 2 },\
&#x20;           "seasonTags": [],\
&#x20;           "needsReview": false,\
&#x20;           "reviewNotes": []\
&#x20;         }]\
&#x20;       }]\
&#x20;     },\
&#x20;     "extractionWarnings": ["\<review warnings>"],\
&#x20;     "originalPdf": {\
&#x20;       "filename": "anglican-holy-communion.pdf",\
&#x20;       "mimeType": "application/pdf",\
&#x20;       "resourceType": "raw",\
&#x20;       "url": "\<provider secure URL>"\
&#x20;     }\
&#x20;   },\
&#x20;   "extractionWarnings": ["\<review warnings>"]\
&#x20; }\
}\
\`\`\`\
\
Availability and member content:\
\
\`\`\`json\
{\
&#x20; "success": true,\
&#x20; "data": {\
&#x20;   "available": true,\
&#x20;   "enabledAt": "\<server timestamp>",\
&#x20;   "expiresAt": "\<server timestamp>",\
&#x20;   "disabledAt": null\
&#x20; }\
}\
\`\`\`\
\
\`\`\`json\
{\
&#x20; "success": true,\
&#x20; "data": {\
&#x20;   "document": { "slug": "anglican-holy-communion", "title": "The Order for Holy Communion or the Eucharist" },\
&#x20;   "version": { "number": 1, "publishedAt": "\<server timestamp>" },\
&#x20;   "activation": { "enabledAt": "\<server timestamp>", "expiresAt": "\<server timestamp>" },\
&#x20;   "content": {\
&#x20;     "schemaVersion": 1,\
&#x20;     "sections": [{\
&#x20;       "id": "\<uuid>",\
&#x20;       "title": "\<section heading>",\
&#x20;       "kind": "main_order",\
&#x20;       "order": 0,\
&#x20;       "sourcePageRange": { "startPage": 2, "endPage": 8 },\
&#x20;       "seasonTags": [],\
&#x20;       "nodes": [{\
&#x20;         "id": "\<uuid>",\
&#x20;         "type": "alternative_group",\
&#x20;         "label": "\<reviewed group label>",\
&#x20;         "order": 1,\
&#x20;         "sourcePageRange": { "startPage": 3, "endPage": 5 },\
&#x20;         "seasonTags": [],\
&#x20;         "needsReview": false,\
&#x20;         "reviewNotes": [],\
&#x20;         "branches": [{\
&#x20;           "id": "\<uuid>",\
&#x20;           "label": "\<primary alternative label>",\
&#x20;           "order": 0,\
&#x20;           "enabled": true,\
&#x20;           "primary": true,\
&#x20;           "nodes": [{\
&#x20;             "id": "\<uuid>",\
&#x20;             "type": "text",\
&#x20;             "text": "\<unaltered source text>",\
&#x20;             "order": 0,\
&#x20;             "sourcePageRange": { "startPage": 3, "endPage": 3 },\
&#x20;             "seasonTags": [],\
&#x20;             "needsReview": false,\
&#x20;             "reviewNotes": []\
&#x20;           }]\
&#x20;         }]\
&#x20;       }]\
&#x20;     }]\
&#x20;   }\
&#x20; }\
}\
\`\`\`\
\
Clients should render sections/nodes by \`order\`, retain source-page provenance, display the selected enabled primary branch first, then offer other enabled branches through “More options”. Disabled branches remain in version content but are not shown to members.\
\
\### Errors\
\
\- \`400\`: \`NO_FILE\`, \`EMPTY_FILE\`, \`MIME_EXTENSION_MISMATCH\`, \`INVALID_PDF\`, \`FILE_TOO_LARGE\`, \`PAGE_LIMIT_EXCEEDED\`, \`PDF_EXTRACTION_FAILED\`, \`VALIDATION_ERROR\`, \`INVALID_ID_FORMAT\`.\
\- \`401\`: existing \`NO_SESSION\`, \`INVALID_SESSION\`.\
\- \`403\`: existing \`OFFICE_REQUIRED\` for coordinator-only routes.\
\- \`404\`: \`HOLY_EUCHARIST_VERSION_NOT_FOUND\`.\
\- \`409\`: \`HOLY_EUCHARIST_VERSION_NOT_EDITABLE\`, \`HOLY_EUCHARIST_VERSION_NOT_APPROVABLE\`, \`HOLY_EUCHARIST_VERSION_NOT_PUBLISHABLE\`, \`HOLY_EUCHARIST_REVIEW_REQUIRED\`, \`HOLY_EUCHARIST_NOT_PUBLISHED\`.\
\- \`503\`: \`HOLY_EUCHARIST_UNAVAILABLE\` for member content while unavailable.\
\
\## Implementation and verification status\
\
Implemented: Drizzle schema and migration file, authenticated coordinator routes, PDF type/size/page validation, ordered text extraction with speaker/rubric/heading classification, source-page provenance, seasonal tags, review flags, original-PDF archive metadata, draft/revise/edit/approve/publish lifecycle, alternative validation, audit records, and 48-hour server-timed activation.\
\
Validation results:\
\
\- \`npx tsc --noEmit\`: passed.\
\- \`npm run build\`: passed.\
\- \`npx vitest run tests/holyEucharist.test.ts tests/holyEucharist.service.test.ts\`: passed, 6 tests. The supplied source PDF extracts as 29 pages with the expected four top-level sections; a full line-by-line assertion confirms that text from The Preparation through the final dismissal remains in source order. Tests also cover speaker labels, alternatives/review flags, season tags, alternative primary/visibility validation, expiry/early-disable behavior, original-file metadata, and cleanup if database persistence fails.\
\- \`npx drizzle-kit check\`: passed.\
\- \`git diff --check\`: passed.\
\
The Cloudinary integration test mocks the media provider and verifies the raw resource type, Holy Eucharist folder, filename, checksum, and compensating deletion path; it makes no provider request.\
\
\## Isolated verification update — 2026-06-02 (historical status)\
\
\- Migration \`0046\` was applied to the isolated \`.env.test\` Neon branch only. Its journal hash and complete table, column, constraint, foreign-key, and index definitions were verified. It was not applied to production.\
\- A disposable local PostgreSQL cluster applied the complete migration chain \`0000\`–\`0046\`; it was stopped and removed after verification.\
\- The Holy Eucharist API routes and persistence were exercised against the isolated test database. The test suite also verified rollback after a database insertion failure, with the media provider mocked.\
\- The database-backed activation test exposed a raw \`now()\` decoding issue. Availability now uses PostgreSQL-side comparison, and the 48-hour activation/early-disable lifecycle passes.\
\- Production identity and journal were checked read-only. The production branch remains at migration \`0044\`; \`0046\` is not recorded and no Holy Eucharist tables exist there.\
\- No production recovery point could be verified. Production migration and deployment are therefore blocked; do not deploy code that depends on \`holy_eucharist\_\*\` tables until recovery is verified.\
\- Test cleanup was verified read-only: zero Holy Eucharist document/version/activation rows, generated test users, and test media assets remained.\
\- No production API request, application-data write, migration \`0046\`, deployment, or live Cloudinary request was performed for this feature.\
\
See [HOLY_EUCHARIST_BACKEND_VERIFICATION.md]\(./HOLY_EUCHARIST_BACKEND_VERIFICATION.md) for database identity, execution history, verification details, and final command results. The exact client contract is in [HOLY_EUCHARIST_FRONTEND_INTEGRATION.md]\(./HOLY_EUCHARIST_FRONTEND_INTEGRATION.md).\
\
\## Production migration update — 2026-12-10\
\
\- The user reported a manual production snapshot (\`production\`, around \`2026-12-10 11:57 UTC\`; reported size \`111.36 MB\`) and confirmed recovery was verified. The snapshot itself was not independently inspected in this environment.\
\- With explicit approval for both pending migrations, \`npx drizzle-kit migrate\` ran against the verified production \`.env\` target and applied \`0045\` followed by \`0046\`.\
\- Read-only verification confirmed journal rows \`id=112\`/\`id=113\` match the local \`0045\`/\`0046\` migration hashes, \`bible_studies.source_page_range\` exists, and all Holy Eucharist schema objects exist.\
\- The new Holy Eucharist tables remain empty. No Holy Eucharist content, production API request, Cloudinary request, or deployment was performed.\
\- \`.env\` was not changed. The application deployment is separate and was not performed.\
\
Production schema migration is now verified. Holy Eucharist content persistence is verified on the isolated test branch only; production content persistence and frontend implementation/visual integration remain unverified because no frontend workspace was available.

