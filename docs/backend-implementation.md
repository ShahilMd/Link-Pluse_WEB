# Backend implementation and rollout

The resource API lives in the sibling `LinkPulse` repository. Its FastAPI routes use `/api/v1`. The web repository owns the Better Auth session bridge. Signed-in browser requests use `/api/resource` and the bridge obtains the resource JWT on the server. Anonymous form submissions use `/api/public`.

## Implemented in the local API and web workspace

| Feature | API and contract | Web integration |
| --- | --- | --- |
| Workspace preferences | `GET/PUT /preferences` reads or replaces `analyticsRange` (7, 30, 90), `includeBots`, and `smartRouting`. Default values match the dashboard. | Loads after sign-in and saves account-wide defaults. |
| Image uploads | `POST /bio/media` accepts the raw bytes of a static JPEG, PNG, or WebP with the matching content type. Returns `id`, `url`, and `content_type`. `GET /bio/media` lists the caller’s assets. `DELETE /bio/media/{id}` removes one owned asset. `GET /public/bio-media/{id}` serves the image without a login. | All four pickers upload and keep the returned URL in the draft. The profile editor also lists and deletes uploaded images. |
| Header layout and text style | The existing profile and atomic document saves accept an optional `header` object with `layout`, `banner_url`, `name_font`, and `name_color`. Public bio reads return it. Omit the object to preserve its current value; send `null` to reset it. | The editor saves header changes and the public renderer uses them. |
| Collection block | Save `type: "collection"`, a title, and `payload.links` with 1–20 title/URL entries in display order. Optional description up to 240 characters. | The editor adds and removes collection links and published pages render them. |
| Product block | Save `type: "product"`, a title, a destination `url`, and an optional description. This supports a product link card. | The editor saves a product destination and public pages render a product link. |
| Form block | Save `type: "form"`, a title, and an optional description. `POST /public/bio/{username}/forms/{block_id}/submissions` accepts `{"email":"visitor@example.com"}` for visible, published forms. Owners can list and delete submissions under `/bio/forms/{id}/submissions`. Listing uses `after_id` and `limit`. | Public pages submit emails. The block editor lists and deletes responses. |
| New social destinations | Profile validation accepts `threads`, `snapchat`, and `whatsapp_channel`. | All three destinations are available in the picker and public renderer. |
| Analytics CSV | `GET /links/{id}/analytics.csv`, `GET /analytics/links.csv`, and `GET /bio/analytics.csv` export the corresponding owner-scoped reports. They accept the same date and bot filters as JSON. Existing campaign CSV routes are also available through the bridge. | Analytics downloads the selected live report with its filters. |
| QR downloads | `GET /links/{id}/qr.png` and `GET /bio/qr.png` produce downloadable PNGs for an owned link or published bio page. | Smart Link rows and the published bio header offer QR downloads. |
| Account resource export | `GET /account/resource-export` returns the caller’s resource profile, preferences, links, campaigns, bio, blocks, form submissions, and media references. | Settings downloads a resource export. Identity-side export remains separate. |
| Campaign assignment | The existing link create and update APIs already accept `campaign_id`. | The link create form loads available campaigns and sends the selected ID. |

### Storage and compatibility

- Apply migration `20261217_07` to add workspace preferences, header settings, image storage, and form submissions. Existing pages have no header override and continue to use Classic. The migration does not touch Better Auth tables.
- Configure `PUBLIC_BASE_URL` at the origin that serves the public media and short routes. Uploads are limited to 5 MiB and 16 megapixels, with up to 25 stored assets per account. Images are decoded and re-encoded without metadata. Image URLs are unlisted but accessible to anyone with the URL, including while the bio itself is a draft. Deleting an asset removes its URL, including URLs already used by a page. New images are stored in Cloudinary under `linkpulse/bio/`. PostgreSQL keeps the image ID, owner, content type, and delivery URL. The existing public media URL redirects to Cloudinary for new uploads and serves older PostgreSQL images in place. Apply migration `20261217_08` for the Cloudinary metadata column. Set `CLOUDINARY_URL` or the cloud name, API key, and API secret on the API server only. The existing `CLOUD_NAME`, `CLOUD_API_KEY`, and `CLOUD_API_SECRET` names are also supported. The upload limit at the deployment proxy still needs verification.
- Forms deduplicate email addresses per block and have a 1,000-submission cap. Unknown, hidden, and draft forms do not record responses. Public throttling uses the existing in-process limiter pattern. Multi-replica throttling and an automated submission retention policy are still open.
- Deploy the updated API and web editor together before adding the new block or platform types to production pages. Older editor versions may reject those values.

## Still open

| Item | Remaining work |
| --- | --- |
| Account profile editing | Wire supported profile edits to Better Auth and verify how identity changes synchronize with the resource user. |
| Account deletion | Design a verified deletion workflow across Better Auth, owned resources, uploads, and email submissions, with retry and recovery for partial failures. The account resource export route is read-only. |
| Custom domains | Decide the DNS verification and TLS provisioning integration, domain ownership lifecycle, and redirect hosting behavior. No domain is provisioned by this patch. |
| Billing and invoices | Select the payment provider and plan/pricing configuration, then implement checkout, signature-verified webhooks, entitlements, and invoice access. No payment integration is configured. |

## Verification

Run backend tests only against the repository’s guarded PostgreSQL instance at `127.0.0.1:5433/linkpulse_test`. Run `node --test auth-service/resource-bridge.test.mjs` in the web workspace for bridge tests. Verify the deployed upload limit and public media origin before enabling file pickers.

Local verification completed on the guarded database:

- 457 backend tests passed, including image validation, header persistence, preferences, collection and product blocks, private form submissions, CSV, QR, and resource export.
- Migration `20261217_07` downgraded to `20261204_06` and upgraded again successfully.
- Four identity bridge tests passed, including raw image uploads, CSV and QR downloads, and anonymous form submission without forwarded identity headers.
- The web TypeScript check and both repositories’ diff checks passed.

No production migration or deployment was performed.
