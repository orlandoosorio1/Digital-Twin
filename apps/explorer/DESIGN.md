# Osorio Explorer · Design notes

One thousand people appear twice on the cover. The figure gives the total at a glance. The globe shows who makes it up, down to a face, name and job.

## Colour

**Paper, stone and ink. Colour belongs to the data.** The page itself has no hue: warm paper for reading, a stone plate under the drawings and record headers, and near-black ink for text, rules, the current link, selection and keyboard focus. The only colour on screen comes from the departments, so a reader's eye goes to the people and the work rather than to the interface.

| Token | Value | Use |
| --- | --- | --- |
| bg | #fbfaf7 | Paper |
| field | #f1efea | Stone plate under drawings and record headers |
| ink | #1b1c1e | Text, rules, accent and focus |
| muted | 66% ink on paper | Labels, folios, captions |
| rule | 18% ink on paper | Hairlines |

The six client practices take muted, earthen hues: slate for Technology Consulting, ochre for Finance & Accounting Advisory, sage for Strategy & Operations, umber for Legal Operations & Regulatory Advisory, mauve for People & Change Consulting and steel for Data & Analytics. Internal departments take warm greys, so client work reads first. Each department has a dark mark for text on paper, a drawing mark for the stone plate and a pale tint behind its portraits. Names and counts accompany the marks. Colour alone cannot reliably identify a tiny or partly transparent dot. Hover or focus the corresponding name to isolate a group.

Ink reaches 16.3∶1 on paper and 14.8∶1 on stone, and muted labels 5.4∶1 and 5.2∶1. Every department's dark mark reaches at least 5.46∶1 on paper and 4.64∶1 on its own tint. Every drawing mark reaches at least 3∶1 on stone.

People are shown by an illustrated portrait (Avataaars, through DiceBear, made at build time as one small SVG per person by `plugins/avatars.ts`) in a circle on the department's tint. The globe draws the same portraits on its canvas when it zooms in to people.

## Type and layout

Source Serif 4, with its optical-size axis, sets page titles, section headings, the large figures and every count that reads as a number rather than a table cell. Its regular weight carries the hierarchy by size alone, and its italic slows down the plate captions. Its roman also carries the statement of work. Archivo Variable at normal width sets the masthead links, body copy, tables and labels. Lining tabular figures keep columns aligned. Each page title remains plain text in an h1. CSS adds the section number outside the heading text.

The twelve-column reading area grows to 1552 px with a 4% outer margin and a 24 px gutter. The gutter drops to 16 px at 1100 px and the margin becomes 5% at 760 px. The sections share an 8 px spacing scale from 8 to 48 px, with 4 px half steps for close labels and rows. Section breaks use the smaller of 4vw and 5svh, bounded by 24 and 48 px. Field padding uses the smaller of 3vw and 4svh, bounded by 16 and 40 px. Compact headers reserve two or three steps. A 1 px ink rule marks each division. Primary controls target a minimum height of 44 px. Focus outlines are 2 px with a 2 px offset.

The seven type tokens live in [foundation.css](src/styles/foundation.css). At 1440 × 800 they resolve as follows.

| Token | CSS px | Use |
| --- | ---: | --- |
| type-small | 13 | Hints, labels, compact phone details |
| type-table | 15 | Table cells, plate captions |
| type-body | 16 | Body, controls, folios |
| type-sub | 20 | Subheadings and prominent labels |
| type-section | 32 | Section headings and secondary counts |
| type-title | 62.4 | Page titles, 404 and linked figures |
| type-display | 136 | Workforce total only |

Section headings use 2.3vw or 4svh, whichever is smaller, bounded by 24 and 34 px. Titles use 4.6vw or 7.8svh, bounded by 36 and 72 px. This lets the title drop to about 56 px on the shortest laptop. Only the cover total reaches 10vw, 17svh or 140 px, whichever is smallest. On narrow screens its limits are 28vw, 14svh and 112 px. The serif's narrower set keeps long statement titles, dates and the opening section together. The two canvases set labels at 13 CSS pixels.

### First screens

- The masthead takes 64 px, or 56 below 1100 px. The globe uses the width of its column up to the remaining height after the masthead and field padding. The dateline, workforce and caption share its height on desktop.
- Organization puts its title and explanation side by side. The orbit reserves room for the masthead, introduction, hint and zoom controls. Desktop search sits beside it. On phones the hint and controls sit above and below the circle.
- A person starts with a 112–148 px desktop portrait, name, role and facts followed by the first reporting card. The engagement plate uses at most 36svh and 340 px on desktop, leaving room for Client. Mobile plates use the available width up to 52svh. All teams share one coordinate scale within each presentation.
- Directories show their title, count and filters where applicable. The Departments table follows the two shelves. A three-line phone People row pairs the name with level and office, job with department, and status with engagement. Longer values wrap onto extra lines. Record links within this text run inline. The column headers stay in the table for assistive technology.
- Department, system and workstream headers leave room for the facts and first section. Statements reach Scope on desktop. Search shows the query and first result group. The complete missing-page recovery and footer fit on desktop.
- Totals appear once in the main reading sequence. Leader labels identify positions in the drawings, while linked indexes, accessible descriptions and record tables retain their identifying names and values.

