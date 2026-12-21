# Schoolside

Schoolside is a static Victorian home search site for GitHub Pages. The public site lists 156 schools and starts with 14 dated research leads (12 at the default $900,000) from 21 December 2026. Those leads are historical. The first successful scan replaces them. No seller contacts, household finances, personal notes, scanner chats or SchoolRank grades are included.

## Hosting and privacy

The private Schoolside deployment has a separate copy of the directory. It includes the owner’s ratings and the archived homes. Search credentials and personal grade data stay out of this repository. The private edition checks GitHub Pages for a newer validated property feed. It keeps the saved edition available if that feed cannot be reached. Publishing new school ratings requires a separate update to the private edition.

The GitHub workflow validates data before committing a scan. Missing listing API keys leave the archive in place. The scan and the GitHub Pages deployment are separate. Private repositories skip Pages unless the owner has enabled Pages on an eligible plan and explicitly set the Actions variable `PAGES_ENABLED` to `true`. Never enable this flag to work around a plan restriction. Check Pages visibility before publishing.

## Publish

1. Extract the ZIP. Create an empty GitHub repository with a main branch. Commit the contents of the extracted folder at repository root, including the hidden .github/workflows/daily.yml file. GitHub Desktop can do this. Do not upload the ZIP as one file. Keep private workbooks and keys out of the repository.
2. In Settings → Pages choose GitHub Actions as the source. In Settings → Actions → General allow GitHub Actions to run. The workflow needs permission to push public/data.json to the default branch. If using protected branches, grant the automation appropriate access or use an unprotected data branch and adapt the workflow first.
3. For mapped homes, in Settings → Secrets and variables → Actions add a repository secret named DOMAIN_API_KEY. Obtain access at https://developer.domain.com.au/ for the Agents & Listings residential search API with api_listings_read. Check that your plan permits the intended display and retention before publishing. GitHub Pages can be public even when the repository is private. A public repository also exposes past commits. No API key belongs in public files.
   For additional portal and agency leads add BRAVE_SEARCH_API_KEY from https://brave.com/search/api/. Use a plan with storage and display rights. Either listings source can run alone. Configure both for full coverage.
4. Optional but recommended for walking distances, add ORS_API_KEY from https://openrouteservice.org/. Without it, the live scan uses straight-line distances and flags the route for confirmation. Allow enough quota for the number of addresses. Keys are only used by the runner.
5. Open Actions → Schoolside daily scan → Run workflow → main → Run workflow. After both jobs succeed open Settings → Pages → Visit site. On a new push to main the existing snapshot is published without charging API requests. If your initial Pages deployment failed before you enabled Pages, rerun after configuration.
6. Check the Actions logs after the first real scan. The schedule runs at 21:13 UTC each day, around 7:13 am AEST or 8:13 am AEDT the next day. GitHub may delay scheduled jobs or disable them on inactive public repositories. The workflow runs on GitHub. With no search keys it logs a warning, skips the scan and retains the published data.

## By school

Before deploying changes run `node --check public/app.js`, `node scripts/test_site.cjs` and `python scripts/test_update.py`. A mismatched grade link is rejected if the directory changes. Generate a new personal link for a revised directory or import the workbook.

The site opens with a school list ordered by matching homes, prioritising a local government school with listings. On mobile use Choose a school, then Search & filters. The 15-minute option requires a walking route of at most 1 km, assuming 4 km/h. Check crossings, gates and actual route safety. Bookmark two or more homes to compare the shortlist. Shortlist and scores are local to this device. Choose a school to see only its homes, then adjust the budget. A notice indicates any listings hidden by the maximum price. Download Excel exports the selected homes, all 156 schools and applicable web leads. Use All homes for a wider export.

The public project intentionally contains no private ratings. Use Import scores with Schoolside-Victoria.xlsx once per browser to populate the scores out of 100. The directory hides the grade column until scores are available. The private edition includes the grades. The browser also accepts a compatible personal grade link if you have one. Keep that link private. Its URL fragment contains the ratings. The page verifies the directory and file contents, saves the results locally when permitted and removes the fragment from the address bar. Anyone with this personal link can read the grades. The personal offline preview already includes the school ratings and should stay off the public repository.

## Use

- Refresh re-fetches the latest published school and property data, bypassing the browser cache. A static site cannot securely dispatch a privileged workflow using a public visitor button. On a standard project Pages URL the separate Run scan link opens the owner-only workflow control. Click Run workflow there. On return, the page checks for publication every minute for 20 minutes. On a custom domain use the Actions tab instead.
- Download Excel writes a real .xlsx file from the current results, plus the 156 schools and notes. Clear filters and select Homes for all results. Saved hearts are local to this device and origin. A sale listing can disappear on the next successful scan.
- Import scores reads Schoolside-Victoria.xlsx locally. The scores are stored locally in this browser until removed or site data is cleared. It is included in the Schools sheet of your personal download. Do not publish proprietary ratings without appropriate rights.
- For local testing serve public with a static server, for example python -m http.server 8080 --directory public. The separate offline preview has the starting snapshot embedded and cannot contact your deployed site.

