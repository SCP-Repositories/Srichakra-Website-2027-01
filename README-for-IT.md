# Srichakra Polyplast website: hosting guide

This is a plain static website: HTML, CSS, JavaScript, images, fonts and PDFs.
There is nothing to install or build, and it needs no database or application server.

## Answers to your six points

| You asked for | Answer |
|---|---|
| 1. Source code | The `srichakra-website` folder. It is both the source and the finished site |
| 2. Images, logos, icons, fonts | `assets/img` and `assets/fonts`. Icons are drawn inside the HTML |
| 3. `package.json` | Not applicable. No Node.js packages are used |
| 4. Build configuration | Not applicable. No build step |
| 5. APIs or databases | None included. The forms need an address from you (step 3) |
| 6. Environment variables | None. The few public settings are in `assets/js/config.js` |

## Going live

1. **Back up the current site first. Keep its `/pdfs` folder.** The policy links in the footer open these files on www.srichakra.in, and they are not in this package:
   - `/pdfs/Anti-Money-Laundering-Policy.pdf`
   - `/pdfs/corporate-ethics-and-code-of-conduct.pdf`
   - `/pdfs/Enivronmental-Statement-2024-2025.pdf` (spelled this way on the current site)
   - `/pdfs/Environment_Health_Safety_Policy.pdf`
   - `/pdfs/Supplier-Code-of-Conduct.pdf`
   - `/pdfs/Whistle-Blower-Policy.pdf`
   - `/pdfs/Quality-Policy.pdf`
   - `/pdfs/IMS-Policy.pdf`
2. Upload **the contents** of `srichakra-website` to the web root, so that `index.html` is at the top. HTTPS must be on.
3. **Connect the forms.** Contact, EPR and Careers do not send anything until `formEndpoint` is set in `assets/js/config.js`. Until then, visitors see a message asking them to email info@srichakra.in.
4. Turn on compression, caching and, if available, a CDN. Examples are in `server-examples`.
5. Redirect old page addresses that change (301) to the matching new page, so that search results and old links keep working.
6. Add your existing favicon and analytics code, if you use them.
7. Test on a real phone, then run Google PageSpeed Insights on the Home and Products pages.

## Forms

The browser sends `POST`, `multipart/form-data`, to `formEndpoint`. Reply with any 2xx status for success.
Use the same domain, or allow the site's origin (CORS).

| Form (`form` field) | Fields |
|---|---|
| `contact` | full_name, email, country_code, phone, topic, message |
| `epr` | full_name, email, country_code, phone, company, company_type, epr_registered, plastic_tonnes_per_year, message |
| `careers` | full_name, email, country_code, phone, qualification, experience, position, cv (file) |

The pages do not check required fields. On the server, please check them, limit the CV type and size, scan uploads, and add spam protection.
Keep mail passwords and API keys on the server, never in `config.js`, which anyone can read.

## Product downloads

`downloads.html` offers seven PDFs from `assets/pdf`. They open directly today (`downloadGate: false`).
The page also has a "tell us who you are" step with an emailed code. It needs a server that creates, emails and checks the code. Set `codeSendUrl`, `codeVerifyUrl` and then `downloadGate: true`. The request formats are described in `config.js`.
The PDFs are public files either way. To restrict them properly, the server must release them.

## Folder map

- `*.html`: 16 pages. `index.html` is Home
- `assets/css`, `assets/js`: one file per page, plus the shared `fonts.css`, `site.js` and `config.js`
- `sitemap.xml`, `robots.txt`: written for https://www.srichakra.in

## Browser support and licences

- Current versions of Chrome, Edge, Safari and Firefox.
- Albert Sans and Bricolage Grotesque fonts: SIL Open Font License 1.1.
- Stock photos from Pexels (Pexels licence): 36751335 on Reclamations; 12234106, 27312906, 15158323 and 34286024 on Solutions.
- India map base: svg-maps, credited on the Home page.