### Navigation and records

- Records with three or more headings have an index above the sections. It tracks the current heading and moves focus on selection. Below 1100 px the index collapses behind a button. Directory filters stay in the URL. People starts with 100 records and moves focus to the first added name after each request for more.
- Fitting tables keep their column headings below the masthead. Below 1100 px, tables with four or more columns reflow into ruled records. The labels come from the table header, which stays available to assistive technology. The HTML includes the same column counts and visible captions before scripts load. Two- and three-column tables keep their ordinary layout.
- Statements of work keep the title across the page. The five opening fields become a ruled list. The document and its related records share a spread until the columns stack below 961 px.

## What to look for

| Page | Moment |
| --- | --- |
| Overview | The biggest department has a leader into its band. Further down, three count leaders pick out the teams behind the 565 of 650 headline. |
| Organization | A leader lands on the ring with 380 people. It steps aside when a person or department takes focus in the drawing. |
| People | The live total faces the title, leaving the first row of names directly below the filters. |
| Person | A portrait on the department's tint and the employee code introduce the person. The shared and diverging paths meet on an ink tile bearing their name. |
| Departments | Bars inside the headcount column compare every department with the largest. |
| Department | Bars show each level and staffing status as a share of this department’s headcount. |
| Engagements | Seven spans in table order show team size in each lead practice’s colour. |
| Engagement | The team beside the title keeps the common dot scale. The rule above the codes matches the lead practice. |
| Workstream | The team count leads into a portrait roster with the workstream lead first. |
| Systems | Filtering recalculates the annual cost in the headline. |
| System | The account total leads into a usage bar showing the share active since the stated date. |
| Documents | Practice-coloured edges identify individual agreements beside their serif titles. |
| Statement of work | The practice rule opens into a reading column and a tinted margin for related records. |
| Simulations | Eight briefs lead to an interactive account-holder globe with a keyboard-accessible list and controls. |
| Search | The query is written directly on the stone plate above an ink rule. Results return to paper. |
| Not found | A wide 404 and two ways back occupy a single field. |

The strip beneath the footer links compresses the workforce into department shares, in the order used on the globe.

## Plates

1. **Workforce.** The globe and its department list run from the north pole down. Each dot is one employee. Hover or focus a department to find the same band on the globe. The list shares the plate with the globe: on screens of at least 1400 × 790 it stands beside the globe under the total, with the globe's column only as wide as the globe, so both stay in view; smaller screens set it across the plate below the globe. The SVG and live canvas use the same crop and dot scale.
2. **Client teams.** The headline compares the largest three teams with everyone on client work. The overview uses one scale for every constellation. Engagement records use the same largest-team box, so smaller teams occupy less of the plate. Wedges start with the lead practice at twelve o’clock. Point to a team or focus its name to see its practice counts. Point to a practice or focus its link to isolate it across teams.
3. **Reporting lines.** Solid ink traces line management. Dashed ink traces client work. Shared people appear once, in the centre. The paths turn between rows. A text alternative gives the full ordered paths. Every other person links to their profile. A person off client work has one line, and the managing partner has none.
4. **Engagement.** Repeat the selected team’s constellation beside the title. The caption gives the number of people and practices. Staffing below compares planned and active counts.
5. **Organization.** Count depths from the managing partner at zero. The headline identifies the most populous ring. The panel starts with the managing partner and updates with the chosen person. On narrow screens the panel and key follow the drawing.
6. **Departments.** Each department is a small globe of its current people, one dot per person in its colour, with executives and partners at the north pole and its most junior level at the south, and a faint line where one level meets the next. Every globe has the same spacing between dots, so its size shows its headcount. The globes stand on two shelves, client practices and internal departments, each running from the largest down, and the table below lists the departments in the same order. Each shelf is a hairline between its globes and their names, under a small heading with the shelf’s headcount; the headings share one line. Side by side, the two shelves span the table’s width, with 144 px kept for the 64 px between them and for labels wider than their globes. Where the plate is narrower than 900 px, they stand one above the other, sized to the longer shelf. Pointing at a globe or focusing its link tips its pole toward the viewer, so its levels show as rings, while the others pause and fade; its row in the table is marked, and pointing at a row does the same for its globe.

## Interaction and motion

Press `Ctrl+/` to search, Enter to open the results or Escape to return. The mobile menu contains focus while open. Dismissal or selection returns focus to Menu. Ordinary record navigation focuses the main landmark. The masthead hides on downward scroll past 120 px and returns on upward scroll or focus. Sticky table headings follow it over 300 ms. Going to another page, the old page fades out over 0.16 s and the new one rises 10 px as it fades in over 0.36 s, while the masthead stays still; a filter or other change within a page does not. One hairline marks the current page in the masthead and the current section in a page's contents list, and slides and stretches to the next over 300 ms. Reduced motion keeps the masthead visible, stops automatic globe rotation and makes zoom changes immediate.

