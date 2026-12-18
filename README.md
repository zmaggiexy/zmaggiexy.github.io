# Flowers in a Bowl

Maggie's personal website, built with Astro and served by GitHub Pages.
The clock displays Hong Kong time. Navigation, writing and image viewing run in the browser.

## Local build

Use Node.js 24 and pnpm 11.25.0.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm preview
```

Open the address printed by the preview server. The static output also works in a subdirectory. Use `pnpm refresh` to fetch public GitHub activity and `node scripts/videos.mjs` to refresh the curated video list. Both use the saved data if a remote service is unavailable.

## Publishing

GitHub Pages serves the generated docs directory on main. Run `pnpm pages` and commit docs together with source changes. The build refuses to publish a preview. This deployment uses a static snapshot of contributions. Refresh data before rebuilding to update the graph.

## Editing

All tracked files are public. Keep private drafts, unpublished photographs and credentials outside this repository.

- Update the contact details and biography in `content/Profile.txt`.
- List Bilibili videos in `content/Videos.txt`, one canonical link per line. Refresh the cache before committing new videos.
- Edit `content/site.yml` for projects, ranked books, films, music and the playlist. Use the fields title, url, description, tech and cover for projects. For ranked works, use title, by, cover and an optional comment. Supply a collection cover named books.jpg, films.jpg or music.jpg in content/media before adding a ranking.
- To add a short review, put a `comment: |-` line under the relevant cover in `content/site.yml` and indent the text two spaces further. Omit the field until the review is ready. The playlist uses an ordered list of tracks with `title` and `by` under `playlist.tracks`.
- Add Markdown articles in `content/notes` or `content/reviews`. Use a short filename for the permalink. Articles require the front matter below. Reviews also take a category (books, films or music) and cover filename. Local article images are read from `content/media`.
- Photos in `content/gallery` appear in filename order. Add an optional plain text file with the same stem for a caption.

```md
---
title: Title
tags: [Math, Music]
draft: false
---

Article body.
```

## Credits

Jan Brueghel the Elder, [Flowers in a Bowl](https://commons.wikimedia.org/wiki/File:Jan_Brueghel_(I)_-_Flowers_in_a_bowl.jpg). Bodoni Moda is distributed under the SIL Open Font License in public/assets/OFL.txt. The portrait, university mark, video images and other third-party assets retain their respective rights.
