# Register · Osorio Explorer

One thousand people appear twice on the cover. The figure gives the total at a glance. The globe shows who makes it up, down to a face, name and job. The small point in Osorio’s open orbit returns at the current masthead link and at the end of a plate rule.

## Colour and review

**Ultramarine is the default.** Its cool blue field keeps the six practice bands distinct, especially the large Technology and Finance bands at the top. Cyan picks out the number to read first. On paper, a darker blue identifies the active destination. Bottle green has the strongest change in hue from field to figure. Aubergine makes the white and citrus lettering feel warmer.

| Colourway | Paper | Ink | Field | Support | Accent on paper | Accent on field |
| --- | --- | --- | --- | --- | --- | --- |
| Ultramarine | #fff | #101437 | #171768 | #e7ecf8 | #233bce | #68ffff |
| Bottle green | #fff | #092f28 | #043a32 | #e0f1ea | #395b06 | #d2ff56 |
| Aubergine | #fff | #321534 | #39133f | #f0e9f4 | #66257c | #fff787 |

Append `?review` to any route for the corner selector. Use `?colourway=ultramarine`, `?colourway=green` or `?colourway=aubergine` for a direct link. With an existing query, append `&review` or `&colourway=green`. The choice lasts for the tab’s session. [Colourway.tsx](src/components/Colourway.tsx) reads the query after mount. Removing its mount in Layout removes the review UI. Both canvases refresh their paint when the root attribute changes, preserving zoom and choice. Static HTML and SVG use the default before scripts run.

The accent marks a current or chosen item, the main count, selection and keyboard focus. Each practice has a dark mark for paper, a lighter mark for all three fields and a portrait tint. Finance & Accounting Advisory uses gold. Internal departments have quieter shades. Names and counts accompany the marks. Colour alone cannot reliably identify a tiny or partly transparent dot. Hover or focus the corresponding name to isolate a group.

