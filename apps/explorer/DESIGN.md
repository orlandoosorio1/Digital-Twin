# Register · Osorio Explorer

The overview opens like an annual report. A headcount and a globe of individual employees describe the same workforce at two scales. The diagram gives Osorio its mark, an open orbit around a central point. The small vermilion satellite comes back at the active navigation link and the end of each plate rule.

## Materials and type

Archivo 400 and 600 are served locally by Fontsource. Tabular lining figures keep columns aligned. Set running text at 16 px, tables, captions and codes at 14 px, and short titles at 22 px. Use 36 px for sections, 60 px for section numbers and up to 96 px for page titles. The cover count grows to 256 px. Tighten large type and keep headings flush left. Each page title stays plain text in its own h1. CSS supplies folios and section numbers, so the text of the heading also works as an index entry.

| Token | Colour | Contrast on white | Contrast on hover |
| --- | --- | ---: | ---: |
| Ink | #101010 | 19.03 | 16.40 |
| Secondary ink | #333333 | 12.63 | 10.89 |
| Muted text | #505050 | 8.06 | 6.95 |
| Vermilion | #c1270b | 5.89 | 5.08 |

Paper is #ffffff. Hover is #eeeeee. Hairlines in #bcbcbc separate rows. Vermilion locates the current page, section or destination. White on the closing band has the same 5.89∶1 contrast as the accent on paper. Focus has a 3 px outline and a 2 px offset. Controls have a 44 px minimum height.

The department palette is separate. The six practices use navy, rust, teal, ochre, violet and blue. Internal departments use quieter greys. The [Register study](../design-studies/STUDIES.md) records the simulated colour-vision checks. Names, counts and practice codes accompany the colours.

## Layout

The reading area grows to 1552 px. At desktop sizes the outer margin is 4% and the gutter is 24 px. A 4 px rule opens each division. Leave 80 px between major areas and 48 px between related record sections. Below 761 px the margin is 5%, the gutter is 14 px and the major pause is 48 px.

- The masthead numbers sections in navigation order. Detail pages inherit their directory’s number. Workstreams belong to Engagements. The person page replaces the folio with the illustrated portrait on a vermilion baseline.
- Records with three or more headings have an index above the sections. It tracks the current heading and moves focus on selection. Below 1100 px the index collapses behind a button. Directory filters stay in the URL. People starts with 100 records and moves focus to the first added name after each request for more.
- Fitting tables keep their column headings below the masthead. Below 1100 px, tables with four or more columns reflow into ruled records. The labels come from the table header, which stays available to assistive technology. Before scripts load, wider tables scroll locally.
- Statements of work keep the title across the page. The five opening fields become a ruled list. The document and its related records share a spread until the columns stack below 961 px.

## Plates

1. **Workforce.** The globe and its department list run from the north pole down. Each dot is one employee. Hover or focus a department to find the same band on the globe. The SVG and live canvas use the same crop and dot scale.
2. **Client teams.** The headline compares the largest three teams with everyone on client work. Each constellation uses the same scale. Wedges start with the lead practice at twelve o’clock. Point to a team or focus its name to see its practice counts. Point to a practice or focus its link to isolate it across teams.
3. **Reporting lines.** Solid ink traces line management. Dashed vermilion traces client work. Shared people appear once, in the centre. The paths turn between rows. A text alternative gives the full ordered paths. Every other person links to their profile. A person off client work has one line, and the managing partner has none.
4. **Engagement.** Repeat the selected team’s constellation beside the title. The caption gives the number of people and practices. Staffing below compares planned and active counts.
5. **Organization.** Count depths from the managing partner at zero. The headline identifies the most populous ring. The panel starts with the managing partner and updates with the chosen person. On narrow screens the panel and key follow the drawing.

## Interaction and motion

Press `/` to search, Enter to open the results or Escape to return. The mobile menu traps focus while open and returns it to the trigger on dismissal. Navigating to a record focuses the main landmark. The masthead hides on downward scroll past 120 px and returns on upward scroll or focus. Sticky table headings follow it over 300 ms. Reduced motion keeps the masthead visible, stops automatic globe rotation and makes zoom changes immediate.

The globe pauses under the pointer and off screen. Drag to turn it. Wheel, click or use the zoom controls to move closer. The stops at 2.7×, 4.7× and 8.3× successively show faces, names and a profile card. On a phone, tap the globe to open it full screen, then drag, pinch or use the buttons. Tap a face for its card and again for its profile. Close returns to the same page position.

The orbit supports panning and zooming. Choose a person to trace their managers and direct or indirect reports. The search field offers up to eight matches. Arrow keys move through them and Enter selects one.

Both drawings accept plus and minus for zoom, arrows for movement, Enter for the selected profile and Escape to clear or reset. Each has a pre-rendered SVG and a canvas that takes over when the page becomes interactive. Content is readable immediately, including when scripts are disabled.
