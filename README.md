# YouTube to NotebookLM

![YouTube to NotebookLM](assets/hero-3-steps.png)

A Chrome extension that does three things:

1. One click sends a YouTube video to NotebookLM.
2. Frees up notebook space fast.
3. Optionally runs a prompt of your choice right after import (summary, study, takeaways...).

## Install

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on Developer mode.
3. Click Load unpacked and select the repository folder.

Sign in to [notebook.google.com](https://notebook.google.com) in the same Chrome profile.

## Use

- Click the notebook button next to Share under a YouTube video: a new notebook is created with the video as its source and opens in a new tab. If a notebook already has that video, it opens that one instead.
- Right-click the button, or click the toolbar icon, to open the panel. It has three tabs:
  - Add: one click adds the video to an existing notebook. Recently used notebooks come first.
  - Free up space: notebooks sorted oldest first. Tick them (Select all, or Shift-click for a range) and delete them with one confirmation.
  - Prompt: the selected prompt is sent automatically in the chat of every new notebook. Add, rename, edit or delete prompts; Off (default) sends nothing.

## Privacy

No tracking, no analytics, no remote code. The extension only talks to youtube.com and notebook.google.com. It stores the ids of your recently used notebooks locally.

## Risk

NotebookLM has no public API. This extension uses the same internal endpoints as the NotebookLM web app. Google can change them at any time; when that happens the extension shows "Google changed the NotebookLM API" until it is updated.
