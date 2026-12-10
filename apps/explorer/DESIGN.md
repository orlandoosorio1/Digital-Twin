# Osorio Explorer

The Explorer is a field guide to a fictional consulting firm. The overview shows the shape of the firm. Directories let a reader compare records, and detail pages let them follow an individual relationship back to its source.

## Materials and type

| Role | Value |
| --- | --- |
| Paper, surface, hover | #faf9f5, #f4f2ec, #ebe8df |
| Rules | #e3e0d6, #d4d0c4 |
| Ink, secondary, muted | #161614, #4a4843, #6b6861 |
| Text links and focus | #2753c0, hover #1c3f96 |
| Display | Newsreader 400, 40–80 px, 1.05–1.1 leading |
| Page and section headings | Newsreader 400, 34–48 px and 26–32 px |
| Body and controls | Instrument Sans 400–600, 17 px body on 1.55 leading, 14 px small |
| Subheadings | Instrument Sans 600, 20 px |
| Table column labels | System monospace, 12 px uppercase, .04em tracking |

Load Latin WOFF2 files locally with swap. Set figures in tabular numerals. Department tints and dots accompany a name or legend. Blue identifies links in prose. On dark surfaces, links and text take light tones.

## Layout and components

Use twelve equal tracks within a 1920 px maximum width, with 16–24 px gutters and clamp(16px, 3.2vw, 48px) page margins. Keep prose within 720 px. Separate sections by 96–160 px on desktops and 56–72 px on phones. Use a single warm hairline above each section label.

The sticky masthead centers the wordmark between two groups of navigation pills. Below 1100 px a native modal menu contains all seven destinations. Search opens from its button or the slash key. A local section index accompanies pages with three or more section headings. The footer carries the release and snapshot date.

The overview pairs an inline sans company name with a serif lead and an employee globe: one dot per person, each department a band from the north pole down whose height matches its headcount, since equal heights on a sphere hold equal areas. Nearer dots are larger and stronger, so the globe reads as glass. The department list beside it gives every name and count. Four figures and engagement cards lead to the department directory and closing navigation. Cards retain each practice count and lead partner link.

Directory tables keep semantic headers, bold first columns, right-aligned numbers and local horizontal scrolling. People exposes 100 more records per request. Filters remain in the URL. Profile facts use a ruled grid. Only person headers show an avatar. Statements of work have a reading column alongside related facts. The organization page is one reporting orbit: everyone on rings around the managing partner, one ring per level, each person with no reports an equal arc of their ring, with a slim panel beside it for finding and following one person and a key of department colours beneath. The whole orbit, its zoom buttons included, fits on the first screen beneath the heading. Below 900 px the panel follows the orbit and the key comes last; on a phone the key runs in two columns.

## Motion and access

