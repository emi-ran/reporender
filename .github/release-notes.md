## RepoRender v0.1.2

### Fixed
- Relative links (for example `README.tr.md`) no longer return "Not Found" in the browser preview.
- Code blocks: correct padding and font size.
- Headings: the H1/H2 underline spans the page again.
- Links and images with encoded characters (spaces, non-ASCII names) resolve correctly.

### Changed
- Colors, link underlines, heading anchors and syntax highlighting are closer to GitHub.
- Copy buttons are now available in the editor preview too.
- Linked text files open in a read-only source view with line numbers. Linked files are never executed.
- The GitHub mark and repository name lead back to the previewed file.

### Install
Download the `.vsix` asset, then use **Extensions: Install from VSIX...** in your editor.
