# Flowers in a Bowl

Maggie's personal website, built with Astro and served by GitHub Pages.
The clock displays Hong Kong time. Navigation, writing and image viewing run in the browser.

## Add a photo from GitHub

1. Open [content/gallery](https://github.com/zmaggiexy/zmaggiexy.github.io/tree/main/content/gallery) and select **Add file → Upload files**.
2. Add JPG, JPEG, PNG, WebP or AVIF images directly in this folder. A matching text file such as `Rocky.txt` supplies the caption for `Rocky.jpg`. Original uploads and their metadata are public.
3. Commit to `main`. Follow the [deployment](https://github.com/zmaggiexy/zmaggiexy.github.io/actions/workflows/pages.yml) and open the [Gallery](https://zmaggiexy.github.io/#gallery) once it succeeds.

Photos appear in filename order. Delete or replace files in the same folder to update the gallery.

## Add a playlist

In [content/playlists](https://github.com/zmaggiexy/zmaggiexy.github.io/tree/main/content/playlists), choose **Add file → Create new file**. Name the file after the playlist, for example `Summer Nights.txt`. Paste one track per line in listening order. Numbers are optional.

```text
1. Song title - Artist
2. Another song - Another artist
```

Commit to `main`. Each playlist gets a cover and its own tracklist under [Essentials → Music](https://zmaggiexy.github.io/#music).

## News

Published notes, reviews, playlists and Top 10 lists appear newest first. The first four entries have covers. Earlier entries remain linked below. Photos, videos and projects stay in their own sections. Use `draft: false` to publish an article. Dates use Hong Kong time and follow the first publication commit, so corrections do not push old work to the top. The original playlist retains its date in `content/site.yml`.

Add personal updates to `content/news.yml` with a month (`YYYY-MM`), label and headline. They appear as text below the four covers, sorted together with earlier links.

## Local build

Use Node.js 24 and pnpm 11.25.0.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm preview
```

Open the address printed by the preview server. The static output also works in a subdirectory. Use `pnpm refresh` to fetch public GitHub activity and `node scripts/videos.mjs` to refresh the curated video list. Both use the saved data if a remote service is unavailable.

## Publishing

Every push to `main` runs the Pages workflow. It refreshes the contribution graph, builds the site with Astro, checks links and gallery images, and publishes only `dist`. The checked-in `docs` folder is an older snapshot. Leave it untouched. To rebuild without making changes, open Actions and run the Pages workflow on `main`.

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

## Bilingual notes

Give both Markdown files the same `translationKey` (for example, `translationKey: multi-agent-search`). Set `lang: en` on one and `lang: zh-CN` on the other. Each file keeps its own title, text and permalink. Once both are published, Notes and News show one entry that opens in English. The entry uses the tags from both files and the earliest publication date. Readers can switch languages beside the Notes link. A single published version appears without a switch.

## Poetry in Notes

Copy `content/notes/poetry-template.md` to a new file such as `content/notes/river.md`. Keep the `Poetry` tag to turn single line breaks into verse lines. Leave a blank line between stanzas. Use `lang: en` for English. Credit the author and translator where applicable. Set `draft: false` to include the note in Notes and News. Drafts committed to this public repository are still readable on GitHub.
