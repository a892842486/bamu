# 陳宏育 Bamu｜個人作品集

**[打開網站](https://a892842486.github.io/bamu/)**

純 HTML、CSS、JavaScript 的靜態網站，沒有使用套件。推到 `main` 後，GitHub Actions 會自動部署到 GitHub Pages。由作者提出想法與試玩，Claude 撰寫程式。

以下是更新網站的方法。

## 新增閱讀筆記

在 `content/reading/` 加一個檔案，檔名用英文，會變成網址，例如 `2026-12-31-book-name.md`：

```markdown
---
title: 書名
date: 2026-12-31
images: book-name-1.webp, book-name-2.webp
---

筆記內容，換行會照原樣顯示。
```

- 圖片放 `content/reading/images/`，第一張是封面，建議先縮到寬 1200px 以內。沒有圖片就刪掉 `images` 那行。
- 加一行 `featured: 1` 會出現在首頁，數字是排列順序，最多 6 本。
- 加一行 `draft: true` 就不會公開在網站上。

## 修改作品

作品文字、連結和歷程都在 `content/works.json`，圖片放 `static/img/`。

- `main` 是開場動畫的四顆星，固定四件。其他作品加在 `small`，數量不限，順序就是選單的順序。
- 每件作品要有 `id`（英文，會變成網址）、`kind`（類型）、`date`（日期最新的會自動標「最新」）、`color`（那一件的底色）。
- `docs` 是開發筆記的連結，挑三、四篇最能看出怎麼解決問題的就好。
- `points`、`tags`、`video`、`note`、`docs` 可以不寫。

## 在自己電腦預覽

```bash
node build.mjs
npx serve dist
```

## 檔案

| 位置 | 內容 |
| --- | --- |
| `build.mjs` | 產生網頁的程式，姓名、Email、連結也在最上面 |
| `src/hero.js` | 首頁的像素動畫 |
| `src/road.js` | 右邊的小路，小兔跟著捲動從家裡走到信箱（寬螢幕） |
| `src/edges.js` | 區塊交界的像素風景，草叢呼應下一區的主題 |
| `src/post.js` | 信箱，和飛到「聯絡我」的信 |
| `src/lane.js` | 上面幾個檔案共用的位置 |
| `src/style.css` | 顏色與版面 |
| `content/` | 作品與筆記 |