## Search limits

The scanner uses Domain listings for each school suburb and surrounding suburbs. It searches sales with 3 or more bedrooms and a published price up to AUD 1,500,000. Amounts over AUD 850,000 are stretch leads. Contact-agent, unpriced and unlocated listings are excluded. A reserve is not a final price. Houses are preferred. Units, villas and townhouses need evidence of no shared charges in the short listing text. This can miss candidates. The scanner cannot verify Section 32 documents, private garden size, school admission, comparable sales, structural condition or actual availability. It is a shortlist, not the private financial assessment from your existing scheduler.

For 85 primary and eight secondary government schools the scanner checks the 2027 primary or Year 7 zone. For the remaining schools it uses a 4 km direct search radius only. Verify the exact address, campus, entry requirements and enrolment year at https://www.findmyschool.vic.gov.au/. Check year levels above Year 7 separately. Regional results may be limited by metropolitan rail coverage. Refresh zone files when new enrolment boundaries are published. Train results use a 219-station dataset that may omit new stations. With routing enabled the closest three stations by direct distance are considered until one meets the 4 km walking limit. Estimates use map points, not exact entrances. Confirm transport using the map links.

A failed API call, unexpected empty source or result-limit overflow stops publication. A successful search with no suitable leads publishes an empty list. Git history keeps prior snapshots. The site does not claim exhaustive coverage. Test with python scripts/test_update.py. The included tests use sample data and never call paid services.

## Data credits and documentation

- State of Victoria, Department of Education. Adapted school locations https://discover.data.vic.gov.au/dataset/school-locations-2025 and 2027 school zones https://discover.data.vic.gov.au/dataset/victorian-government-school-zones-2027
- Metro station points adapted from City of Melbourne Metro Train Stations with Accessibility Information https://services5.arcgis.com/y59l2kue2wCNNoZS/arcgis/rest/services/Metro_Train_Stations_with_Accessibility_Information/FeatureServer/0
- Original listing links in the snapshot point to realestate.com.au. Initial route estimates use OSRM and © OpenStreetMap contributors https://www.openstreetmap.org/copyright
- Live listing API https://developer.domain.com.au/docs/latest/apis/pkg_agents_listings/references/listings_detailedresidentialsearch/
- GitHub Pages https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- ExcelJS 4.4.0 distributed under the MIT licence in public/LICENSE.
- JSZip 3.10.1 distributed under the MIT option in public/JSZIP-LICENSE.md.


## Multiple sources and budget

Choose $750,000 to $1.5 million in $50,000 increments. The initial view and Reset use $900,000. Daily scans cover the full range. The threshold for a stretch label remains $850,000.

The Homes tab uses Domain structured listings after deployment. Web leads uses Brave Web Search for realestate.com.au, Homely, Domain, Ray White, Barry Plant, Buxton, Hockingstuart, Jellis Craig and McGrath. Four grouped search calls per distinct school suburb per daily run, at most 372 calls plus Domain and optional routing requests. Review provider pricing and quotas before enabling. Open Schools and choose Search other sites for nine direct portal and agency links. Three pass the budget and bedroom filters, two open suburb listings and four open agency search forms. Use Copy suburb to fill manual forms. Check filters on arrival. These links do not require API keys.

Web results are index-based, may be stale and do not verify a zone. Search snippets must identify a property address and price. Unknown bedroom counts are flagged and known results below three bedrooms are excluded. Shortlist duplicates are suppressed by normalised address. Search snippets may misidentify prices, so check the linked site. Downloads include a separate Web leads sheet. The initial snapshot contains Barry Plant and Homely leads checked against the zone polygons, plus the original realestate.com.au leads. Private grades are never sent to search providers.

Fraunces and DM Sans are bundled under the SIL Open Font License. The corresponding licence files are in public/. The illustration is decorative and does not depict a specific campus.

## Supermarkets

Each mapped home shows straight-line kilometres to the closest mapped Woolworths and Coles within 10 km. Use the links to check walking routes and entrances. Web-only leads without locations are excluded. A new scan recalculates distances for each new home using the bundled shop directory. The directory is a static snapshot, not a live opening-hours feed.

scripts/markets.json contains supermarket locations adapted from © OpenStreetMap contributors, distributed under ODbL 1.0 https://www.openstreetmap.org/copyright via the Geofabrik Victoria extract of 19 December 2026. Fields are brand, longitude, latitude and label. Includes mapped supermarket nodes and building centres. May omit untagged, recently opened or relocated branches.
