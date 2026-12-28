# User Interface and Experience Standards

## 1. Product experience principles
- Design around the user's task, not around the technology or a list of features.
- Make the primary action obvious; keep secondary actions visually quieter.
- Use progressive disclosure: show essential information first and reveal advanced/optional controls when needed.
- Keep flows short. Do not force users to complete optional profile fields or setup steps before they are useful.
- Design useful partial states. Explain what is complete, incomplete, saved, AI-drafted, waiting or blocked.
- Gracefully degrade when offline or when an optional service (AI, search, analytics, remote browser) is unavailable.
- Never imply an action succeeded until the server/provider confirms it.
- Use plain language, descriptive labels and actionable error messages.

## 2. Visual system
- Define design tokens for color, typography, spacing, radii, elevation, borders and motion before styling individual screens.
- Use a restrained, coherent palette. Avoid defaulting to yellow/black combinations or excessive orange; follow the project's documented brand palette.
- Use typography with a clear hierarchy and comfortable line lengths.
- Prefer consistent spacing and alignment over decorative effects.
- Use icons consistently and pair unfamiliar icons with text labels.
- Avoid excessive gradients, glass effects, shadows, animations and decorative cards that compete with content.
- Do not copy another creator's exact screens, assets, illustrations or branding. Translate observed UX principles into original design.

## 3. Layout and responsive behavior
- Mobile-first, responsive layouts; test narrow phones, tablet and desktop.
- Use semantic HTML and native controls where they provide better accessibility and reliability.
- Keep important actions reachable on small screens; avoid horizontal scrolling for core workflows.
- Respect safe areas, keyboard overlays, zoom and text resizing.
- Use responsive tables or card/list alternatives for dense data.
- Keep navigation predictable and preserve user context when moving between sections.

## 4. Forms and input
- Group related fields and explain why information is requested.
- Mark required and optional fields clearly.
- Validate on the server even when client validation exists.
- Preserve entered data after recoverable errors.
- Use suitable controls: date pickers for dates, selects/radios for fixed choices, checkboxes for independent boolean choices.
- Do not use placeholders as the only labels.
- Explain format requirements before submission.
- Prevent accidental double submission; show progress and a clear result.
- For high-impact actions, provide a review/confirmation step and explain what will happen.

## 5. States that every important screen should design
- Initial/loading, skeleton or progress state.
- Empty state with a useful next action.
- Success state with a clear confirmation and next step.
- Validation state linked to the relevant field.
- Recoverable error with retry guidance and preserved work.
- Offline/degraded state when relevant.
- Permission-denied and expired-session states.
- Partial completion state that distinguishes completed work from pending work.

## 6. Accessibility
- Target WCAG 2.2 AA where applicable.
- Keyboard access and visible focus for every interactive control.
- Correct heading order, landmarks, labels, accessible names and status announcements.
- Sufficient text and non-text contrast; never communicate status by color alone.
- Respect reduced-motion preferences.
- Provide captions/transcripts for meaningful audio/video and alt text for informative images.
- Ensure touch targets are comfortably usable.

## 7. Performance and low-bandwidth UX
- Optimize images and serve responsive sizes; lazy-load below-the-fold media.
- Avoid autoplay video and unnecessary large animation libraries.
- Minimize client JavaScript and third-party trackers.
- Cache static assets with versioning; make offline behavior explicit.
- Show meaningful progress for long operations; do not use fake percentage indicators.
- Avoid polling when push/events or bounded backoff is more appropriate.
- Make retry actions explicit and prevent repeated paid requests from accidental clicks.

## 8. Trust and AI UX
- Label AI-generated content as a draft when it is not verified.
- Show source facts or evidence when users need to validate an AI answer.
- Let users edit or reject AI suggestions.
- Explain when AI is unavailable and provide a non-AI path if possible.
- Never hide consequential automation behind vague labels such as “Optimize” or “Continue”.
- Separate preview from execution and make irreversible actions explicit.

## 9. Design review checklist
- [ ] The main user task is clear within a few seconds.
- [ ] Navigation and terminology are consistent.
- [ ] Mobile, tablet and desktop layouts work.
- [ ] Loading, empty, success, error and partial states exist.
- [ ] Keyboard and screen-reader paths are usable.
- [ ] Contrast and focus are visible.
- [ ] Forms preserve input after recoverable errors.
- [ ] AI drafts and automation are clearly identified.
- [ ] Long/paid operations show actual progress and prevent duplicate starts.
- [ ] No unsupported integration or capability is presented as working.
