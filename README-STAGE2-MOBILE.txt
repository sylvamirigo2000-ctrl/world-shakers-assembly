WSA CMS — Stage 2 Mobile Experience Upgrade

This package builds on the successful PWA Stage 1 Church Logo edition.

What changed:
- Added wsa-mobile.css with responsive improvements for the public homepage and shared mobile usability safeguards.
- Linked the stylesheet from all existing application HTML pages (32 pages).
- Reduced oversized homepage hero spacing on phones.
- Improved homepage hero image sizing to prevent horizontal overflow.
- Improved mobile heading/body typography, button touch targets, header spacing, and section spacing.
- Improved small-screen form text sizing to prevent iPhone browser zoom on form focus.
- Preserved the existing HTML content, JavaScript, Supabase integration, authentication, roles, and desktop styling.

Deployment:
1. Download and extract the ZIP.
2. Open the existing WSA GitHub repository.
3. Upload the extracted project contents into the same project structure, replacing corresponding files and adding wsa-mobile.css.
4. Commit changes and wait for Vercel deployment.
5. On the phone, fully close WSA and reopen it. If the old layout remains, close the app, clear only the browser/site cache for WSA if needed, then reopen after deployment.

Testing:
- Check the public homepage at phone width.
- Check the navigation menu, hero slides, images, buttons, and registration page.
- Check member/admin pages and confirm login, data, and forms still work.
- Check desktop view to ensure the existing desktop layout remains intact.

This is a responsive styling upgrade, not a change to Supabase schema or business logic.