Run `node creative-palette.mjs` in [design-studies](../design-studies/) to check contrast and all practice pairs. The [trial results](../design-studies/STUDIES.md#colour-trials) give the closest OKLab distances under typical, protan, deutan and tritan vision. In Chrome, the lowest contrast across 54 sampled text and surface pairs was 6.15∶1. Opaque practice marks reached at least 3.73∶1 on white and 4.10∶1 on all fields.

## Type and layout

Fontsource supplies Archivo Variable’s standard file with weight 100–900 and width 62–125%. The page titles use 113% width and weight 750. The largest figures use 119% and 800. Column heads, short labels and 16 px folios use compact widths around 85%. Lining tabular figures keep columns aligned. Literata italic slows down the plate captions. Its roman cut carries the statement of work. Each page title remains plain text in an h1. CSS adds the section number outside the heading text.

The twelve-column reading area grows to 1552 px. On desktop the outer margin is 4% and the gutter is 24 px. Major sections have 80 px between them and related record sections have 48 px. Below 761 px the margin is 5%, the gutter 14 px and the major pause 48 px. Only the surface extends past the grid. A 3 px rule marks a new division. Controls have a 44 px minimum height. Focus outlines are 3 px with a 2 px offset. A leading rule marks hovered and focused table rows.

- Records with three or more headings have an index above the sections. It tracks the current heading and moves focus on selection. Below 1100 px the index collapses behind a button. Directory filters stay in the URL. People starts with 100 records and moves focus to the first added name after each request for more.
- Fitting tables keep their column headings below the masthead. Below 1100 px, tables with four or more columns reflow into ruled records. The labels come from the table header, which stays available to assistive technology. Before scripts load, wider tables scroll locally.
- Statements of work keep the title across the page. The five opening fields become a ruled list. The document and its related records share a spread until the columns stack below 961 px.

## What to look for

| Page | Moment |
| --- | --- |
| Overview | The biggest department has a leader into its band. Further down, three count leaders pick out the teams behind the 565 of 650 headline. The closing links carry live totals. |
| Organization | A leader lands on the ring with 380 people. It steps aside when a person or department takes focus in the drawing. |
| People | The first six portraits and the count change with the filters. |
| Person | A portrait disc and department rule introduce the person. The shared and diverging paths meet on a dark tile bearing their name. |
| Departments | Bars inside the headcount column compare every department with the largest. |
| Department | Bars show each level and staffing status as a share of this department’s headcount. |
| Engagements | Seven spans in table order show team size in each lead practice’s colour. |
| Engagement | The chosen team fills its own square beside the title. The rule above the lead practice matches the first wedge. |
| Workstream | The team count leads into a portrait roster with the workstream lead first. |
| Systems | Filtering recalculates the annual cost in the headline. |
| System | The account total leads into a usage bar showing the share active since the stated date. |
| Documents | Practice-coloured edges identify individual agreements beside their Literata titles. |
| Statement of work | The dated practice rule opens into a reading column and a tinted margin for related records. |
| Search | The query is written directly on the field above the accent rule. Results return to paper. |
| Not found | A wide 404 and two ways back occupy a single field. |

The strip beneath the footer links compresses the workforce into department shares, in the order used on the globe. [Compare the four principal pages in all three colourways](../design-studies/screenshots/colourways/).

## Plates

1. **Workforce.** The globe and its department list run from the north pole down. Each dot is one employee. Hover or focus a department to find the same band on the globe. The SVG and live canvas use the same crop and dot scale.
2. **Client teams.** The headline compares the largest three teams with everyone on client work. The overview uses one scale for every constellation. The individual engagement crops to its own team. Wedges start with the lead practice at twelve o’clock. Point to a team or focus its name to see its practice counts. Point to a practice or focus its link to isolate it across teams.
3. **Reporting lines.** Solid ink traces line management. Dashed accent traces client work. Shared people appear once, in the centre. The paths turn between rows. A text alternative gives the full ordered paths. Every other person links to their profile. A person off client work has one line, and the managing partner has none.
4. **Engagement.** Repeat the selected team’s constellation beside the title. The caption gives the number of people and practices. Staffing below compares planned and active counts.
5. **Organization.** Count depths from the managing partner at zero. The headline identifies the most populous ring. The panel starts with the managing partner and updates with the chosen person. On narrow screens the panel and key follow the drawing.

## Interaction and motion

Press `/` to search, Enter to open the results or Escape to return. The mobile menu traps focus while open and returns it to the trigger on dismissal. Navigating to a record focuses the main landmark. The masthead hides on downward scroll past 120 px and returns on upward scroll or focus. Sticky table headings follow it over 300 ms. Reduced motion keeps the masthead visible, stops automatic globe rotation and makes zoom changes immediate.

The globe pauses under the pointer and off screen. Drag to turn it. Wheel, click or use the zoom controls to move closer. The stops at 2.7×, 4.7× and 8.3× successively show faces, names and a profile card. On a phone, tap the globe to open it full screen, then drag, pinch or use the buttons. Tap a face for its card and again for its profile. Close returns to the same page position.

On arrival the reporting branches unfold from the managing partner to the outer ring over 1.5 seconds. The drawing settles over 1.7 seconds. The ring annotation, controls and hint appear as the branches reach the rim. Reduced motion shows the full chart immediately.

The orbit supports panning and zooming. Choose a person to trace their managers and direct or indirect reports. The search field offers up to eight matches. Arrow keys move through them and Enter selects one.

Both drawings accept plus and minus for zoom, arrows for movement, Enter for the selected profile and Escape to clear or reset. Each has a pre-rendered SVG and a canvas that takes over when the page becomes interactive. Content is readable immediately, including when scripts are disabled.

## Browser checks

Chrome at 1× supplied the reference captures. The layout sweep loaded the pre-rendered main content in batches, applied the table labels used after mount and checked widths and reporting-card heights at 1920, 1440, 1024, 768, 390 and 360 px in each colourway. It covered all 1,134 fixed routes. A separate run visited all 15 page types in the live preview at each size and colour, including a search query and a missing address. The comparison views use full-page captures scaled to 25% for inspection.

Keyboard checks included the skip link, site search, mobile menu wrap and dismissal, People pagination, section focus, both canvas controls, a reporting choice, team and practice focus, and palette changes while zoomed. The reduced-motion pass checked a stationary globe and immediate zoom stops. Phone touch and full-screen behaviour were checked in emulation. Physical phones, other browser engines and screen readers remain untested.