The first time the globe comes into view, its dots knit together from the north pole down, one department's band after another, over 1.5 seconds while it turns. The band note follows once it is whole. Any zoom, drag, tap or key finishes the arrival at once. The globe pauses under the pointer and off screen. Drag to turn it. Wheel, click or use the zoom controls to move closer. The stops at 2.7×, 4.7× and 8.3× successively show faces, names and a profile card. A new person's card rises 6 px as it fades in over 0.2 s. Pointing at a department in the key tips the globe until that department's band faces the viewer, settling in about 0.6 s, and leaving the key tips it back. On a phone, tap the globe to open it full screen, then drag, pinch or use the buttons. The globe grows out of its place in the page over 0.4 s while the screen behind fades in, and Close shrinks it back. Tap a face for its card and again for its profile. Close or Escape returns to the same page position with focus on the canvas. While the globe fills the screen, Tab and Shift+Tab stay inside its controls and any open profile card.

On arrival the orbit is first seen from the side as a cone, with the managing partner at the top and each level of reporting a ring below. Over 1.8 seconds the view swings up to look straight down while the levels settle into one plane, and the cone becomes the orbit. The ring annotation, controls and hint appear once it lands. A wheel, press or key during the swing ends it at once.

The first time the client teams come into view, each disc blooms from its centre out: its dots appear in the order the spiral placed them, each setting out near the centre, turned back a little, and growing as it travels to its place, so the spiral unfurls. One team starts 100 ms after the one before, over about 2 seconds. The Departments globes turn slowly, once a minute. On arrival each knits itself together from its pole down, one globe 70 ms after the one before it along the shelves, over about 1.8 seconds.

The globe, orbit, client teams and department globes hold back their pre-rendered still drawings until scripts can play the arrival, so the finished picture never flashes first. If scripts are late and the still drawing is already showing, the arrival is skipped. Reduced motion shows every drawing whole immediately.

The lists move only as something arrives or changes. Rows new to a list settle in, rising 6 px as they fade in over 0.3 s, 20 ms apart and at most twenty, after arrival, a filter or See more; rows already shown stay still. A figure a filter changes, such as the People count or the Systems cost, rolls over in 0.24 s, the old one sliding up out of a window the width of the new. On Engagements, Systems and Documents the title and its line rise in, and the Engagements team strip fills from left to right. Nothing moves while a page is being read.

The orbit supports panning and zooming. Choose a person to trace their managers and direct or indirect reports. The rest dims over 0.2 s while their line of managers draws out from the managing partner, each manager lighting as it passes; chosen from the search, the line lands with the camera. Pointing at a department dims the others the same way. The person panel fades between people and its height glides. The search field offers up to eight matches. Arrow keys move through them and Enter selects one.

Both drawings accept plus and minus for zoom, arrows for movement, Enter for the selected profile and Escape to clear or reset. Each has a pre-rendered SVG and a canvas that takes over when the page becomes interactive. Content is readable immediately, including when scripts are disabled.

## Browser checks

### December 15–16, 2026 · Paper, stone and ink

The audit covered 1,135 fixed addresses including the Simulations library. At 1440 × 800, People and Systems each showed 11 complete rows. Engagements and Documents showed all seven. Departments showed five below the shelves, increasing to eight at 2133 × 1012. These counts describe those viewports with the tested fonts loaded.

### December 14, 2026 · Historical palette comparison

The earlier [proportion report](https://github.com/orlandoosorio1/Digital-Twin/blob/cfc45a5741de486c9ab9c44f7dd98053f6614a0b/apps/design-studies/proportion-report.md) and [Playwright script](https://github.com/orlandoosorio1/Digital-Twin/blob/cfc45a5741de486c9ab9c44f7dd98053f6614a0b/apps/design-studies/proportion.mjs) describe an earlier Explorer. Chrome at 1× checked 15 live page types at 1280 × 720, 1536 × 730, 1440 × 800, 1920 × 960, 2133 × 1012, 390 × 750 and 360 × 640 in all three colourways of the earlier palette. The comparison uses reduced motion for stable measurements. A separate layout sweep loaded all 1,134 pre-rendered main regions in batches with the table labels applied after mount. It checked widths and reporting-card heights at the same sizes. The live checks included a Fairmont search and a missing address.

Keyboard checks included the skip link, site search, mobile menu wrap and dismissal, People pagination, section focus, both canvas controls, a reporting choice, team and practice focus, and palette changes while zoomed. The reduced-motion pass checked a stationary globe and immediate zoom stops. Phone touch and full-screen behaviour were checked in emulation. Physical phones, other browser engines and screen readers remain untested.
