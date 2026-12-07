# Order Management Dashboard

Responsive neutral, Apple-inspired logistics workspace built with HTML, CSS and vanilla JavaScript.

## Run
Open index.html in a modern browser or use VS Code Live Server. Internet access is required for Google Material Symbols. No npm dependencies are needed.

## Features
- Mobile-first breakpoints at 480, 768, 1024 and 1440 pixels; CSS Grid and Flexbox.
- Search by order ID, customer, amount or tracking; multi-group filters and six sorting options.
- Dynamic order counts, non-cancelled order value and shipped-order progress.
- Select an order to view customer information and supplied timeline events.
- Manage status, priority and payment labels; simulate status updates and returns.
- Contact details preview, non-shipping label print preview and filtered CSV export.
- Local Storage persistence and restore original demo data.

## Data and limitations
Six historical records are retained. Original store-wide KPIs (1,247 orders and $42,890 revenue today) cannot be derived from these six records and are replaced by sample metrics. The shipped status includes Lisa's delivered order as in the source. Sarah's payment is recorded as Paid based on the supplied Payment Processed event; other payment and all priority values are unknown unless changed in the demo. Only Sarah's contact, customer statistics and detailed timeline were supplied. Missing data is explicitly indicated. All actions are simulations; no shipment, payment, refund, email or call occurs. The label is not carrier-valid. Do not use real customer data in this browser-only demo.

## Structure
- index.html: application shell and accessible controls
- style.css: refined Dispatch design system and responsive styling
- data.js: sample records
- app.js: rendering, state, filters and workflows

JavaScript syntax checked with Node.js. Browser and accessibility testing remain outstanding.

## Visual refinement
Neutral surfaces, blue action colour, restrained status indicators and a single primary order action. Google Material Symbols remain in use. This is an independent design, not an Apple product.

## Appearance
Light and dark themes share the same layout and responsive breakpoints. The header toggle saves an independent preference in Local Storage; first visit follows the operating system appearance. Changing appearance does not rerender or reset order data, selection or filters. Printing a demo label uses a white background. If storage is unavailable, the toggle still works for the current page.
