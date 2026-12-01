# YouTube to NotebookLM

![YouTube to NotebookLM](assets/hero.png)

A Chrome extension that does two things:

1. One click sends a YouTube video to NotebookLM.
2. Frees up notebook space fast.

## Install

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on Developer mode.
3. Click Load unpacked and select the repository folder.

Sign in to [notebook.google.com](https://notebook.google.com) in the same Chrome profile.

## Use

- Click the notebook button next to Share under a YouTube video: a new notebook is created with the video as its source and opens in a new tab. If a notebook already has that video, it opens that one instead.
- A new notebook then gets a prompt sent in its chat automatically. Pick it in the panel under After import, ask: Summary (default), Study, Worth watching?, Takeaways, Custom, or Off.
- Right-click the button, or click the toolbar icon, to open the panel:
  - Add to existing notebook: one click adds the video to a notebook. Recently used notebooks come first.
  - Free up space: notebooks sorted oldest first. Tick them (Select all, or Shift-click for a range) and delete them with one confirmation.

## Privacy

No tracking, no analytics, no remote code. The extension only talks to youtube.com and notebook.google.com. It stores the ids of your recently used notebooks locally.

## Risk

NotebookLM has no public API. This extension uses the same internal endpoints as the NotebookLM web app. Google can change them at any time; when that happens the extension shows "Google changed the NotebookLM API" until it is updated.