Browser effects progressively enhance visible HTML: the build pre-renders every fixed page, and the browser adopts it. Sections already on screen when a page loads stay as painted; set up reveals before the first paint, never after it. Reveal each other marked section once at roughly 15% visibility, fading and rising 16 px in 650 ms. Stagger siblings by 60 ms through six steps. Condense the masthead past 120 px and return it on upward scroll or keyboard focus. Between 1100 and 1279 px its pills slim to 13 px text so the wordmark stays centred. Use a view timeline for the picture panel with a frame-throttled fallback. The globe turns once every 90 seconds: the overview’s one animation drawn frame by frame, on a canvas laid over the pre-rendered SVG, which it matches exactly at rest. It eases to a stop while a mouse is over the globe, pauses off screen and in background tabs, and does not turn with reduced motion. Pointing at a dot or a department in the list highlights that department in both; at 1× a dot answers the pointer from 0.65 of the spacing between dots, so the whole front of the globe responds. The view zooms inside the globe’s own circle, which never grows on the page. The wheel zooms toward the cursor, up to 12×; with the whole globe in view, scrolling down still scrolls the page. A click comes one stop closer to the spot clicked, and a drag turns the globe under the pointer. Clicks, buttons and keys glide over 800 ms, arrow keys over 300 ms. The far side fades out by 1.5×, where pointing stops highlighting departments. Closer in, the dots become people. Faces, the avatars the profiles use, fade in around 2.2×, names beneath them around 4.2×, and a card about one person around 7.5×. The zoom stops at 2.7×, 4.7× and 8.3× each settle on one of these. Faces load only as they come into view, about a hundred at the first stop, and stay for the visit. The card gives the person’s name, title, department and office and a View profile link, and sits beside their face, clear of the face and the controls: to its right, else its left, below or above. It follows the face under the pointer, or the middle of the view after a key; clicking a face there opens that person. On touch screens a finger on the resting globe scrolls the page, and a quick tap opens the globe full screen, one stop closer to the spot tapped. There it holds still: a finger turns it, two pinch it, and a tap comes one stop closer. At the card, a tap on a face shows that person and a second tap opens them. The globe fills the screen’s shorter side less 12 px, the page keeps its place beneath, and Close returns to it. Back at 1× with the pointer gone, the globe tips back to its resting tilt and turns again. Reduced motion makes each zoom arrive at once. The reporting orbit draws on a canvas over its pre-rendered SVG too, and holds still once it has arrived. Arriving, it grows out from the centre: a soft-edged circle opens from the managing partner to the rim over 1.5 s while the drawing settles from 86% and −8° over 1.7 s, and its zoom buttons and hint fade in at 1.1 s. It is the one section on screen at load that moves, and it starts in CSS at the first paint, so the pre-rendered drawing and the canvas that takes it over grow as one. The wheel zooms toward the cursor and a drag moves the view; at the whole orbit, scrolling down scrolls the page, and a finger scrolls the page until the view is zoomed, while a tap comes one stop closer to the spot tapped. A click on a person chooses them, and elsewhere comes one stop closer. Five stops run from the whole orbit to the closest view, where neighbours on the rim are about 32 px apart. The person chosen keeps their reporting line, everyone below them, at full strength, with their line of managers in ink; the rest fades to 16%, or 40% at the closest view. Pointing at a department in the key fades the others the same way. Fade page changes over 200 ms. Reduced motion keeps content immediately visible and the masthead in place. Use a 2 px focus outline with 2 px offset and 44 px control targets.

## Interaction details

Use the 44 px touch target as the minimum control height. Directory filters stay on one line and show shorter default values on phones. Opening a select exposes the complete option labels. Tables that fit the viewport keep their column headings in view during vertical scrolling, below the masthead. When the masthead slides, the headings jump to their new offset and ease back with a transform over the same 300 ms, so they move with it while the table is laid out only once. Wider tables have a local horizontal scrollport that accepts keyboard focus.

The mobile menu returns focus to its trigger. See more moves focus to the first row it adds. Links carry no tooltip that repeats their text; cell text that may be cut short keeps its full text in one. Search results keep a colon between name and detail for screen readers. Other page changes focus the main landmark; changing a directory filter keeps focus on that control. The globe takes focus after the masthead: plus and minus move between zoom stops, the arrow keys turn it, Enter opens the person in the card and Escape shows all of it, and a hint names those keys while it has keyboard focus. The card’s person is announced politely, as name, title and department, and its link is the next tab stop. When the card goes, focus inside it returns to the globe. Its zoom in, zoom out and whole-globe buttons are 44 px circles in the drawing’s lower right corner. They appear on hover or focus and stay while zoomed in. They use aria-disabled, so focus stays on one that stops applying. Touch screens hide them beside the globe, where they would cover it, and show a hint that a tap explores. Explored, the hint and a Close pill sit along the top and the three buttons along the foot, or the right side on a wide screen, so the globe zooms without a pinch too. Escape also closes it. The reporting orbit takes focus as one control: plus and minus zoom, the arrow keys move the view, Enter opens the person chosen and Escape clears the choice, then shows all of it. Its zoom buttons sit in the drawing’s lower right corner, always shown. Its search is a combobox of up to eight people, those whose names start with the text first; the arrow keys move through them and Enter chooses one, which the panel shows and the orbit flies to. The person chosen is announced politely, as name, title and department.

The production preview was checked at 360, 390, 768, 1024, 1280, 1440 and 1920 px. Muted text has 5.28:1 contrast on paper, 4.97:1 on raised surfaces and 4.54:1 on the hover colour. Blue links have 6.46:1 contrast on paper. On the dark footer, paper links have 17.20:1 contrast and the secondary text 11.75:1.

## Phase checklist

- [x] 0. Read the application and document the design.
- [x] 1. Establish typography, tokens and controls.
- [x] 2. Build the masthead, section navigation, footer and motion.
- [x] 3. Compose the overview and employee illustration.
- [x] 4. Restyle directories, filters and search.
- [x] 5. Restyle records, reporting tree and statements of work.
- [x] 6. Verify responsive layouts, interaction, contrast, motion and bundle size.
- [x] 7. Update documentation, preview art and monogram.
