# 原始字型檔

這裡的檔案不會公開提供，只作為產生網站用字型子集的來源。

## ChenYuluoyan-2.0-Thin.ttf（辰宇落雁體）

只用在頁尾的站名（`site.name`、`site.nameRomaji`）。完整字型 9.5 MB，網站實際載入的是只含這些字元的子集 `public/fonts/chenyu-footer.woff2`（約 15 KB）。

修改頁尾使用這個字型的文字時，用 [fonttools](https://github.com/fonttools/fonttools) 重新產生（`--text` 放入所有會用到的字元）：

```sh
pip install fonttools brotli
pyftsubset assets/fonts/ChenYuluoyan-2.0-Thin.ttf \
  --text="百合坂ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz " \
  --flavor=woff2 --layout-features='*' \
  --output-file=public/fonts/chenyu-footer.woff2
```

不在子集裡的字會改用後備字型顯示。
